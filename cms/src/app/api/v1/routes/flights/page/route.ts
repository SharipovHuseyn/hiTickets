import { NextRequest } from 'next/server';
import { getPayload } from 'payload';
import config from '@payload-config';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { cacheManager } from '@/integrations/travelpayouts/core/cache-manager';
import { enrichFlights } from '@/integrations/travelpayouts/enrichment';
import { pageErrorResponse } from '../../../page-error-response';
import { parseAndValidatePageRequest } from '../../../page-request';
import { pageSuccessResponse } from '../../../page-response';
import { PAGE_CACHE_TTL, getCachedOrBuild } from '../../../page-cache-utils';
import { buildCacheStatus } from '../../../cache-status';
import { getCurrentMonthString, filterFlightsByMonth, normalizeDepartureMonth } from '../../../flight-date-utils';
import { calculateCalendarStats, createEmptyCalendar } from '../../../page-calendar-fetch';
import { findPageGlobal } from '../../../page-static';
import type { EnrichedFlight } from '@/integrations/travelpayouts/enrichment';
import type { CmsLocale } from '../../../locale-utils';

export const dynamic = 'force-dynamic';

type PayloadClient = any;

type EnrichedEntity = {
	iataCode: string;
	name: string;
	slug: string;
	minPrice?: number;
};

type RouteFacts = {
	avgFlightTime: number | null;
	distance: number | null;
	timeDifference: number | null;
	flightsPerWeek: number;
	minPrice: number | null;
	avgPrice: number | null;
	earliestDeparture: string | null;
	latestDeparture: string | null;
};

type RouteAirport = {
	name: string;
	iataCode: string;
	slug: string;
	distanceToCityCenter?: number | null;
	city: {
		name: string;
		iataCode: string;
		slug: string;
	};
};

type RouteMeta = {
	locale: string;
	currency: string;
	origin: {
		iataCode: string;
		name: string;
		slug: string;
	};
	destination: {
		iataCode: string;
		name: string;
		slug: string;
	};
	cacheStatus: string;
};

type RoutePageData = {
	pageData: null;
	pageGlobalData: unknown;
	calendar: {
		data: any[];
		stats: {
			minPrice: number | null;
			maxPrice: number | null;
			avgPrice: number | null;
			minDuration: number | null;
			avgDuration: number | null;
			maxDuration: number | null;
			daysWithPrices: number;
		};
	};
	flights: EnrichedFlight[];
	facts: RouteFacts;
	airlines: EnrichedEntity[];
	airports: RouteAirport[];
	popularRoutes: EnrichedEntity[];
};

function createEmptyFacts(): RouteFacts {
	return {
		avgFlightTime: null,
		distance: null,
		timeDifference: null,
		flightsPerWeek: 0,
		minPrice: null,
		avgPrice: null,
		earliestDeparture: null,
		latestDeparture: null,
	};
}

function createEmptyDataStructure(): RoutePageData {
	return {
		pageData: null,
		pageGlobalData: null,
		calendar: createEmptyCalendar(),
		flights: [],
		facts: createEmptyFacts(),
		airlines: [],
		airports: [],
		popularRoutes: [],
	};
}

