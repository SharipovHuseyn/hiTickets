// cms/src/app/api/v1/routes/flights/page/route.ts

import { NextRequest } from 'next/server';
import { getPayload } from 'payload';
import config from '@payload-config';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { cacheManager } from '@/integrations/travelpayouts/core/cache-manager';
import { enrichFlights } from '@/integrations/travelpayouts/enrichment';
import { errorResponse, HTTP_CACHE_TTL } from '../../../travelpayouts/utils';
import { parseAndValidatePageRequest } from '../../../page-request';
import { pageSuccessResponse } from '../../../page-response';
import { buildCacheStatus } from '../../../cache-status';
import type { NormalizedCalendarPrice } from '@/integrations/travelpayouts/providers/aviasales/types';
import type { EnrichedFlight } from '@/integrations/travelpayouts/enrichment';

export const dynamic = 'force-dynamic';

// Cache TTL Constants (синхронизированный TTL 48ч для зависимых слоев)
const CACHE_TTL = {
	CALENDAR: 172800, // 48 hours
	FLIGHTS: 172800, // 48 hours
	FACTS: 2592000, // 30 days
	AIRLINES: 172800, // 48 hours
	AIRPORTS: 172800, // 48 hours
	POPULAR_ROUTES: 172800, // 48 hours
};

interface RouteAirline {
	name: string;
	slug: string;
	iataCode: string;
	direct: boolean;
}

interface RouteAirport {
	name: string;
	iataCode: string;
	slug: string;
	distanceToCityCenter?: number;
	city: {
		name: string;
		iataCode: string;
		slug: string;
	};
}

interface RoutePopularDestination {
	city: {
		name: string;
		iataCode: string;
		slug: string;
	};
	minPrice: number;
	currency: string;
}

interface RouteFacts {
	avgFlightTime?: number;
	distance?: number;
	timeDifference?: number;
	flightsPerWeek?: number;
	minPrice?: number;
	avgPrice?: number;
	earliestDeparture?: string;
	latestDeparture?: string;
}

interface CacheLayerResult<T> {
	data: T;
	hit: boolean;
}

interface CacheAsideOptions<T> {
	key: string;
	ttl: number;
	onMiss: () => Promise<T>;
}

async function getCachedOrBuild<T>(options: CacheAsideOptions<T>): Promise<CacheLayerResult<T>> {
	const cached = await cacheManager.get<T>({
		key: options.key,
		ttl: options.ttl,
	});

	if (cached?.data) {
		return {
			data: cached.data,
			hit: true,
		};
	}

	const data = await options.onMiss();
	await cacheManager.set({ key: options.key, ttl: options.ttl }, data);

	return {
		data,
		hit: false,
	};
}

function calculateFacts(flights: EnrichedFlight[]): RouteFacts {
	if (flights.length === 0) {
		return {};
	}

	const prices = flights.map((flight) => flight.price);
	const durations = flights
		.map((flight) => flight.duration)
		.filter((duration): duration is number => duration !== undefined);
	const departureTimes = flights
		.map((flight) => flight.departDate)
		.filter((departDate): departDate is string => departDate !== undefined)
		.sort();

	const weekMap = new Map<string, number>();
	for (const flight of flights) {
		if (!flight.departDate) {
			continue;
		}

		const date = new Date(flight.departDate);
		const weekKey = `${date.getFullYear()}-W${Math.ceil(date.getDate() / 7)}`;
		weekMap.set(weekKey, (weekMap.get(weekKey) || 0) + 1);
	}

	return {
		avgFlightTime:
			durations.length > 0
				? Math.round(durations.reduce((total, current) => total + current, 0) / durations.length)
				: undefined,
		distance: undefined,
		timeDifference: undefined,
		flightsPerWeek:
			weekMap.size > 0
				? Math.round(
						Array.from(weekMap.values()).reduce((total, current) => total + current, 0) /
							weekMap.size,
			  )
				: undefined,
		minPrice: prices.length > 0 ? Math.min(...prices) : undefined,
		avgPrice:
			prices.length > 0
				? Math.round(prices.reduce((total, current) => total + current, 0) / prices.length)
				: undefined,
		earliestDeparture: departureTimes.length > 0 ? departureTimes[0] : undefined,
		latestDeparture: departureTimes.length > 0 ? departureTimes[departureTimes.length - 1] : undefined,
	};
}

