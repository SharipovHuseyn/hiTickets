// cms/src/app/api/v1/cities/[code]/page/route.ts

import { NextRequest } from 'next/server';
import { getPayload } from 'payload';
import config from '@payload-config';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { cacheManager } from '@/integrations/travelpayouts/core/cache-manager';
import { parseAndValidatePageRequest } from '../../../page-request';
import { pageSuccessResponse } from '../../../page-response';
import { pageErrorResponse } from '../../../page-error-response';
import { buildCacheStatus } from '../../../cache-status';
import { getCachedOrBuild, PAGE_CACHE_TTL } from '../../../page-cache-utils';
import { getNext7DaysWindow, filterFlightsBy7DayWindow, normalizeDepartureMonth, getCurrentMonthString } from '../../../flight-date-utils';
import { getFactsWithL2 } from '../../../page-facts-l2';
import { extractUniqueAirlineCodes } from '../../../flight-aggregations';
import { calculateCalendarStats } from '../../../page-calendar-fetch';
import {
	buildCityPageData,
	findCityByCode,
	findPageGlobal,
	getOrBuildStaticData,
} from '../../../page-static';
import {
	aggregateFacts,
	aggregateSecondary,
} from '../../utils';
import { buildRefs } from '../../utils/build-refs';
import type { CityFacts, SecondaryData } from '../../types';
import type { NormalizedFlight } from '@/integrations/travelpayouts/providers/aviasales/types';

export const dynamic = 'force-dynamic';

interface CityPageContext {
	params: Promise<{
		code: string;
	}>;
}

/**
 * GET /api/v1/cities/[code]/page
 *
 * Query params:
 * - origin: IATA код города пользователя (optional)
 * - locale: ru, en, az (default: ru)
 * - currency: RUB, USD, EUR, AZN, KZT, UZS, GEL (default: RUB)
 * 
 * Calendar-specific params:
 * - departure_at: YYYY-MM or YYYY-MM-DD (default: today)
 * - month: YYYY-MM (alias for departure_at)
 * - direct: true/false (only direct flights in calendar, default: false)
 * - min_trip_duration: number (minimum trip duration in days for RT tickets)
 * - max_trip_duration: number (maximum trip duration in days for RT tickets)
 */
