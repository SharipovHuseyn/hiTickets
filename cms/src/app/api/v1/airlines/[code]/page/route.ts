// cms/src/app/api/v1/airlines/[code]/page/route.ts

import { NextRequest } from 'next/server';
import { getPayload } from 'payload';
import config from '@payload-config';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { cacheManager } from '@/integrations/travelpayouts/core/cache-manager';
import { pageErrorResponse } from '../../../page-error-response';
import { parseAndValidatePageRequest } from '../../../page-request';
import { pageSuccessResponse } from '../../../page-response';
import { buildCacheStatus } from '../../../cache-status';
import { getCachedOrBuild, PAGE_CACHE_TTL } from '../../../page-cache-utils';
import { getCurrentMonthString } from '../../../flight-date-utils';
import {
	buildAirlinePageData,
	findAirlineByCode,
	findPageGlobal,
	getOrBuildStaticData,
} from '../../../page-static';
import {
	aggregateDestinations,
	aggregatePopularRoutes,
} from '../../utils';
import { enrichFlights } from '@/integrations/travelpayouts/enrichment';
import type { NormalizedFlight } from '@/integrations/travelpayouts/providers/aviasales/types';
import type { EnrichedFlight } from '@/integrations/travelpayouts/enrichment';
import type { CityWithPrice, CountryWithPrice, AirportWithPrice } from '../../types';

export const dynamic = 'force-dynamic';


interface AirlinePageContext {
	params: Promise<{
		code: string;
	}>;
}

/**
 * GET /api/v1/airlines/[code]/page
 *
 * Query params:
 * - origin: IATA код города пользователя (optional, default: MOW)
 * - locale: ru, en, az (default: ru)
 * - currency: RUB, USD, EUR, AZN, KZT, UZS, GEL (default: RUB)
 */
