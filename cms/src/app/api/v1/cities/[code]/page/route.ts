// cms/src/app/api/v1/cities/[code]/page/route.ts

import { NextRequest } from 'next/server';
import { getPayload } from 'payload';
import config from '@payload-config';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { cacheManager } from '@/integrations/travelpayouts/core/cache-manager';
import { enrichFlights } from '@/integrations/travelpayouts/enrichment';
import { parseAndValidatePageRequest } from '../../../page-request';
import { pageSuccessResponse } from '../../../page-response';
import { pageErrorResponse } from '../../../page-error-response';
import { buildCacheStatus } from '../../../cache-status';
import { getCachedOrBuild, PAGE_CACHE_TTL } from '../../../page-cache-utils';
import { getNext7DaysWindow, filterFlightsBy7DayWindow, normalizeDepartureMonth, getCurrentMonthString } from '../../../flight-date-utils';
import { extractUniqueAirlineCodes } from '../../../flight-aggregations';
import { calculateCalendarStats } from '../../../page-calendar-fetch';
import {
	findCityByCode,
	findPageGlobal,
} from '../../../page-static';
import {
	aggregateSecondary,
} from '../../utils';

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
	const cityCodeLower = code.toLowerCase(); // For cache keys (lowercase convention)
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

		// Normalize params for cache keys (lowercase convention)
		const originLower = origin ? origin.toLowerCase() : 'none';
		const currencyLower = currency.toLowerCase();

		console.log(
			`[city-page] Request for ${cityCode}, origin=${origin || 'none'}, locale=${locale}, currency=${currency}`,
		);

		// ============================================
		// 1. STATIC DATA (CMS direct)
		// ============================================
		const cityDoc = await findCityByCode(payload, cityCode, locale);

		if (!cityDoc) {
			return pageErrorResponse({
				code: 'CITY_NOT_FOUND',
				message: `City ${cityCode} not found`,
				statusCode: 404,
				meta: { locale, currency },
				emptyDataStructure: {
					pageData: null,
					pageGlobalData: null,
					directFlightsToCity: [],
					airports: [],
					flights: [],
					airlines: [],
					calendar: null,
					userGeo: null,
				},
			});
		}

		const pageGlobal = await findPageGlobal(payload, 'cities-flights-page', locale);
		const staticData = {
			pageData: cityDoc,
			pageGlobalData: pageGlobal,
		};

		// ============================================
		// 2. SECONDARY DATA (48h) - Enriched with CMS data
		// ============================================
		const secondaryLayer = await getCachedOrBuild(cacheManager, {
			key: `city-secondary:${cityCodeLower}:${locale}:${currencyLower}`,
		ttl: PAGE_CACHE_TTL.FLIGHT_DERIVATIVES,
			logLabel: 'city-page',
			onMiss: async () => {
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

				// Enrich secondary data with CMS (cities and airports)
				const secondaryData = await aggregateSecondary(payload, apiResult.data, cityCode, locale);
				return secondaryData;
			},
		});

		const secondary = secondaryLayer.data;

		// ============================================
		// 3. FLIGHTS DATA (48h, if origin provided) - Enriched
		// ============================================
		const flightsLayer = await getCachedOrBuild(cacheManager, {
			key: `city-flights:${cityCodeLower}:${originLower}:${locale}:${currencyLower}`,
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

				// Enrich flights with city/airport/airline names from CMS
				const enrichedFlights = await enrichFlights(payload, filteredFlights, locale);

				return {
					flights: enrichedFlights,
					airlines: airlineCodes,
				};
			},
		});

		const flightsData = flightsLayer.data.flights;
		const airlineCodes = flightsLayer.data.airlines;

		// ============================================
		// AIRLINE ENRICHMENT (server-side)
		// ============================================
		let airlines: Array<{ iataCode: string; name: string; slug: string }> = [];

		if (airlineCodes && airlineCodes.length > 0) {
			const airlinesResult = await payload.find({
				collection: 'airlines',
				where: { iataCode: { in: airlineCodes } },
				limit: airlineCodes.length,
				locale: locale as 'ru' | 'en',
			});

			airlines = airlinesResult.docs.map((airline) => ({
				iataCode: airline.iataCode || '',
				name: airline.name,
				slug: airline.slug,
			}));
		}

		// ============================================
		// 4. CALENDAR DATA (48h, if origin provided)
		// ============================================
		const calendarLayer = await getCachedOrBuild(cacheManager, {
			key: `city-calendar:${cityCodeLower}:${originLower}:${locale}:${currencyLower}:${calendarDirect}:${minTripDuration || 'none'}:${maxTripDuration || 'none'}`,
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
		// RESPONSE
		// ============================================
	const cacheStatus = buildCacheStatus([
		{ key: 'static', value: 'n/a' },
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
			directFlightsToCity: secondary?.directFlightsToCity || [],
			airports: secondary?.airports || [],
			flights: flightsData,
			airlines: airlines || [],
			calendar,
			userGeo: origin
				? { success: true, origin }
				: { success: false, message: 'No origin provided' },
		};

	return pageSuccessResponse(data, {
		meta,
		ttlSeconds: PAGE_CACHE_TTL.FLIGHTS,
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