function calculateFacts(flights: EnrichedFlight[]): RouteFacts {
	if (flights.length === 0) {
		return createEmptyFacts();
	}

	const prices = flights.map((flight) => flight.price);
	const durations = flights
		.map((flight) => flight.duration)
		.filter((duration): duration is number => duration !== undefined && duration > 0);
	const departureDates = flights
		.map((flight) => flight.departDate)
		.filter((departDate): departDate is string => Boolean(departDate));
	const departureTimes = flights
		.map((flight) => extractDepartureTime(flight.departDate))
		.filter((time): time is string => Boolean(time));

	const weekBuckets = new Map<string, number>();
	for (const departDate of departureDates) {
		const date = new Date(departDate);
		const bucket = `${date.getFullYear()}-${date.getMonth()}-${Math.ceil(date.getDate() / 7)}`;
		weekBuckets.set(bucket, (weekBuckets.get(bucket) || 0) + 1);
	}

	const sortedDepartureTimes = departureTimes
		.slice()
		.sort((left, right) => parseTimeToMinutes(left) - parseTimeToMinutes(right));

	return {
		avgFlightTime:
			durations.length > 0
				? Math.round(durations.reduce((total, value) => total + value, 0) / durations.length)
				: null,
		distance: null,
		timeDifference: null,
		flightsPerWeek:
			weekBuckets.size > 0
				? Math.round(
						Array.from(weekBuckets.values()).reduce((total, value) => total + value, 0) /
							weekBuckets.size,
				  )
				: 0,
		minPrice: prices.length > 0 ? Math.min(...prices) : null,
		avgPrice:
			prices.length > 0
				? Math.round(prices.reduce((total, value) => total + value, 0) / prices.length)
				: null,
		earliestDeparture: sortedDepartureTimes.length > 0 ? sortedDepartureTimes[0] : null,
		latestDeparture:
			sortedDepartureTimes.length > 0
				? sortedDepartureTimes[sortedDepartureTimes.length - 1]
				: null,
	};
}

function extractDepartureTime(value: string): string | null {
	const match = value.match(/T(\d{2}:\d{2})/);
	if (match) {
		return match[1];
	}

	const parsedDate = new Date(value);
	if (Number.isNaN(parsedDate.getTime())) {
		return null;
	}

	return `${String(parsedDate.getHours()).padStart(2, '0')}:${String(parsedDate.getMinutes()).padStart(2, '0')}`;
}

function parseTimeToMinutes(time: string): number {
	const [hours, minutes] = time.split(':').map(Number);
	return hours * 60 + minutes;
}

async function getCityMeta(payload: PayloadClient, iataCode: string, locale: CmsLocale) {
	const cityResult = await payload.find({
		collection: 'cities',
		where: { iataCode: { equals: iataCode } },
		limit: 1,
		locale,
	});

	const doc = cityResult.docs[0];
	if (!doc) {
		return {
			iataCode,
			name: iataCode,
			slug: iataCode.toLowerCase(),
		};
	}

	return {
		iataCode: doc.iataCode || iataCode,
		name: doc.name || iataCode,
		slug: doc.slug || iataCode.toLowerCase(),
	};
}

function extractAirportMinPriceMap(flights: EnrichedFlight[]) {
	const airportPrices = new Map<string, number>();

	for (const flight of flights) {
		const originAirportCode = flight.originAirport?.iataCode;
		if (originAirportCode) {
			const prev = airportPrices.get(originAirportCode);
			if (prev === undefined || flight.price < prev) {
				airportPrices.set(originAirportCode, flight.price);
			}
		}

		const destinationAirportCode = flight.destinationAirport?.iataCode;
		if (destinationAirportCode) {
			const prev = airportPrices.get(destinationAirportCode);
			if (prev === undefined || flight.price < prev) {
				airportPrices.set(destinationAirportCode, flight.price);
			}
		}
	}

	return airportPrices;
}

