// cms/src/app/api/v1/countries/[code]/page/route.ts

import { NextRequest } from 'next/server';
import { getPayload } from 'payload';
import config from '@payload-config';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { cacheManager } from '@/integrations/travelpayouts/core/cache-manager';
import { errorResponse } from '../../../travelpayouts/utils';
import { parseAndValidatePageRequest } from '../../../page-request';
import { pageSuccessResponse } from '../../../page-response';
import { buildCacheStatus } from '../../../cache-status';
import { getCachedOrBuild } from '../../../page-cache-utils';
import { getCurrentMonthString, filterFlightsBy7DayWindow } from '../../../flight-date-utils';
import { getFactsWithL2 } from '../../../page-facts-l2';
import { aggregateCalendars } from '../../../page-calendar-fetch';
import {
	buildCountryPageData,
	findCountryByCode,
	findPageGlobal,
	getCountryAirportIataCodes,
	getOrBuildStaticData,
} from '../../../page-static';
import {
	aggregateFacts,
	aggregateDirectFlights,
	aggregateAirports,
	aggregateCalendar,
	buildRefs,
} from '../../utils';
import type { CountryFacts } from '../../types';
import type { NormalizedFlight } from '@/integrations/travelpayouts/providers/aviasales/types';

export const dynamic = 'force-dynamic';

// Cache TTL Constants (synced for dependent layers)
const CACHE_TTL = {
	STATIC: 604800, // 7 days
	FACTS: 2592000, // 30 days
	DIRECT_FLIGHTS: 86400, // 24 hours (synced with Flights)
	AIRPORTS: 86400, // 24 hours (synced with Flights)
	FLIGHTS: 86400, // 24 hours
	CALENDAR: 86400, // 24 hours (synced with Flights)
};

interface CountryPageContext {
	params: Promise<{
		code: string;
	}>;
}

/**
 * GET /api/v1/countries/[code]/page
 *
 * Query params:
 * - origin: IATA код города пользователя (optional)
 * - locale: ru, en, az (default: ru)
 * - currency: RUB, USD, EUR, AZN (default: RUB)
 */