export async function GET(request: NextRequest, context: AirlinePageContext) {
	const { code } = await context.params;
	const airlineCode = code.toUpperCase(); // IATA codes are uppercase
	const airlineCodeLower = code.toLowerCase(); // For cache keys (lowercase convention)
	const { searchParams } = new URL(request.url);

	try {
		const payload = await getPayload({ config });

		const parsedRequest = parseAndValidatePageRequest(searchParams, payload.config, {
			defaultOrigin: 'MOW',
		});
		if (parsedRequest.error) {
			return parsedRequest.error;
		}

		const { origin, locale, currency } = parsedRequest.params!;

		// Normalize params for cache keys (lowercase convention)
		const originLower = (origin || 'MOW').toLowerCase();
		const currencyLower = currency.toLowerCase();

		console.log(
			`[airline-page] Request for ${airlineCode}, origin=${origin}, locale=${locale}, currency=${currency}`,
		);

		// ============================================
		// 1. STATIC DATA (7d) - Airline + AirlinesFlightsPage
		// ============================================
		const staticCacheKey = `airline-page-static:${airlineCodeLower}:${locale}`;
		const staticData = await getOrBuildStaticData<{
			airlineData: any;
			pageGlobalData: any;
		}>({
			cacheManager,
			cacheKey: staticCacheKey,
			ttl: PAGE_CACHE_TTL.STATIC,
			logLabel: 'airline-page',
			build: async () => {
				const airlineDoc = await findAirlineByCode(payload, airlineCode, locale);

				if (!airlineDoc) {
					return null;
				}

				const pageGlobal = await findPageGlobal(payload, 'airlines-flights-page', locale);
				const airlineData = buildAirlinePageData(airlineDoc);

				return { airlineData, pageGlobalData: pageGlobal };
			},
		});

		if (!staticData) {
			return pageErrorResponse({
				code: 'AIRLINE_NOT_FOUND',
				message: `Airline ${airlineCode} not found`,
				statusCode: 404,
				meta: { locale, currency, origin },
				emptyDataStructure: {
					airlinePageData: null,
					pageGlobalData: null,
					flights: [],
					popularRoutes: [],
					cities: [],
					countries: [],
					airports: [],
				},
			});
		}

		// ============================================
		// 2. FLIGHTS DATA (48h) - Filtered by airline + Enriched
		// ============================================
		const flightsLayer = await getCachedOrBuild(cacheManager, {
			key: `airline-flights:${airlineCodeLower}:${originLower}:${locale}:${currencyLower}`,
			ttl: PAGE_CACHE_TTL.FLIGHTS,
			logLabel: 'airline-page',
			onMiss: async () => {
				const departureMonth = getCurrentMonthString();

				// Fetch all flights from origin
				const flightsResult = await aviasalesProvider.getPricesForDates({
					origin,
					departure_at: departureMonth,
					one_way: true,
					direct: false,
					limit: 200,
					sorting: 'price',
					unique: false,
					market: locale,
					currency: currency,
				});

				if (!flightsResult.success || !flightsResult.data) {
					console.warn('[airline-page] Flights API error:', flightsResult.error);
					return [];
				}

				// Filter by airline
				const filteredFlights = flightsResult.data.filter(
					(flight) => flight.airline === airlineCode,
				);

				// Enrich flights with city/airport/airline names from CMS
				const enrichedFlights = await enrichFlights(payload, filteredFlights, locale);
				return enrichedFlights;
			},
		});

		const enrichedFlights = flightsLayer.data;
		
		// Convert enriched flights to raw format for aggregation
		const rawFlights: NormalizedFlight[] = enrichedFlights.map(flight => ({
			...flight,
			origin: flight.origin.iataCode,
			destination: flight.destination.iataCode,
			originAirport: flight.originAirport?.iataCode,
			destinationAirport: flight.destinationAirport?.iataCode,
			airline: flight.airline?.iataCode,
		}));

		const hasFlights = enrichedFlights && enrichedFlights.length > 0;

		// 3. POPULAR ROUTES (48h) - Depends on Flights
		// ============================================
		const popularRoutesLayer = await getCachedOrBuild(cacheManager, {
			key: `airline-routes:${airlineCodeLower}:${originLower}:${locale}:${currencyLower}`,
			ttl: PAGE_CACHE_TTL.POPULAR_ROUTES,
			logLabel: 'airline-page',
			onMiss: async () => {
				if (!hasFlights) {
					return [];
				}
				// Use rawFlights for aggregation (expects NormalizedFlight format)
				const routes = await aggregatePopularRoutes(payload, rawFlights, locale);
				return routes;
			},
		});
		const popularRoutes = popularRoutesLayer.data;

		// ============================================
		// 4. DESTINATIONS (48h) - Cities/Countries/Airports
		// ============================================
		const destinationsLayer = await getCachedOrBuild(cacheManager, {
			key: `airline-destinations:${airlineCodeLower}:${originLower}:${locale}:${currencyLower}`,
			ttl: PAGE_CACHE_TTL.FLIGHT_DERIVATIVES,
			logLabel: 'airline-page',
			onMiss: async () => {
				if (!hasFlights) {
					return { cities: [], countries: [], airports: [] };
				}
				// Use rawFlights for aggregation (expects NormalizedFlight format)
				const destinations = await aggregateDestinations(payload, rawFlights, locale);
				return destinations;
			},
		});

		const { cities, countries, airports } = destinationsLayer.data;

		// ============================================
		// RESPONSE
		// ============================================
		const cacheStatus = buildCacheStatus([
			{ key: 'static', value: 'hit' },
			{ key: 'flights', value: flightsLayer.hit ? 'hit' : 'miss' },
			{ key: 'routes', value: popularRoutesLayer.hit ? 'hit' : 'miss' },
			{ key: 'destinations', value: destinationsLayer.hit ? 'hit' : 'miss' },
		]);

		const meta = {
			locale,
			currency,
			origin,
			airline: {
				iataCode: staticData.airlineData.iataCode,
				name: staticData.airlineData.name,
				slug: staticData.airlineData.slug,
			},
			cacheStatus,
		};

		const data = {
			airlinePageData: staticData.airlineData,
			pageGlobalData: staticData.pageGlobalData,
			flights: enrichedFlights || [],
			popularRoutes,
			cities,
			countries,
			airports,
		};

		return pageSuccessResponse(data, {
			meta,
			ttlSeconds: PAGE_CACHE_TTL.STATIC,
			vary: 'Accept-Language, X-User-Geo',
		});
	} catch (error) {
		console.error('[airline-page] Internal error:', error);
		return pageErrorResponse({
			code: 'INTERNAL_ERROR',
			message: error instanceof Error ? error.message : 'Unknown error',
			statusCode: 500,
			meta: {},
			emptyDataStructure: {
				airlinePageData: null,
				pageGlobalData: null,
				flights: [],
				popularRoutes: [],
				cities: [],
				countries: [],
				airports: [],
			},
		});
	}
}
