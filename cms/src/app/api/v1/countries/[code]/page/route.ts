// cms/src/app/api/v1/countries/[code]/page/route.ts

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
import { getCurrentMonthString, filterFlightsBy7DayWindow } from '../../../flight-date-utils';
import { aggregateCalendars } from '../../../page-calendar-fetch';
import { enrichFlights } from '@/integrations/travelpayouts/enrichment';
import { extractUniqueAirlineCodes } from '../../../flight-aggregations';
import {
	findCountryByCode,
	findPageGlobal,
	getCountryAirportIataCodes,
} from '../../../page-static';
import {
	aggregateDirectFlights,
	aggregateAirports,
} from '../../utils';
import type { NormalizedFlight } from '@/integrations/travelpayouts/providers/aviasales/types';

export const dynamic = 'force-dynamic';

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
	const countryCodeLower = code.toLowerCase();
	const { searchParams } = new URL(request.url);

	try {
		const payload = await getPayload({ config });

		const parsedRequest = parseAndValidatePageRequest(searchParams, payload.config);
		if (parsedRequest.error) {
			return parsedRequest.error;
		}

		const { origin, locale, currency } = parsedRequest.params!;
		const originLower = origin ? origin.toLowerCase() : 'none';
		const currencyLower = currency.toLowerCase();

		console.log(
			`[country-page] Request for ${countryCode}, origin=${origin || 'none'}, locale=${locale}, currency=${currency}`,
		);

		// ============================================
		// 1. STATIC DATA (CMS direct)
		// ============================================
		const countryDoc = await findCountryByCode(payload, countryCode, locale, 2);

		if (!countryDoc) {
			return pageErrorResponse({
				code: 'COUNTRY_NOT_FOUND',
				message: `Country ${countryCode} not found`,
				statusCode: 404,
				meta: { locale, currency },
				emptyDataStructure: {
					pageData: null,
					pageGlobalData: null,
					directFlightsToCountry: [],
					airports: [],
					flights: [],
					airlines: [],
					calendar: null,
					userGeo: null,
				},
			});
		}

		const airportIataCodes = (await getCountryAirportIataCodes(payload, countryDoc, locale)) as string[];
		const pageGlobal = await findPageGlobal(payload, 'countries-flights-page', locale);

		const staticData = {
			pageData: countryDoc,
			pageGlobalData: pageGlobal,
		};

		const pageData = staticData.pageData;
		const pageGlobalData = staticData.pageGlobalData;

		const capitalDoc = pageData?.geography?.capital;
		const countryCapital =
			typeof capitalDoc === 'object' && capitalDoc !== null
				? (capitalDoc as { iataCode?: string }).iataCode || null
				: typeof capitalDoc === 'string'
					? capitalDoc
					: null;
		const countryAirports = airportIataCodes;
		const countryAirportsForFlights = countryAirports;
		const countryAirportsForSearch = countryAirports.slice(0, 5);

		// ============================================
		// 2. FLIGHTS DATA (48h) + dependent layers
		// ============================================
		const flightsLayer = await getCachedOrBuild(cacheManager, {
			key: `country-flights:${countryCodeLower}:${originLower}:${locale}:${currencyLower}`,
			ttl: PAGE_CACHE_TTL.FLIGHTS,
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

				// Extract airline codes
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
	// 3. DIRECT FLIGHTS TO COUNTRY (48h) - derived from Flights
	// ============================================
		const directFlightsLayer = await getCachedOrBuild(cacheManager, {
			key: `country-direct-flights:${countryCodeLower}:${originLower}:${locale}:${currencyLower}`,
			ttl: PAGE_CACHE_TTL.FLIGHT_DERIVATIVES,
			logLabel: 'country-page',
			onMiss: async () => {
				if (!origin || !flightsData || flightsData.length === 0) {
					return [];
				}
				const directFlights = await aggregateDirectFlights(payload, locale, flightsData);
				return directFlights;
			},
		});

		const directFlightsToCountry = directFlightsLayer.data;

		// ============================================
		// 4. AIRPORTS DATA (48h) - derived from Flights
		// ============================================
		const airportsLayer = await getCachedOrBuild(cacheManager, {
			key: `country-airports:${countryCodeLower}:${originLower}:${locale}:${currencyLower}`,
			ttl: PAGE_CACHE_TTL.FLIGHT_DERIVATIVES,
			logLabel: 'country-page',
			onMiss: async () => {
				if (!origin || !flightsData || flightsData.length === 0) {
					return [];
				}

				// Pass only airport codes for server-side enrichment
				const airportsData = await aggregateAirports(
					payload,
					locale,
					flightsData,
					countryAirports,
				);
				return airportsData;
			},
		});

		const airports = airportsLayer.data;

		// ============================================
		// 5. CALENDAR DATA (48h)
		// ============================================
		const calendarLayer = await getCachedOrBuild(cacheManager, {
			key: `country-calendar:${countryCodeLower}:${originLower}:${locale}:${currencyLower}`,
			ttl: PAGE_CACHE_TTL.CALENDAR,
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
			
			airlines = airlinesResult.docs.map(airline => ({
				iataCode: airline.iataCode || '',
				name: airline.name,
				slug: airline.slug,
			}));
		}

		// ============================================
		// RESPONSE
		// ============================================
		
		const cacheStatus = buildCacheStatus(
			[
				{ key: 'static', value: 'n/a' },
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

		const meta = {
			locale,
			currency,
			cacheStatus,
		};

		const data = {
			pageData,
			pageGlobalData,
			directFlightsToCountry: directFlightsToCountry || [],
			airports: airports || [],
			flights: flightsData || [],
			airlines: airlines || [],
		calendar: calendar || { data: [], stats: { minPrice: null, maxPrice: null, avgPrice: null, minDuration: null, avgDuration: null, maxDuration: null, daysWithPrices: 0 } },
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
		console.error('[country-page] Internal error:', error);
		return pageErrorResponse({
			code: 'INTERNAL_ERROR',
			message: error instanceof Error ? error.message : 'Unknown error',
			statusCode: 500,
			meta: {},
			emptyDataStructure: {
				pageData: null,
				pageGlobalData: null,
				directFlightsToCountry: [],
				airports: [],
				flights: [],
				airlines: [],
				calendar: null,
				userGeo: null,
			},
		});
	}
}
