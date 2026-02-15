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
import { normalizeDepartureMonth } from '../../../flight-date-utils';
import {
	buildAirlinePageData,
	findAirlineByCode,
	findPageGlobal,
} from '../../../page-static';
import { aggregatePopularRoutes, aggregateDestinations } from '../../utils';
import type { NormalizedFlight } from '@/integrations/travelpayouts/providers/aviasales/types';
import type { PopularRoute, CityWithPrice, CountryWithPrice, AirportWithPrice } from '../../types';

export const dynamic = 'force-dynamic';

interface AirlinePageContext {
	params: Promise<{
		code: string;
	}>;
}

interface AirlineMeta {
	locale: string;
	currency: string;
	origin: string;
	airline: {
		iataCode: string;
		name: string;
		slug: string;
	};
	cacheStatus: string;
}

interface AirlinePageResponseData {
	meta: AirlineMeta | null;
	airlinePageData: Record<string, unknown> | null;
	pageGlobalData: Record<string, unknown> | null;
	flights: unknown[];
	popularRoutes: PopularRoute[];
	cities: CityWithPrice[];
	countries: CountryWithPrice[];
	airports: AirportWithPrice[];
}

function createEmptyDataStructure(): AirlinePageResponseData {
	return {
		meta: null,
		airlinePageData: null,
		pageGlobalData: null,
		flights: [],
		popularRoutes: [],
		cities: [],
		countries: [],
		airports: [],
	};
}

/**
 * GET /api/v1/airlines/[code]/page
 *
 * Query params:
 * - origin: IATA код гео пользователя (default: MOW)
 * - locale: ru, en (default: ru)
 * - currency: RUB, AMD, AZN, KGS, KZT, BYN, UAH, UZS, TRY (default: RUB)
 * - departure_at/month: YYYY-MM or YYYY-MM-DD (optional, default: current month)
 */
