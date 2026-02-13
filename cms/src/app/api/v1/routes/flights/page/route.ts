// cms/src/app/api/v1/routes/flights/page/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { getPayload } from 'payload';
import config from '@payload-config';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { cacheManager } from '@/integrations/travelpayouts/core/cache-manager';
import { enrichFlights } from '@/integrations/travelpayouts/enrichment';
import { errorResponse, HTTP_CACHE_TTL } from '../../../travelpayouts/utils';
import { getValidCurrencies, isValidCurrency } from '../../../currencies';
import type { NormalizedFlight, NormalizedCalendarPrice, NormalizedDirection } from '@/integrations/travelpayouts/providers/aviasales/types';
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

	// Parse and validate parameters
	const origin = searchParams.get('origin')?.toUpperCase();
	const destination = searchParams.get('destination')?.toUpperCase();
	const locale = searchParams.get('locale')?.toLowerCase() || 'ru';
	const currency = searchParams.get('currency')?.toUpperCase() || 'RUB';

	// Validate required params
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

	try {
		const payload = await getPayload({ config });

		// Get valid locales from Payload config
		const payloadConfig = payload.config;
		const validLocales = payloadConfig.localization
			? payloadConfig.localization.locales.map((loc) =>
					typeof loc === 'string' ? loc : loc.code,
			  )
			: ['ru'];

		// Get valid currencies from shared module
		const validCurrencies = getValidCurrencies();

		// Validate locale
		if (!validLocales.includes(locale)) {
			return errorResponse(
				'INVALID_PARAMS',
				`Invalid locale. Allowed: ${validLocales.join(', ')}`,
				400,
			);
		}

		// Validate currency
		if (!isValidCurrency(currency)) {
			return errorResponse(
				'INVALID_PARAMS',
				`Invalid currency. Allowed: ${validCurrencies.join(', ')}`,
				400,
			);
		}

		// Get current month for departure_at
		const today = new Date();
		const departureMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

		// ============================================
		// 1. CALENDAR DATA (48h)
		// ============================================
		const calendarCacheKey = `route-calendar:${origin}:${destination}:${locale}:${currency}`;
		const calendarCached = await cacheManager.get<NormalizedCalendarPrice[]>({
			key: calendarCacheKey,
			ttl: CACHE_TTL.CALENDAR,
		});
		let calendar: NormalizedCalendarPrice[] = calendarCached?.data || [];

		if (!calendarCached?.data) {
			console.log('[route-page] Fetching calendar from API');

			const calendarResult = await aviasalesProvider.getGroupedPrices({
				origin,
				destination,
				departure_at: departureMonth,
				group_by: 'departure_at',
				currency: currency,
				market: locale,
			});

			if (calendarResult.success && calendarResult.data) {
				calendar = calendarResult.data;
				await cacheManager.set({ key: calendarCacheKey, ttl: CACHE_TTL.CALENDAR }, calendar);
			} else {
				console.warn('[route-page] Calendar API error:', calendarResult.error);
			}
		}

		// ============================================
		// 2. FLIGHTS DATA (48h) - With enrichment
		// ============================================
		const flightsCacheKey = `route-flights:${origin}:${destination}:${locale}:${currency}`;
		const flightsCached = await cacheManager.get<EnrichedFlight[]>({
			key: flightsCacheKey,
			ttl: CACHE_TTL.FLIGHTS,
		});
		let flights: EnrichedFlight[] = flightsCached?.data || [];

		if (!flightsCached?.data) {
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
				currency: currency,
			});

			if (!flightsResult.success || !flightsResult.data) {
				console.warn('[route-page] Flights API error:', flightsResult.error);
				flights = [];
			} else {
				console.log(`[route-page] API returned ${flightsResult.data.length} flights`);

				// Filter by departDate month (в случае если API вернул лишние данные)
				const filteredFlights = flightsResult.data.filter((flight) => {
					return flight.departDate?.startsWith(departureMonth);
				});

				console.log(`[route-page] Filtered to ${filteredFlights.length} flights for month ${departureMonth}`);

				// Enrich flights with city/airport/airline names
				if (filteredFlights.length > 0) {
					flights = await enrichFlights(payload, filteredFlights, locale);
					console.log(`[route-page] Enriched ${flights.length} flights`);
				} else {
					flights = [];
				}

				// Cache enriched flights
				await cacheManager.set({ key: flightsCacheKey, ttl: CACHE_TTL.FLIGHTS }, flights);
			}
		}

		const hasFlights = flights && flights.length > 0;

		// ============================================
		// 3. FACTS (30д) - Calculated from flights
		// ============================================
		const factsCacheKey = `route-facts:${origin}:${destination}:${locale}:${currency}`;
		const factsCached = await cacheManager.get<RouteFacts>({
			key: factsCacheKey,
			ttl: CACHE_TTL.FACTS,
		});
		let facts: RouteFacts = factsCached?.data || {};

		if (!factsCached?.data && hasFlights) {
			console.log('[route-page] Calculating facts from flights');

			// Calculate facts from flights
			const prices = flights.map((f) => f.price);
			const durations = flights.map((f) => f.duration).filter((d): d is number => d !== undefined);
			const departureTimes = flights
				.map((f) => f.departDate)
				.filter((d): d is string => d !== undefined)
				.sort();

			// Group flights by week
			const weekMap = new Map<string, number>();
			flights.forEach((flight) => {
				if (flight.departDate) {
					const date = new Date(flight.departDate);
					const weekKey = `${date.getFullYear()}-W${Math.ceil(date.getDate() / 7)}`;
					weekMap.set(weekKey, (weekMap.get(weekKey) || 0) + 1);
				}
			});

			facts = {
				avgFlightTime: durations.length > 0 ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : undefined,
				distance: undefined, // Можно добавить расчет дистанции если нужно
				timeDifference: undefined, // Можно добавить расчет разницы во времени
				flightsPerWeek: weekMap.size > 0 ? Math.round(Array.from(weekMap.values()).reduce((a, b) => a + b, 0) / weekMap.size) : undefined,
				minPrice: prices.length > 0 ? Math.min(...prices) : undefined,
				avgPrice: prices.length > 0 ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : undefined,
				earliestDeparture: departureTimes.length > 0 ? departureTimes[0] : undefined,
				latestDeparture: departureTimes.length > 0 ? departureTimes[departureTimes.length - 1] : undefined,
			};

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
		let airlines: RouteAirline[] = airlinesCached?.data || [];

		if (!airlinesCached?.data && hasFlights) {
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
		}

		// ============================================
		// 5. AIRPORTS (48h) - From flights
		// ============================================
		const airportsCacheKey = `route-airports:${origin}:${destination}:${locale}:${currency}`;
		const airportsCached = await cacheManager.get<RouteAirport[]>({
			key: airportsCacheKey,
			ttl: CACHE_TTL.AIRPORTS,
		});
		let airports: RouteAirport[] = airportsCached?.data || [];

		if (!airportsCached?.data && hasFlights) {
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
							distanceToCityCenter: doc.distanceToCityCenter,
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
		}

		// ============================================
		// 6. POPULAR ROUTES FROM ORIGIN (48h)
		// ============================================
		const popularRoutesCacheKey = `route-popular-routes:${origin}:${locale}:${currency}`;
		const popularRoutesCached = await cacheManager.get<RoutePopularDestination[]>({
			key: popularRoutesCacheKey,
			ttl: CACHE_TTL.POPULAR_ROUTES,
		});
		let popularRoutes: RoutePopularDestination[] = popularRoutesCached?.data || [];

		if (!popularRoutesCached?.data) {
			console.log('[route-page] Fetching popular routes from API');

			const popularRoutesResult = await aviasalesProvider.getPopularDirectionsTo({
				destination: origin, // API parameter is "destination" but means "from where"
				locale: locale,
				currency: currency,
				limit: 20,
				page: 1,
			});

			if (popularRoutesResult.success && popularRoutesResult.data) {
				const directions = popularRoutesResult.data;

				// Extract unique city codes to fetch slugs and names
				const cityCodes = directions
					.map((d) => d.origin)
					.filter((code): code is string => !!code && code.length > 0);
					
				const citiesResult = await payload.find({
					collection: 'cities',
					where: {
						iataCode: { in: cityCodes },
					},
					limit: cityCodes.length,
					locale: locale as 'ru' | 'en',
				});

				// Create a map of city code to city data
				const cityDataMap = new Map<string, { name: string; slug: string }>();
				citiesResult.docs.forEach((city) => {
					if (city.iataCode) {
						cityDataMap.set(city.iataCode, {
							name: city.name || '',
							slug: city.slug || city.iataCode?.toLowerCase() || '',
						});
					}
				});

				popularRoutes = directions.map((dir) => {
					const cityData = cityDataMap.get(dir.origin) || { name: '', slug: '' };
					return {
						city: {
							name: cityData.name,
							iataCode: dir.origin,
							slug: cityData.slug,
						},
						minPrice: dir.price || 0,
						currency: dir.currency || currency,
					};
				});
			} else {
				console.warn('[route-page] Popular routes API error:', popularRoutesResult.error);
			}

			console.log(`[route-page] Fetched ${popularRoutes.length} popular routes`);
			await cacheManager.set(
				{ key: popularRoutesCacheKey, ttl: CACHE_TTL.POPULAR_ROUTES },
				popularRoutes,
			);
		}

		// ============================================
		// RESPONSE
		// ============================================
		const cacheStatus = [
			calendarCached?.data ? 'calendar:hit' : 'calendar:miss',
			flightsCached?.data ? 'flights:hit' : 'flights:miss',
			factsCached?.data ? 'facts:hit' : 'facts:miss',
			airlinesCached?.data ? 'airlines:hit' : 'airlines:miss',
			airportsCached?.data ? 'airports:hit' : 'airports:miss',
			popularRoutesCached?.data ? 'routes:hit' : 'routes:miss',
		].join(',');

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

		return NextResponse.json(
			{
				success: true,
				data: response,
			},
			{
				headers: {
					'Cache-Control': `public, s-maxage=${HTTP_CACHE_TTL.ROUTE_PAGE}, stale-while-revalidate=${HTTP_CACHE_TTL.ROUTE_PAGE * 2}`,
					'X-Cache-Status': cacheStatus,
				},
			},
		);
	} catch (error) {
		console.error('[route-page] Internal error:', error);
		return errorResponse(
			'INTERNAL_ERROR',
			error instanceof Error ? error.message : 'Unknown error',
			500,
		);
	}
}