/**
 * GET /api/v1/routes/flights/page
 *
 * Query params:
 * - origin: IATA код аэропорта отправления (required)
 * - destination: IATA код аэропорта назначения (required)
 * - locale: ru, en (default: ru)
 * - currency: RUB, USD, EUR... (default: RUB)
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
			return pageErrorResponse({
				code: 'INVALID_PARAMETER',
				message: 'Both origin and destination are required',
				statusCode: 400,
				meta: { locale, currency },
				emptyDataStructure: createEmptyDataStructure(),
			});
		}

		const originLower = origin.toLowerCase();
		const destinationLower = destination.toLowerCase();
		const currencyLower = currency.toLowerCase();
		const departureMonth = normalizeDepartureMonth(searchParams) || getCurrentMonthString();

		console.log(
			`[route-page] Request for ${origin} -> ${destination}, locale=${locale}, currency=${currency}`,
		);

		const [originMeta, destinationMeta, pageGlobalData] = await Promise.all([
			getCityMeta(payload, origin, locale),
			getCityMeta(payload, destination, locale),
			findPageGlobal(payload, 'flights-route-details-page', locale).catch(() => null),
		]);

		const calendarLayer = await getCachedOrBuild(cacheManager, {
			key: `route-calendar:${originLower}:${destinationLower}:${locale}:${currencyLower}:${departureMonth}`,
			ttl: PAGE_CACHE_TTL.CALENDAR,
			logLabel: 'route-page',
			onMiss: async () => {
				const calendarResult = await aviasalesProvider.getGroupedPrices({
					origin,
					destination,
					departure_at: departureMonth,
					group_by: 'departure_at',
					currency,
					market: locale,
				});

				if (!calendarResult.success || !calendarResult.data) {
					console.warn('[route-page] Calendar API error:', calendarResult.error);
					return createEmptyCalendar();
				}

				return {
					data: calendarResult.data,
					stats: calculateCalendarStats(calendarResult.data),
				};
			},
		});

		const flightsLayer = await getCachedOrBuild(cacheManager, {
			key: `route-flights:${originLower}:${destinationLower}:${locale}:${currencyLower}:${departureMonth}`,
			ttl: PAGE_CACHE_TTL.FLIGHTS,
			logLabel: 'route-page',
			onMiss: async () => {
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
					return [] as EnrichedFlight[];
				}

				const filteredFlights = filterFlightsByMonth(flightsResult.data, departureMonth);
				if (filteredFlights.length === 0) {
					return [] as EnrichedFlight[];
				}

				return enrichFlights(payload, filteredFlights, locale);
			},
		});
		const flights = flightsLayer.data;
		const hasFlights = flights.length > 0;

		const facts = calculateFacts(flights);

		const airlinesLayer = await getCachedOrBuild(cacheManager, {
			key: `route-airlines:${originLower}:${destinationLower}:${locale}:${currencyLower}:${departureMonth}`,
			ttl: PAGE_CACHE_TTL.FLIGHT_DERIVATIVES,
			logLabel: 'route-page',
			onMiss: async () => {
				if (!hasFlights) return [] as EnrichedEntity[];

				const airlineState = new Map<string, { direct: boolean; minPrice: number }>();
				for (const flight of flights) {
					const airlineCode = flight.airline?.iataCode;
					if (!airlineCode) continue;

					const isDirect = (flight.transfers || 0) === 0;
					const existing = airlineState.get(airlineCode);
					if (!existing) {
						airlineState.set(airlineCode, { direct: isDirect, minPrice: flight.price });
						continue;
					}

					existing.direct = existing.direct || isDirect;
					existing.minPrice = Math.min(existing.minPrice, flight.price);
				}

				const airlineCodes = Array.from(airlineState.keys());
				if (airlineCodes.length === 0) return [] as EnrichedEntity[];

				const airlinesResult = await payload.find({
					collection: 'airlines',
					where: { iataCode: { in: airlineCodes } },
					limit: airlineCodes.length,
					locale,
				});

				return airlinesResult.docs.map((doc: any) => ({
					iataCode: doc.iataCode || '',
					name: doc.name || doc.iataCode || '',
					slug: doc.slug || doc.iataCode?.toLowerCase() || '',
					minPrice: airlineState.get(doc.iataCode || '')?.minPrice,
				}));
			},
		});

		const airportsLayer = await getCachedOrBuild(cacheManager, {
			key: `route-airports:${originLower}:${destinationLower}:${locale}:${currencyLower}:${departureMonth}`,
			ttl: PAGE_CACHE_TTL.FLIGHT_DERIVATIVES,
			logLabel: 'route-page',
			onMiss: async () => {
				if (!hasFlights) return [] as RouteAirport[];

				const airportCodes = new Set<string>();
				for (const flight of flights) {
					if (flight.originAirport?.iataCode) airportCodes.add(flight.originAirport.iataCode);
					if (flight.destinationAirport?.iataCode) {
						airportCodes.add(flight.destinationAirport.iataCode);
					}
				}

				if (airportCodes.size === 0) return [] as RouteAirport[];

				const airportMinPriceMap = extractAirportMinPriceMap(flights);

				const airportsResult = await payload.find({
					collection: 'airports',
					where: { iataCode: { in: Array.from(airportCodes) } },
					depth: 1,
					limit: airportCodes.size,
					locale,
				});

				return airportsResult.docs
					.filter((doc: any) => doc.city && typeof doc.city === 'object')
					.map((doc: any) => ({
						name: doc.name || '',
						iataCode: doc.iataCode || '',
						slug: doc.slug || doc.iataCode?.toLowerCase() || '',
						distanceToCityCenter: doc.distanceToCityCenter ?? null,
						minPrice: airportMinPriceMap.get(doc.iataCode || ''),
						city: {
							name: doc.city?.name || '',
							iataCode: doc.city?.iataCode || '',
							slug: doc.city?.slug || doc.city?.iataCode?.toLowerCase() || '',
						},
					}));
			},
		});

		const popularRoutesLayer = await getCachedOrBuild(cacheManager, {
			key: `route-popular-routes:${originLower}:${locale}:${currencyLower}`,
			ttl: PAGE_CACHE_TTL.POPULAR_ROUTES,
			logLabel: 'route-page',
			onMiss: async () => {
				const directionsResult = await aviasalesProvider.getCityDirections({
					origin,
					currency,
					market: locale,
				});

				if (!directionsResult.success || !directionsResult.data) {
					console.warn('[route-page] Popular routes API error:', directionsResult.error);
					return [] as EnrichedEntity[];
				}

				const directionsEntries = Object.entries(directionsResult.data)
					.map(([cityCode, route]) => ({ cityCode, minPrice: route.price || 0 }))
					.filter((item) => item.cityCode && item.minPrice > 0)
					.sort((left, right) => left.minPrice - right.minPrice)
					.slice(0, 20);

				const cityCodes = directionsEntries.map((item) => item.cityCode);
				if (cityCodes.length === 0) return [] as EnrichedEntity[];

				const citiesResult = await payload.find({
					collection: 'cities',
					where: { iataCode: { in: cityCodes } },
					limit: cityCodes.length,
					locale,
				});

				const cityMap = new Map<string, { name: string; slug: string }>();
				for (const city of citiesResult.docs) {
					if (city.iataCode) {
						cityMap.set(city.iataCode, {
							name: city.name || city.iataCode,
							slug: city.slug || city.iataCode.toLowerCase(),
						});
					}
				}

				return directionsEntries.map((entry) => {
					const cityMeta = cityMap.get(entry.cityCode) || {
						name: entry.cityCode,
						slug: entry.cityCode.toLowerCase(),
					};

					return {
						iataCode: entry.cityCode,
						name: cityMeta.name,
						slug: cityMeta.slug,
						minPrice: entry.minPrice,
					};
				});
			},
		});

		const cacheStatus = buildCacheStatus([
			{ key: 'calendar', value: calendarLayer.hit ? 'hit' : 'miss' },
			{ key: 'flights', value: flightsLayer.hit ? 'hit' : 'miss' },
			{ key: 'facts', value: 'n/a' },
			{ key: 'airlines', value: hasFlights ? (airlinesLayer.hit ? 'hit' : 'miss') : 'n/a' },
			{ key: 'airports', value: hasFlights ? (airportsLayer.hit ? 'hit' : 'miss') : 'n/a' },
			{ key: 'routes', value: popularRoutesLayer.hit ? 'hit' : 'miss' },
		]);

		const meta: RouteMeta = {
			locale,
			currency,
			origin: originMeta,
			destination: destinationMeta,
			cacheStatus,
		};

		const data: RoutePageData = {
			pageData: null,
			pageGlobalData,
			calendar: calendarLayer.data,
			flights,
			facts,
			airlines: airlinesLayer.data,
			airports: airportsLayer.data,
			popularRoutes: popularRoutesLayer.data,
		};

		return pageSuccessResponse(data, {
			meta,
			ttlSeconds: PAGE_CACHE_TTL.FLIGHTS,
			vary: 'Accept-Language, X-User-Geo',
		});
	} catch (error) {
		console.error('[route-page] Internal error:', error);
		return pageErrorResponse({
			code: 'INTERNAL_ERROR',
			message: error instanceof Error ? error.message : 'Unknown error',
			statusCode: 500,
			meta: {},
			emptyDataStructure: createEmptyDataStructure(),
		});
	}
}