export async function GET(request: NextRequest, context: CityPageContext) {
	const { code } = await context.params;
	const cityCode = code.toUpperCase(); // IATA codes are stored in uppercase
	const { searchParams } = new URL(request.url);

	// Calendar-specific parameters
	const minTrip = searchParams.get('min_trip_duration');
	const maxTrip = searchParams.get('max_trip_duration');
	const minTripDuration = minTrip ? parseInt(minTrip, 10) : undefined;
	const maxTripDuration = maxTrip ? parseInt(maxTrip, 10) : undefined;
	const calendarDirect = searchParams.get('direct') === 'true';

	try {
		const payload = await getPayload({ config });

		const parsedRequest = parseAndValidatePageRequest(searchParams, payload.config);
		if (parsedRequest.error) {
			return parsedRequest.error;
		}

		const { origin, locale, currency } = parsedRequest.params!;
		const isSameRoute = Boolean(origin && origin === cityCode);

		console.log(
			`[city-page] Request for ${cityCode}, origin=${origin || 'none'}, locale=${locale}, currency=${currency}`,
		);

		// ============================================
		// 1. STATIC DATA (7d) - City + CitiesFlightsPage
		// ============================================
		const staticCacheKey = `city-page-static:${cityCode}:${locale}`;
		const staticData = await getOrBuildStaticData<{
			pageData: any;
			pageGlobalData: any;
		}>({
			cacheManager,
			cacheKey: staticCacheKey,
		ttl: PAGE_CACHE_TTL.STATIC,
			logLabel: 'city-page',
			build: async () => {
				const cityDoc = await findCityByCode(payload, cityCode, locale);

				if (!cityDoc) {
					return null;
				}

				const pageGlobal = await findPageGlobal(payload, 'cities-flights-page', locale);
				const pageData = buildCityPageData(cityDoc);

				return { pageData, pageGlobalData: pageGlobal };
			},
		});

		if (!staticData) {
		return pageErrorResponse({
			code: 'CITY_NOT_FOUND',
			message: `City ${cityCode} not found`,
			statusCode: 404,
			meta: { locale, currency },
			emptyDataStructure: {
				pageData: null,
				pageGlobalData: null,
				facts: null,
				directFlightsToCity: [],
				airports: [],
				flights: [],
				airlines: [],
				_refs: null,
				calendar: null,
				userGeo: null,
			},
		});

		// ============================================
		// 2. FACTS DATA (30d) - MongoDB L2 fallback
		// ============================================
		const factsResult = await getFactsWithL2<CityFacts>({
			cacheManager,
			payload,
			cacheKey: `city-facts:${cityCode}`,
		ttl: PAGE_CACHE_TTL.FACTS,
			collection: 'cities',
			where: { iataCode: { equals: cityCode } },
			getStatistics: (doc) => ({
				directFlightsToCity: doc.statistics?.directFlightsToCity || 0,
				citiesToCity: doc.statistics?.citiesToCity || 0,
				airportsCount: doc.statistics?.airportsCount || 0,
				lastUpdated: doc.statistics?.factsLastUpdated || new Date().toISOString(),
			}),
			isStatisticsFresh: (doc) => {
				const lastUpdated = doc.statistics?.factsLastUpdated;
				return Boolean(
					lastUpdated &&
						new Date(lastUpdated).getTime() > Date.now() - PAGE_CACHE_TTL.FACTS * 1000,
				);
			},
			fetchFromAPI: async () => {
				const apiResult = await aviasalesProvider.getPricesForDates({
					destination: cityCode,
					unique: true,
					direct: true,
					limit: 200,
					sorting: 'price',
					market: 'ru',
					currency: 'RUB',
				});

				if (!apiResult.success || !apiResult.data) {
					return { success: false, error: apiResult.error };
				}

				return { success: true, flights: apiResult.data };
			},
			calculateFacts: (flights) => aggregateFacts(flights),
			updateStatistics: async (doc, facts) => {
				await payload.update({
					collection: 'cities',
					id: doc.id,
					data: {
						statistics: {
							directFlightsToCity: facts.directFlightsToCity,
							citiesToCity: facts.citiesToCity,
							airportsCount: facts.airportsCount,
							factsLastUpdated: facts.lastUpdated,
						},
					},
				});
			},
			logLabel: 'city-page',
		});

		const facts = factsResult.data;
		const factsFlights = factsResult.source === 'api' ? factsResult.apiFlights : null;

		// ============================================
		// 3. SECONDARY DATA (14d)
		// ============================================
		const secondaryLayer = await getCachedOrBuild(cacheManager, {
			key: `city-secondary:${cityCode}:${locale}:${currency}`,
		ttl: PAGE_CACHE_TTL.FLIGHT_DERIVATIVES,
			logLabel: 'city-page',
			onMiss: async () => {
				// Reuse factsFlights if available from API call
				let flights = factsFlights;

				// If facts came from cache/mongo, we need to fetch flights for secondary
				if (!flights) {
					const apiResult = await aviasalesProvider.getPricesForDates({
						destination: cityCode,
						unique: true,
						direct: true,
						limit: 200,
						sorting: 'price',
						market: 'ru',
						currency: 'RUB',
					});

					if (!apiResult.success || !apiResult.data) {
						console.error('[city-page] Secondary API error:', apiResult.error);
						return { directFlightsToCity: [], airports: [] };
					}

					flights = apiResult.data;
				}

				// Fetch city airports for aggregateSecondary
				const airportsResult = await payload.find({
					collection: 'airports',
					where: { cityCode: { equals: cityCode } },
					limit: 100,
					locale: locale as 'ru' | 'en',
				});

				// Pass raw flights (NormalizedFlight[]) to aggregateSecondary
				const secondaryData = aggregateSecondary(flights, airportsResult.docs);
				return secondaryData;
			},
		});

		const secondary = secondaryLayer.data;

		// ============================================
		// 4. FLIGHTS DATA (24h, if origin provided)
		// ============================================
		const flightsLayer = await getCachedOrBuild(cacheManager, {
			key: `city-flights:${cityCode}:${origin || 'none'}:${locale}:${currency}`,
		ttl: PAGE_CACHE_TTL.FLIGHTS,
			logLabel: 'city-page',
			onMiss: async () => {
				if (!origin || isSameRoute) {
					return { flights: [], airlines: [] };
				}

				const departureMonth = getCurrentMonthString();

				const flightsResult = await aviasalesProvider.getPricesForDates({
					origin,
					destination: cityCode,
					departure_at: departureMonth,
					one_way: true,
					direct: false,
					limit: 200,
					sorting: 'price',
					unique: false,
					market: locale,
					currency,
				});

				if (!flightsResult.success || !flightsResult.data) {
					console.warn('[city-page] Flights API error:', flightsResult.error);
					return { flights: [], airlines: [] };
				}

				const filteredFlights = filterFlightsBy7DayWindow(flightsResult.data);
				const airlineCodes = extractUniqueAirlineCodes(filteredFlights);

				return {
					flights: filteredFlights,
					airlines: airlineCodes,
				};
			},
		});

		const flightsData = flightsLayer.data.flights;
		const airlines = flightsLayer.data.airlines;

		// ============================================
		// 5. CALENDAR DATA (24h, if origin provided)
		// ============================================
		const calendarLayer = await getCachedOrBuild(cacheManager, {
			key: `city-calendar:${cityCode}:${origin || 'none'}:${locale}:${currency}:${calendarDirect}:${minTripDuration || 'none'}:${maxTripDuration || 'none'}`,
		ttl: PAGE_CACHE_TTL.CALENDAR,
			logLabel: 'city-page',
			onMiss: async () => {
				if (!origin || isSameRoute) {
					return null;
				}

				const departureAt = normalizeDepartureMonth(searchParams);

				const calendarParams = {
					origin,
					destination: cityCode,
					departure_at: departureAt,
					group_by: 'departure_at' as const,
					min_trip_duration: minTripDuration,
					max_trip_duration: maxTripDuration,
					currency,
					market: locale,
					direct: calendarDirect,
				};

				const calendarResult = await aviasalesProvider.getGroupedPrices(calendarParams);

				if (!calendarResult.success || !calendarResult.data) {
					console.warn('[city-page] Calendar API error:', calendarResult.error);
					return null;
				}

				const prices = calendarResult.data;
				const stats = calculateCalendarStats(prices);

				return {
					data: prices,
					stats,
				};
			},
		});

		const calendar = calendarLayer.data;

	// ============================================
	// BUILD REFS FOR CLIENT-SIDE ENRICHMENT
	// ============================================
	let refs = null;
	
	if (origin && (flightsData || secondary)) {
		console.log('[city-page] Building _refs for client-side enrichment');
		refs = await buildRefs(
			payload,
			flightsData,
			secondary?.directFlightsToCity || [],
			secondary?.airports || [],
			airlines || [],
			locale,
		);
	} else {
		// No origin - empty refs
		refs = { cities: {}, airports: {}, airlines: {} };
	}

	// ============================================
	// RESPONSE
	// ============================================
	const cacheStatus = buildCacheStatus([
		{ key: 'static', value: 'hit' },
		{ key: 'facts', value: factsResult.source === 'redis' ? 'hit' : 'miss' },
		{ key: 'secondary', value: secondaryLayer.hit ? 'hit' : 'miss' },
		{ key: 'flights', value: origin ? (flightsLayer.hit ? 'hit' : 'miss') : 'n/a' },
		{ key: 'calendar', value: origin ? (calendarLayer.hit ? 'hit' : 'miss') : 'n/a' },
	]);

	const meta = {
		locale,
		currency,
		cacheStatus,
	};

	const data = {
		pageData: staticData.pageData,
		pageGlobalData: staticData.pageGlobalData,
		facts,
		directFlightsToCity: secondary?.directFlightsToCity || [],
		airports: secondary?.airports || [],
		flights: flightsData,
		airlines,
		_refs: refs,
		calendar,
		userGeo: origin
			? { success: true, origin }
			: { success: false, message: 'No origin provided' },
	};

	return pageSuccessResponse(data, {
		meta,
		ttlSeconds: PAGE_CACHE_TTL.STATIC,
		vary: 'Accept-Language, X-User-Geo',
	});
	} catch (error) {
		console.error('[city-page] Internal error:', error);
		return pageErrorResponse({
			code: 'INTERNAL_ERROR',
			message: error instanceof Error ? error.message : 'Unknown error',
			statusCode: 500,
			meta: {},
			emptyDataStructure: {
				pageData: null,
				pageGlobalData: null,
				facts: null,
				directFlightsToCity: [],
				airports: [],
				flights: [],
				airlines: [],
				_refs: null,
				calendar: null,
				userGeo: null,
			},
		});
	}
}