export async function GET(request: NextRequest, context: CountryPageContext) {
	const { code } = await context.params;
	const countryCode = code.toUpperCase();
	const { searchParams } = new URL(request.url);

	try {
		const payload = await getPayload({ config });

		const parsedRequest = parseAndValidatePageRequest(searchParams, payload.config);
		if (parsedRequest.error) {
			return parsedRequest.error;
		}

		const { origin, locale, currency } = parsedRequest.params!;

		console.log(
			`[country-page] Request for ${countryCode}, origin=${origin || 'none'}, locale=${locale}, currency=${currency}`,
		);

		// ============================================
		// 1. STATIC DATA (7d) - Country + CountriesFlightsPage
		// ============================================
		const staticCacheKey = `country-page-static:${countryCode}:${locale}`;
		const staticData = await getOrBuildStaticData<{
			pageData: any;
			pageGlobalData: any;
		}>({
			cacheManager,
			cacheKey: staticCacheKey,
			ttl: CACHE_TTL.STATIC,
			logLabel: 'country-page',
			build: async () => {
				const countryDoc = await findCountryByCode(payload, countryCode, locale, 2);

				if (!countryDoc) {
					return null;
				}
				const airportIataCodes = await getCountryAirportIataCodes(payload, countryDoc, locale);

				const pageGlobal = await findPageGlobal(payload, 'countries-flights-page', locale);

				const pageData = buildCountryPageData(countryDoc, airportIataCodes);

				return { pageData, pageGlobalData: pageGlobal };
			},
		});

		if (!staticData) {
			return errorResponse('INVALID_PARAMS', `Country ${countryCode} not found`, 404);
		}

		const pageData = staticData.pageData;
		const pageGlobalData = staticData.pageGlobalData;

		const countryCapital = pageData.capital || null;
		const countryAirports = Array.isArray(pageData.airports) ? pageData.airports : [];
		const countryAirportsForFlights = countryAirports;
		const countryAirportsForSearch = countryAirports.slice(0, 5);
		const countryAirportsCount =
			typeof pageData.airportsCount === 'number'
				? pageData.airportsCount
				: countryAirports.length;
		const normalizeAirportPrices = (items: any[] | null | undefined) =>
			Array.isArray(items)
				? items.map((item) => ({
						...item,
						minPrice: typeof item?.minPrice === 'number' ? item.minPrice : 0,
				  }))
				: [];

		// ============================================
		// 2. FACTS DATA (30d) - MongoDB L2 fallback
		// ============================================
		const factsResult = await getFactsWithL2<CountryFacts>({
			cacheManager,
			payload,
			cacheKey: `country-facts:${countryCode}`,
			ttl: CACHE_TTL.FACTS,
			collection: 'countries',
			where: {
				or: [
					{ slug: { equals: countryCode.toLowerCase() } },
					{ isoCode: { equals: countryCode } },
				],
			},
			getStatistics: (doc) => ({
				directFlightsCount: doc.statistics?.directFlights || 0,
				airlinesCount: doc.statistics?.airlinesCount || 0,
				airportsCount: countryAirportsCount,
				lastUpdated: doc.statistics?.factsLastUpdated || new Date().toISOString(),
			}),
			isStatisticsFresh: (doc) => {
				const lastUpdated = doc.statistics?.factsLastUpdated;
				return Boolean(
					lastUpdated &&
						new Date(lastUpdated).getTime() > Date.now() - CACHE_TTL.FACTS * 1000,
				);
			},
			fetchFromAPI: async () => {
				if (!countryCapital) {
					console.warn('[country-page] No capital defined, skipping facts');
					return { success: false, error: { message: 'No capital' } };
				}

				const apiResult = await aviasalesProvider.getPricesForDates({
					destination: countryCapital,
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
			calculateFacts: (flights) => {
				const facts = aggregateFacts(flights);
				facts.airportsCount = countryAirportsCount;
				return facts;
			},
			updateStatistics: async (doc, facts) => {
				await payload.update({
					collection: 'countries',
					id: doc.id,
					data: {
						statistics: {
							directFlights: facts.directFlightsCount,
							airlinesCount: facts.airlinesCount,
							airportsCount: facts.airportsCount,
							factsLastUpdated: facts.lastUpdated,
						},
					},
				});
			},
			logLabel: 'country-page',
		});

		const facts = factsResult.data;

		// ============================================
		// 3. FLIGHTS DATA (24h) + dependent layers
		// ============================================
		const flightsLayer = await getCachedOrBuild(cacheManager, {
			key: `country-flights:${countryCode}:${origin || 'none'}:${locale}:${currency}`,
			ttl: CACHE_TTL.FLIGHTS,
			logLabel: 'country-page',
			onMiss: async () => {
				if (!origin) {
					return { flights: [], airlines: [] };
				}

				// Determine destinations (up to 5 airports or capital)
				const destinations = countryAirportsForFlights.length > 0
					? countryAirportsForFlights
					: countryCapital ? [countryCapital] : [];

				if (destinations.length === 0) {
					console.warn('[country-page] No destinations for flights');
					return { flights: [], airlines: [] };
				}

				const departureMonth = getCurrentMonthString();

				// ✅ PARALLEL REQUESTS for all destinations
				const flightsPromises = destinations.map((dest: string) =>
					aviasalesProvider.getPricesForDates({
						origin,
						destination: dest,
						departure_at: departureMonth,
						one_way: true,
						direct: false,
						limit: 200,
						sorting: 'price',
						unique: false,
						market: locale,
						currency: currency,
					})
				);

				const flightsResults = await Promise.all(flightsPromises);

				// Aggregate all flights
				const allFlights: NormalizedFlight[] = [];
				for (const result of flightsResults) {
					if (result.success && result.data) {
						allFlights.push(...result.data);
					}
				}

				// Filter to next 7 days
				const filteredFlights = filterFlightsBy7DayWindow(allFlights);

				// Save RAW flights (no enrichment)
				return {
					flights: filteredFlights,
					airlines: [], // Will be populated via _refs
				};
			},
		});

		const flightsData = flightsLayer.data.flights;
		const airlines = flightsLayer.data.airlines;

		// Build _refs for Hybrid Enrichment (extract codes from flights)
		// This provides both references for response AND citiesCountryMap for aggregations
		let _refs: any = null;
		let citiesCountryMap: Map<string, string> = new Map();

		if (origin && flightsData && flightsData.length > 0) {
			const refsResult = await buildRefs(
				payload,
				locale,
				flightsData,
				countryCode
			);
			_refs = refsResult.refs;
			citiesCountryMap = refsResult.citiesCountryMap;
		}

		// ============================================
		// 4. DIRECT FLIGHTS TO COUNTRY (24h) - derived from Flights
		// ============================================
		const directFlightsLayer = await getCachedOrBuild(cacheManager, {
			key: `country-direct-flights:${countryCode}:${origin || 'none'}:${locale}:${currency}`,
			ttl: CACHE_TTL.DIRECT_FLIGHTS,
			logLabel: 'country-page',
			onMiss: async () => {
				if (!origin || !flightsData || flightsData.length === 0) {
					return [];
				}
				const directFlights = aggregateDirectFlights(flightsData, citiesCountryMap);
				return directFlights;
			},
		});

		const directFlightsToCountry = directFlightsLayer.data;

		// ============================================
		// 5. AIRPORTS DATA (24h) - derived from Flights
		// ============================================
		const airportsLayer = await getCachedOrBuild(cacheManager, {
			key: `country-airports:${countryCode}:${origin || 'none'}:${locale}:${currency}`,
			ttl: CACHE_TTL.AIRPORTS,
			logLabel: 'country-page',
			onMiss: async () => {
				if (!origin || !flightsData || flightsData.length === 0) {
					return [];
				}

				// Prepare airport references (IATA codes only for aggregation)
				const airportRefs = countryAirports.map((iataCode: string) => ({
					iataCode,
					name: '', // Not needed anymore - will be in _refs
				}));

				const airportsData = aggregateAirports(flightsData, airportRefs);
				return normalizeAirportPrices(airportsData);
			},
		});

		let airports = airportsLayer.data;

		// ============================================
		// 6. CALENDAR DATA (24h)
		// ============================================
		const calendarLayer = await getCachedOrBuild(cacheManager, {
			key: `country-calendar:${countryCode}:${origin || 'none'}:${locale}:${currency}`,
			ttl: CACHE_TTL.CALENDAR,
			logLabel: 'country-page',
			onMiss: async () => {
				if (!origin) {
					return null;
				}

				// Determine destinations (up to 5 airports or capital)
				const destinations = countryAirportsForSearch.length > 0
					? countryAirportsForSearch
					: countryCapital ? [countryCapital] : [];

				if (destinations.length === 0) {
					console.warn('[country-page] No destinations for calendar');
					return null;
				}

				const departureAt = getCurrentMonthString();

				// ✅ PARALLEL REQUESTS for all destinations
				const calendarPromises = destinations.map((dest: string) =>
					aviasalesProvider.getGroupedPrices({
						origin,
						destination: dest,
						departure_at: departureAt,
						group_by: 'departure_at' as const,
						currency: currency,
						market: locale,
						direct: false,
					})
				);

				const calendarResults = await Promise.all(calendarPromises);

				// Aggregate calendars using shared utility
				const calendarData = aggregateCalendars(calendarResults);
				return calendarData;
			},
		});

		const calendar = calendarLayer.data;

		// ============================================
		// RESPONSE
		// ============================================
		
		// Build _refs if not already built (no flights case)
		if (!_refs) {
			const refsResult = await buildRefs(
				payload,
				locale,
				[],
				countryCode
			);
			_refs = refsResult.refs;
		}
		
		const cacheStatus = buildCacheStatus(
			[
				{ key: 'static', value: 'hit' },
				{ key: 'facts', value: factsResult.source === 'redis' ? 'hit' : 'miss' },
				{
					key: 'directFlights',
					value: origin ? (directFlightsLayer.hit ? 'hit' : 'miss') : 'n/a',
				},
				{ key: 'airports', value: origin ? (airportsLayer.hit ? 'hit' : 'miss') : 'n/a' },
				{ key: 'flights', value: origin ? (flightsLayer.hit ? 'hit' : 'miss') : 'n/a' },
				{ key: 'calendar', value: origin ? (calendarLayer.hit ? 'hit' : 'miss') : 'n/a' },
			],
			{ separator: '|', uppercase: true },
		);

		const response = {
			meta: {
				locale,
				currency,
				cacheStatus,
			},
			pageData,
			pageGlobalData,
			facts: facts || {
				directFlightsCount: 0,
				airlinesCount: 0,
				airportsCount: 0,
			},
			directFlightsToCountry: directFlightsToCountry || [],
			airports: airports || [],
			flights: flightsData || [],
			airlines: airlines || [],
			calendar: calendar || { data: [], stats: { minPrice: null, maxPrice: null, avgPrice: null, minDuration: null, avgDuration: null, maxDuration: null, daysWithPrices: 0 } },
			userGeo: origin
				? { success: true, origin }
				: { success: false, message: 'не удалось определить ваше местопожение для сбора рейсов' },
			_refs,
		};

		return pageSuccessResponse(response, {
			ttlSeconds: CACHE_TTL.FLIGHTS,
			cacheStatus,
			vary: 'Accept-Language, X-User-Geo',
		});
	} catch (error) {
		console.error('[country-page] Internal error:', error);
		return errorResponse('INTERNAL_ERROR', error instanceof Error ? error.message : 'Unknown error', 500);
	}
}