export async function GET(request: NextRequest, context: AirlinePageContext) {
	const { code } = await context.params;
	const airlineCode = code.toUpperCase();
	const airlineCodeLower = code.toLowerCase();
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
		const safeOrigin = origin || 'MOW';
		const originLower = safeOrigin.toLowerCase();
		const currencyLower = currency.toLowerCase();
		const departureMonth = normalizeDepartureMonth(searchParams);

		console.log(
			`[airline-page] Request for ${airlineCode}, origin=${safeOrigin}, locale=${locale}, currency=${currency}`,
		);

		// ============================================
		// 1. STATIC DATA (7d) - Airline + AirlinesFlightsPage
		// ============================================
		const staticCacheKey = `airline-page-static:${airlineCodeLower}:${locale}`;

		const staticCached = await cacheManager.get<{
			airlinePageData: Record<string, unknown>;
			pageGlobalData: Record<string, unknown>;
			airline: { iataCode: string; name: string; slug: string };
		}>({
			key: staticCacheKey,
			ttl: PAGE_CACHE_TTL.STATIC,
			disableL2: true,
		});

		const staticHit = Boolean(staticCached?.data);
		let staticData = staticCached?.data || null;

		if (!staticData) {
			const airlineDoc = await findAirlineByCode(payload, airlineCode, locale);

			if (!airlineDoc) {
				return pageErrorResponse({
					code: 'AIRLINE_NOT_FOUND',
					message: `Airline ${airlineCode} not found`,
					statusCode: 404,
					meta: { locale, currency, origin: safeOrigin },
					emptyDataStructure: createEmptyDataStructure(),
				});
			}

			const pageGlobalData = await findPageGlobal(payload, 'airlines-flights-page', locale);
			const airlinePageData = buildAirlinePageData(airlineDoc) as Record<string, unknown>;
			const airlineMeta = {
				iataCode: airlineDoc.iataCode || airlineCode,
				name: airlineDoc.name || '',
				slug: airlineDoc.slug || airlineCodeLower,
			};

			staticData = {
				airlinePageData,
				pageGlobalData,
				airline: airlineMeta,
			};

			await cacheManager.set(
				{ key: staticCacheKey, ttl: PAGE_CACHE_TTL.STATIC, disableL2: true },
				staticData,
			);
		}

		// ============================================
		// 2. FLIGHTS DATA (48h) - API + filter by airline + enrichment
		// ============================================
		const flightsLayer = await getCachedOrBuild(cacheManager, {
			key: `airline-flights:${airlineCodeLower}:${originLower}:${locale}:${currencyLower}`,
			ttl: PAGE_CACHE_TTL.FLIGHTS,
			logLabel: 'airline-page',
			onMiss: async () => {
				const flightsResult = await aviasalesProvider.getPricesForDates({
					origin: safeOrigin,
					departure_at: departureMonth,
					unique: false,
					sorting: 'price',
					direct: false,
					currency,
					limit: 200,
					market: locale,
				});

				if (!flightsResult.success || !flightsResult.data) {
					console.warn('[airline-page] Flights API error:', flightsResult.error);
					return {
						rawFlights: [] as NormalizedFlight[],
						flights: [] as unknown[],
					};
				}

				const rawFlights = flightsResult.data
					.filter((flight) => flight.airline?.toUpperCase() === airlineCode)
					.sort((left, right) => left.price - right.price);

				if (rawFlights.length === 0) {
					return {
						rawFlights: [] as NormalizedFlight[],
						flights: [] as unknown[],
					};
				}

				const flights = await enrichFlights(payload, rawFlights, locale);

				return {
					rawFlights,
					flights,
				};
			},
		});

		const rawFlights = flightsLayer.data.rawFlights;
		const flights = flightsLayer.data.flights;

		let computedDestinations: {
			cities: CityWithPrice[];
			countries: CountryWithPrice[];
			airports: AirportWithPrice[];
		} | null = null;

		const getDestinations = async () => {
			if (!computedDestinations) {
				computedDestinations = await aggregateDestinations(payload, rawFlights, locale);
			}
			return computedDestinations;
		};

		// ============================================
		// 3. POPULAR ROUTES (48h) - derived from flights
		// ============================================
		const routesLayer = await getCachedOrBuild(cacheManager, {
			key: `airline-routes:${airlineCodeLower}:${originLower}:${locale}:${currencyLower}`,
			ttl: PAGE_CACHE_TTL.FLIGHT_DERIVATIVES,
			logLabel: 'airline-page',
			onMiss: async () => {
				if (rawFlights.length === 0) {
					return [] as PopularRoute[];
				}

				return aggregatePopularRoutes(payload, rawFlights, locale);
			},
		});

		// ============================================
		// 4. CITIES (48h) - derived from flights
		// ============================================
		const citiesLayer = await getCachedOrBuild(cacheManager, {
			key: `airline-cities:${airlineCodeLower}:${originLower}:${locale}:${currencyLower}`,
			ttl: PAGE_CACHE_TTL.FLIGHT_DERIVATIVES,
			logLabel: 'airline-page',
			onMiss: async () => {
				if (rawFlights.length === 0) {
					return [] as CityWithPrice[];
				}
				const destinations = await getDestinations();
				return destinations.cities;
			},
		});

		// ============================================
		// 5. COUNTRIES (48h) - derived from flights
		// ============================================
		const countriesLayer = await getCachedOrBuild(cacheManager, {
			key: `airline-countries:${airlineCodeLower}:${originLower}:${locale}:${currencyLower}`,
			ttl: PAGE_CACHE_TTL.FLIGHT_DERIVATIVES,
			logLabel: 'airline-page',
			onMiss: async () => {
				if (rawFlights.length === 0) {
					return [] as CountryWithPrice[];
				}
				const destinations = await getDestinations();
				return destinations.countries;
			},
		});

		// ============================================
		// 6. AIRPORTS (48h) - derived from flights
		// ============================================
		const airportsLayer = await getCachedOrBuild(cacheManager, {
			key: `airline-airports:${airlineCodeLower}:${originLower}:${locale}:${currencyLower}`,
			ttl: PAGE_CACHE_TTL.FLIGHT_DERIVATIVES,
			logLabel: 'airline-page',
			onMiss: async () => {
				if (rawFlights.length === 0) {
					return [] as AirportWithPrice[];
				}
				const destinations = await getDestinations();
				return destinations.airports;
			},
		});

		const cacheStatus = buildCacheStatus([
			{ key: 'static', value: staticHit ? 'hit' : 'miss' },
			{ key: 'flights', value: flightsLayer.hit ? 'hit' : 'miss' },
			{ key: 'routes', value: routesLayer.hit ? 'hit' : 'miss' },
			{ key: 'cities', value: citiesLayer.hit ? 'hit' : 'miss' },
			{ key: 'countries', value: countriesLayer.hit ? 'hit' : 'miss' },
			{ key: 'airports', value: airportsLayer.hit ? 'hit' : 'miss' },
		]);

		const meta: AirlineMeta = {
			locale,
			currency,
			origin: safeOrigin,
			airline: staticData.airline,
			cacheStatus,
		};

		const data: AirlinePageResponseData = {
			meta,
			airlinePageData: staticData.airlinePageData,
			pageGlobalData: staticData.pageGlobalData,
			flights,
			popularRoutes: routesLayer.data,
			cities: citiesLayer.data,
			countries: countriesLayer.data,
			airports: airportsLayer.data,
		};

		return pageSuccessResponse(data, {
			meta,
			ttlSeconds: PAGE_CACHE_TTL.FLIGHTS,
			vary: 'Accept-Language, X-User-Geo',
		});
	} catch (error) {
		console.error('[airline-page] Internal error:', error);

		return pageErrorResponse({
			code: 'INTERNAL_ERROR',
			message: error instanceof Error ? error.message : 'Unknown error',
			statusCode: 500,
			meta: {},
			emptyDataStructure: createEmptyDataStructure(),
		});
	}
}