/**
 * GET /api/v1/routes/flights/page
 *
 * Query params:
 * - origin: IATA код аэропорта отправления (required)
 * - destination: IATA код аэропорта назначения (required)
 * - locale: ru, en, az (default: ru)
 * - currency: RUB, USD, EUR, AZN, KZT, UZS, GEL (default: RUB)
 */
export async function GET(request: NextRequest) {
	const { searchParams } = new URL(request.url);

	try {
		const payload = await getPayload({ config });

		const parsedRequest = parseAndValidatePageRequest(searchParams, payload.config);
		if (parsedRequest.error) {
			return parsedRequest.error;
		}

		const { origin, locale, currency } = parsedRequest.params!;
		const destination = searchParams.get('destination')?.toUpperCase();

		if (!origin || !destination) {
			return errorResponse(
				'INVALID_PARAMS',
				'Both origin and destination are required',
				400,
			);
		}

		console.log(
			`[route-page] Request for ${origin} -> ${destination}, locale=${locale}, currency=${currency}`,
		);

		// Get current month for departure_at
		const today = new Date();
		const departureMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

		// ============================================
		// 1. CALENDAR DATA (48h)
		// ============================================
		const calendarLayer = await getCachedOrBuild<NormalizedCalendarPrice[]>({
			key: `route-calendar:${origin}:${destination}:${locale}:${currency}`,
			ttl: CACHE_TTL.CALENDAR,
			onMiss: async () => {
				console.log('[route-page] Fetching calendar from API');

				const calendarResult = await aviasalesProvider.getGroupedPrices({
					origin,
					destination,
					departure_at: departureMonth,
					group_by: 'departure_at',
					currency,
					market: locale,
				});

				if (calendarResult.success && calendarResult.data) {
					return calendarResult.data;
				}

				console.warn('[route-page] Calendar API error:', calendarResult.error);
				return [];
			},
		});
		const calendar = calendarLayer.data;

		// ============================================
		// 2. FLIGHTS DATA (48h) - With enrichment
		// ============================================
		const flightsLayer = await getCachedOrBuild<EnrichedFlight[]>({
			key: `route-flights:${origin}:${destination}:${locale}:${currency}`,
			ttl: CACHE_TTL.FLIGHTS,
			onMiss: async () => {
				console.log('[route-page] Fetching flights from API');

				const flightsResult = await aviasalesProvider.getPricesForDates({
					origin,
					destination,
					departure_at: departureMonth,
					one_way: true,
					direct: false,
					limit: 30,
					sorting: 'price',
					unique: false,
					market: locale,
					currency,
				});

				if (!flightsResult.success || !flightsResult.data) {
					console.warn('[route-page] Flights API error:', flightsResult.error);
					return [];
				}

				console.log(`[route-page] API returned ${flightsResult.data.length} flights`);

				const filteredFlights = flightsResult.data.filter((flight) => {
					return flight.departDate?.startsWith(departureMonth);
				});

				console.log(`[route-page] Filtered to ${filteredFlights.length} flights for month ${departureMonth}`);

				if (filteredFlights.length === 0) {
					return [];
				}

				const enrichedFlights = await enrichFlights(payload, filteredFlights, locale);
				console.log(`[route-page] Enriched ${enrichedFlights.length} flights`);
				return enrichedFlights;
			},
		});
		const flights = flightsLayer.data;

		const hasFlights = flights && flights.length > 0;

		// ============================================
		// 3. FACTS (30д) - Calculated from flights
		// ============================================
		const factsCacheKey = `route-facts:${origin}:${destination}:${locale}:${currency}`;
		const factsCached = await cacheManager.get<RouteFacts>({
			key: factsCacheKey,
			ttl: CACHE_TTL.FACTS,
		});
		let factsCacheHit = Boolean(factsCached?.data);
		let facts: RouteFacts = factsCached?.data || {};

		if (!factsCacheHit && hasFlights) {
			console.log('[route-page] Calculating facts from flights');
			facts = calculateFacts(flights);
			await cacheManager.set({ key: factsCacheKey, ttl: CACHE_TTL.FACTS }, facts);
		}

		// ============================================
		// 4. AIRLINES (48h) - From flights
		// ============================================
		const airlinesCacheKey = `route-airlines:${origin}:${destination}:${locale}:${currency}`;
		const airlinesCached = await cacheManager.get<RouteAirline[]>({
			key: airlinesCacheKey,
			ttl: CACHE_TTL.AIRLINES,
		});
		let airlinesCacheHit = Boolean(airlinesCached?.data);
		let airlines: RouteAirline[] = airlinesCached?.data || [];

		if (!airlinesCacheHit && hasFlights) {
			console.log('[route-page] Aggregating airlines from flights');

			// Extract unique airlines from flights
			const airlineMap = new Map<string, { direct: boolean }>();
			flights.forEach((flight) => {
				if (flight.airline) {
					const code = flight.airline.iataCode;
					const isDirect = (flight.transfers || 0) === 0;
					
					if (!airlineMap.has(code)) {
						airlineMap.set(code, { direct: isDirect });
					} else if (isDirect && !airlineMap.get(code)!.direct) {
						// Update if we found a direct flight for this airline
						airlineMap.set(code, { direct: true });
					}
				}
			});

			// Fetch airline data from CMS
			if (airlineMap.size > 0) {
				const airlineCodes = Array.from(airlineMap.keys());
				const airlinesResult = await payload.find({
					collection: 'airlines',
					where: {
						iataCode: { in: airlineCodes },
					},
					limit: airlineCodes.length,
					locale: locale as 'ru' | 'en',
				});

				airlines = airlinesResult.docs.map((doc) => ({
					name: doc.name || '',
					slug: doc.slug || doc.iataCode?.toLowerCase() || '',
					iataCode: doc.iataCode || '',
					direct: airlineMap.get(doc.iataCode)?.direct || false,
				}));
			}

			console.log(`[route-page] Aggregated ${airlines.length} airlines`);
			await cacheManager.set({ key: airlinesCacheKey, ttl: CACHE_TTL.AIRLINES }, airlines);
			airlinesCacheHit = false;
		}

		// ============================================
		// 5. AIRPORTS (48h) - From flights
		// ============================================
		const airportsCacheKey = `route-airports:${origin}:${destination}:${locale}:${currency}`;
		const airportsCached = await cacheManager.get<RouteAirport[]>({
			key: airportsCacheKey,
			ttl: CACHE_TTL.AIRPORTS,
		});
		let airportsCacheHit = Boolean(airportsCached?.data);
		let airports: RouteAirport[] = airportsCached?.data || [];

		if (!airportsCacheHit && hasFlights) {
			console.log('[route-page] Aggregating airports from flights');

			// Extract unique airports from flights (origin and destination airports)
			const airportCodes = new Set<string>();
			flights.forEach((flight) => {
				if (flight.originAirport) {
					airportCodes.add(flight.originAirport.iataCode);
				}
				if (flight.destinationAirport) {
					airportCodes.add(flight.destinationAirport.iataCode);
				}
			});

			// Fetch airport data from CMS with city relations
			if (airportCodes.size > 0) {
				const airportsResult = await payload.find({
					collection: 'airports',
					where: {
						iataCode: { in: Array.from(airportCodes) },
					},
					depth: 1, // Include city relation
					limit: airportCodes.size,
					locale: locale as 'ru' | 'en',
				});

				airports = airportsResult.docs
					.filter((doc) => doc.city && typeof doc.city === 'object')
					.map((doc) => {
						const city = doc.city as any;
						return {
							name: doc.name,
							iataCode: doc.iataCode,
							slug: doc.slug || doc.iataCode?.toLowerCase() || '',
							distanceToCityCenter: doc.distanceToCityCenter ?? undefined,
							city: {
								name: city.name || '',
								iataCode: city.iataCode || '',
								slug: city.slug || city.iataCode?.toLowerCase() || '',
							},
						};
					});
			}

			console.log(`[route-page] Aggregated ${airports.length} airports`);
			await cacheManager.set({ key: airportsCacheKey, ttl: CACHE_TTL.AIRPORTS }, airports);
			airportsCacheHit = false;
		}

		// ============================================
		// 6. POPULAR ROUTES FROM ORIGIN (48h)
		// ============================================
		const popularRoutesLayer = await getCachedOrBuild<RoutePopularDestination[]>({
			key: `route-popular-routes:${origin}:${locale}:${currency}`,
			ttl: CACHE_TTL.POPULAR_ROUTES,
			onMiss: async () => {
				console.log('[route-page] Fetching popular routes from API');

				const popularRoutesResult = await aviasalesProvider.getPopularDirectionsTo({
					destination: origin,
					locale,
					currency,
					limit: 20,
					page: 1,
				});

				if (!popularRoutesResult.success || !popularRoutesResult.data) {
					console.warn('[route-page] Popular routes API error:', popularRoutesResult.error);
					return [];
				}

				const directions = popularRoutesResult.data;
				const cityCodes = directions
					.map((direction) => direction.origin)
					.filter((code): code is string => Boolean(code) && code.length > 0);

				const citiesResult = await payload.find({
					collection: 'cities',
					where: {
						iataCode: { in: cityCodes },
					},
					limit: cityCodes.length,
					locale: locale as 'ru' | 'en',
				});

				const cityDataMap = new Map<string, { name: string; slug: string }>();
				for (const city of citiesResult.docs) {
					if (!city.iataCode) {
						continue;
					}

					cityDataMap.set(city.iataCode, {
						name: city.name || '',
						slug: city.slug || city.iataCode.toLowerCase() || '',
					});
				}

				const popularRoutes = directions.map((direction) => {
					const cityData = cityDataMap.get(direction.origin) || { name: '', slug: '' };
					return {
						city: {
							name: cityData.name,
							iataCode: direction.origin,
							slug: cityData.slug,
						},
						minPrice: direction.price || 0,
						currency: direction.currency || currency,
					};
				});

				console.log(`[route-page] Fetched ${popularRoutes.length} popular routes`);
				return popularRoutes;
			},
		});
		const popularRoutes = popularRoutesLayer.data;

		// ============================================
		// RESPONSE
		// ============================================
		const cacheStatus = buildCacheStatus([
			{ key: 'calendar', value: calendarLayer.hit ? 'hit' : 'miss' },
			{ key: 'flights', value: flightsLayer.hit ? 'hit' : 'miss' },
			{ key: 'facts', value: hasFlights ? (factsCacheHit ? 'hit' : 'miss') : 'n/a' },
			{ key: 'airlines', value: hasFlights ? (airlinesCacheHit ? 'hit' : 'miss') : 'n/a' },
			{ key: 'airports', value: hasFlights ? (airportsCacheHit ? 'hit' : 'miss') : 'n/a' },
			{ key: 'routes', value: popularRoutesLayer.hit ? 'hit' : 'miss' },
		]);

		const response = {
			meta: {
				locale,
				currency,
				origin,
				destination,
				cacheStatus,
			},
			calendar,
			flights,
			facts,
			airlines,
			airports,
			popularRoutes,
		};

		return pageSuccessResponse(response, {
			ttlSeconds: HTTP_CACHE_TTL.ROUTE_PAGE,
			cacheStatus,
		});
	} catch (error) {
		console.error('[route-page] Internal error:', error);
		return errorResponse(
			'INTERNAL_ERROR',
			error instanceof Error ? error.message : 'Unknown error',
			500,
		);
	}
}
