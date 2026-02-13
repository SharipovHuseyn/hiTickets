// cms/src/app/api/v1/airlines/[code]/page/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { getPayload } from 'payload';
import config from '@payload-config';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { cacheManager } from '@/integrations/travelpayouts/core/cache-manager';
import { errorResponse, HTTP_CACHE_TTL } from '../../../travelpayouts/utils';
import { getValidCurrencies, isValidCurrency } from '../../../currencies';
import {
	aggregateDestinations,
	aggregatePopularRoutes,
} from '../../utils';
import { enrichFlights } from '@/integrations/travelpayouts/enrichment';
import type { NormalizedFlight } from '@/integrations/travelpayouts/providers/aviasales/types';
import type { EnrichedFlight } from '@/integrations/travelpayouts/enrichment';
import type { CityWithPrice, CountryWithPrice, AirportWithPrice } from '../../types';

export const dynamic = 'force-dynamic';

// Cache TTL Constants (48 hours for flights-dependent layers)
const CACHE_TTL = {
	STATIC: 604800, // 7 days
	FLIGHTS: 172800, // 48 hours
	ROUTES: 172800, // 48 hours
	CITIES: 172800, // 48 hours
	COUNTRIES: 172800, // 48 hours
	AIRPORTS: 172800, // 48 hours
};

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
	const { searchParams } = new URL(request.url);

	// Parse and validate parameters
	const origin = searchParams.get('origin')?.toUpperCase() || 'MOW'; // Default origin
	const locale = searchParams.get('locale')?.toLowerCase() || 'ru';
	const currency = searchParams.get('currency')?.toUpperCase() || 'RUB';

	console.log(
		`[airline-page] Request for ${airlineCode}, origin=${origin}, locale=${locale}, currency=${currency}`,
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

		// ============================================
		// 1. STATIC DATA (7d) - Airline + AirlinesFlightsPage
		// ============================================
		const staticCacheKey = `airline-page-static:${airlineCode}:${locale}`;
		const staticCached = await cacheManager.get<{
			airlineData: any;
			pageGlobalData: any;
		}>({
			key: staticCacheKey,
			ttl: CACHE_TTL.STATIC,
		});
		let staticData = staticCached?.data || null;

		if (!staticData) {
			console.log('[airline-page] Fetching static data from CMS');

			// Fetch airline
			const airlineResult = await payload.find({
				collection: 'airlines',
				where: { iataCode: { equals: airlineCode } },
				limit: 1,
				locale: locale as 'ru' | 'en',
			});

			if (airlineResult.docs.length === 0) {
				return errorResponse('INVALID_PARAMS', `Airline ${airlineCode} not found`, 404);
			}

			const airlineDoc = airlineResult.docs[0];

			// Fetch AirlinesFlightsPage global
			const pageGlobal = await payload.findGlobal({
				slug: 'airlines-flights-page',
				locale: locale as 'ru' | 'en',
			});

			const airlineData = {
				name: airlineDoc.name,
				iataCode: airlineDoc.iataCode,
				slug: airlineDoc.slug,
				isLowcost: airlineDoc.isLowcost,
				icaoCode: airlineDoc.icaoCode,
				facts: airlineDoc.facts,
				airlineLuggageRules: airlineDoc.airlineLuggageRules,
				airlineDetails: airlineDoc.airlineDetails,
			};

			const newStaticData = { airlineData, pageGlobalData: pageGlobal };
			staticData = newStaticData;

			// Cache static data
			await cacheManager.set({ key: staticCacheKey, ttl: CACHE_TTL.STATIC }, newStaticData);
		}

		// ============================================
		// 2. FLIGHTS DATA (48h) - Filtered by airline + Enriched
		// ============================================
		const flightsCacheKey = `airline-flights:${airlineCode}:${origin}:${locale}:${currency}`;
		const flightsCached = await cacheManager.get<EnrichedFlight[]>({
			key: flightsCacheKey,
			ttl: CACHE_TTL.FLIGHTS,
		});
		let enrichedFlights: EnrichedFlight[] | null = flightsCached?.data || null;
		let rawFlights: NormalizedFlight[] = []; // For aggregation

		if (!enrichedFlights) {
			console.log('[airline-page] Fetching flights from API');

			// Get current month for departure_at
			const today = new Date();
			const departureMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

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
				enrichedFlights = [];
				rawFlights = [];
			} else {
				console.log(`[airline-page] API returned ${flightsResult.data.length} flights from ${origin}`);

				// Filter by airline
				const filteredFlights = flightsResult.data.filter(
					(flight) => flight.airline === airlineCode,
				);

				console.log(`[airline-page] Filtered to ${filteredFlights.length} flights for airline ${airlineCode}`);

				// Keep raw flights for aggregation
				rawFlights = filteredFlights;

				// Enrich flights with city/airport/airline names from CMS
				enrichedFlights = await enrichFlights(payload, filteredFlights, locale);

				console.log(`[airline-page] Enriched ${enrichedFlights.length} flights`);

				// Cache enriched flights
				await cacheManager.set({ key: flightsCacheKey, ttl: CACHE_TTL.FLIGHTS }, enrichedFlights);
			}
		} else {
			// If enriched flights are cached, we need raw flights for aggregation
			// Extract raw data from enriched flights
			rawFlights = enrichedFlights.map(flight => ({
				...flight,
				origin: flight.origin.iataCode,
				destination: flight.destination.iataCode,
				originAirport: flight.originAirport?.iataCode,
				destinationAirport: flight.destinationAirport?.iataCode,
				airline: flight.airline?.iataCode,
			}));
		}

		const hasFlights = enrichedFlights && enrichedFlights.length > 0;

		// 3. POPULAR ROUTES (48h) - Depends on Flights
		// ============================================
		let popularRoutes: any[] = [];

		if (hasFlights) {
			const routesCacheKey = `airline-routes:${airlineCode}:${origin}:${locale}:${currency}`;
			const routesCached = await cacheManager.get<any[]>({
				key: routesCacheKey,
				ttl: CACHE_TTL.ROUTES,
			});
			const cachedRoutes = routesCached?.data || null;

			if (!cachedRoutes) {
				console.log('[airline-page] Aggregating popular routes');
				// Use rawFlights for aggregation (expects NormalizedFlight format)
				popularRoutes = await aggregatePopularRoutes(payload, rawFlights, locale);

				console.log(`[airline-page] Aggregated ${popularRoutes.length} popular routes`);

				// Cache
				await cacheManager.set({ key: routesCacheKey, ttl: CACHE_TTL.ROUTES }, popularRoutes);
			} else {
				popularRoutes = cachedRoutes;
			}
		}

		// ============================================
		// 4. DESTINATIONS (48h) - Cities/Countries/Airports
		// ============================================
		let cities: CityWithPrice[] = [];
		let countries: CountryWithPrice[] = [];
		let airports: AirportWithPrice[] = [];

		if (hasFlights) {
			const citiesCacheKey = `airline-cities:${airlineCode}:${origin}:${locale}:${currency}`;
			const countriesCacheKey = `airline-countries:${airlineCode}:${origin}:${locale}:${currency}`;
			const airportsCacheKey = `airline-airports:${airlineCode}:${origin}:${locale}:${currency}`;

			const citiesCached = await cacheManager.get<CityWithPrice[]>({
				key: citiesCacheKey,
				ttl: CACHE_TTL.CITIES,
			});
			const countriesCached = await cacheManager.get<CountryWithPrice[]>({
				key: countriesCacheKey,
				ttl: CACHE_TTL.COUNTRIES,
			});
			const airportsCached = await cacheManager.get<AirportWithPrice[]>({
				key: airportsCacheKey,
				ttl: CACHE_TTL.AIRPORTS,
			});

			let cachedCities = citiesCached?.data || null;
			let cachedCountries = countriesCached?.data || null;
			let cachedAirports = airportsCached?.data || null;

			// If any missing, aggregate all at once
			if (!cachedCities || !cachedCountries || !cachedAirports) {
				console.log('[airline-page] Aggregating destinations');
				// Use rawFlights for aggregation (expects NormalizedFlight format)
				const destinations = await aggregateDestinations(payload, rawFlights, locale);

				cities = cachedCities || destinations.cities;
				countries = cachedCountries || destinations.countries;
				airports = cachedAirports || destinations.airports;

				console.log(
					`[airline-page] Aggregated ${cities.length} cities, ${countries.length} countries, ${airports.length} airports`,
				);

				// Cache all (only if not already cached)
				if (!citiesCached?.data) {
					await cacheManager.set({ key: citiesCacheKey, ttl: CACHE_TTL.CITIES }, cities);
				}
				if (!countriesCached?.data) {
					await cacheManager.set({ key: countriesCacheKey, ttl: CACHE_TTL.COUNTRIES }, countries);
				}
				if (!airportsCached?.data) {
					await cacheManager.set({ key: airportsCacheKey, ttl: CACHE_TTL.AIRPORTS }, airports);
				}
			} else {
				// All data is cached
				cities = cachedCities;
				countries = cachedCountries;
				airports = cachedAirports;
			}
		}

		// ============================================
		// RESPONSE
		// ============================================
		const cacheStatus = [
			staticData ? 'static:hit' : 'static:miss',
			enrichedFlights ? 'flights:hit' : 'flights:miss',
			popularRoutes.length > 0 ? 'routes:hit' : 'routes:miss',
			cities.length > 0 ? 'cities:hit' : 'cities:miss',
			countries.length > 0 ? 'countries:hit' : 'countries:miss',
			airports.length > 0 ? 'airports:hit' : 'airports:miss',
		].join(',');

		const response = {
			meta: {
				locale,
				currency,
				origin,
				airline: {
					iataCode: staticData.airlineData.iataCode,
					name: staticData.airlineData.name,
					slug: staticData.airlineData.slug,
				},
				cacheStatus,
			},
			airlinePageData: staticData.airlineData,
			pageGlobalData: staticData.pageGlobalData,
			flights: enrichedFlights || [],
			popularRoutes,
			cities,
			countries,
			airports,
		};

		return NextResponse.json(
			{
				success: true,
				data: response,
			},
			{
				headers: {
					'Cache-Control': `public, s-maxage=${HTTP_CACHE_TTL.CITY_PAGE}, stale-while-revalidate=${HTTP_CACHE_TTL.CITY_PAGE * 2}`,
					'X-Cache-Status': cacheStatus,
				},
			},
		);
	} catch (error) {
		console.error('[airline-page] Internal error:', error);
		return errorResponse(
			'INTERNAL_ERROR',
			error instanceof Error ? error.message : 'Unknown error',
			500,
		);
	}
}
