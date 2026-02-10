// cms/src/app/api/v1/cities/[code]/page/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { getPayload } from 'payload';
import config from '@payload-config';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { enrichFlights } from '@/integrations/travelpayouts/enrichment';
import { cacheManager } from '@/integrations/travelpayouts/core/cache-manager';
import { errorResponse, cachedResponse, HTTP_CACHE_TTL } from '../../../travelpayouts/utils';
import { getValidCurrencies, isValidCurrency } from '../../../currencies';
import {
	aggregateFacts,
	aggregateSecondary,
	aggregateByWeekday,
	extractAirlines,
} from '../../utils';
import type { CityFacts, SecondaryData } from '../../types';
import type { NormalizedFlight } from '@/integrations/travelpayouts/providers/aviasales/types';

export const dynamic = 'force-dynamic';

// Cache TTL Constants
const CACHE_TTL = {
	STATIC: 604800, // 7 days
	FACTS: 2592000, // 30 days
	SECONDARY: 1209600, // 14 days
	FLIGHTS: 86400, // 24 hours
	CALENDAR: 86400, // 24 hours
};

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

	// Parse and validate parameters
	const origin = searchParams.get('origin')?.toUpperCase();
	const locale = searchParams.get('locale')?.toLowerCase() || 'ru';
	const currency = searchParams.get('currency')?.toUpperCase() || 'RUB';

	// Calendar-specific parameters
	const minTrip = searchParams.get('min_trip_duration');
	const maxTrip = searchParams.get('max_trip_duration');
	const minTripDuration = minTrip ? parseInt(minTrip, 10) : undefined;
	const maxTripDuration = maxTrip ? parseInt(maxTrip, 10) : undefined;
	const calendarDirect = searchParams.get('direct') === 'true';

	console.log(
		`[city-page] Request for ${cityCode}, origin=${origin || 'none'}, locale=${locale}, currency=${currency}`,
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
		// 1. STATIC DATA (7d) - City + CitiesFlightsPage
		// ============================================
		const staticCacheKey = `city-page-static:${cityCode}:${locale}`;
		const staticCached = await cacheManager.get<{
			pageData: any;
			pageGlobalData: any;
		}>({
			key: staticCacheKey,
			ttl: CACHE_TTL.STATIC,
		});
		let staticData = staticCached?.data || null;

		if (!staticData) {
			console.log('[city-page] Fetching static data from CMS');

			// Fetch city
			const cityResult = await payload.find({
				collection: 'cities',
				where: { iataCode: { equals: cityCode } },
				limit: 1,
				locale: locale as 'ru' | 'en',
			});

			if (cityResult.docs.length === 0) {
				return errorResponse('INVALID_PARAMS', `City ${cityCode} not found`, 404);
			}

			const cityDoc = cityResult.docs[0];

			// Fetch CitiesFlightsPage global
			const pageGlobal = await payload.findGlobal({
				slug: 'cities-flights-page',
				locale: locale as 'ru' | 'en',
			});

			const pageData = {
				name: cityDoc.name,
				iataCode: cityDoc.iataCode,
				slug: cityDoc.slug,
				countryCode: cityDoc.countryCode,
				coordinates: cityDoc.coordinates,
			};

			const newStaticData = { pageData, pageGlobalData: pageGlobal };
			staticData = newStaticData;

			// Cache static data
			await cacheManager.set({ key: staticCacheKey, ttl: CACHE_TTL.STATIC }, newStaticData);
		}

		// ============================================
		// 2. FACTS DATA (30d) - MongoDB L2 fallback
		// ============================================
		const factsCacheKey = `city-facts:${cityCode}`;
		const factsCached = await cacheManager.get<CityFacts>({
			key: factsCacheKey,
			ttl: CACHE_TTL.FACTS,
		});
		let facts: CityFacts | null = factsCached?.data || null;

		let factsFlights: NormalizedFlight[] | null = null;

		if (!facts) {
			console.log('[city-page] Facts cache miss, checking MongoDB L2');

			// Check MongoDB L2 (City.statistics)
			const cityResult = await payload.find({
				collection: 'cities',
				where: { iataCode: { equals: cityCode } },
				limit: 1,
			});

			const cityDoc = cityResult.docs[0];
			const stats = cityDoc?.statistics;

			const isFactsFresh =
				stats?.factsLastUpdated &&
				new Date(stats.factsLastUpdated).getTime() > Date.now() - CACHE_TTL.FACTS * 1000;

			if (isFactsFresh && stats) {
				console.log('[city-page] Restoring facts from MongoDB L2');
				facts = {
					directFlightsToCity: stats.directFlightsToCity || 0,
					citiesToCity: stats.citiesToCity || 0,
					airportsCount: stats.airportsCount || 0,
					lastUpdated: stats.factsLastUpdated!,
				};

				// Restore to Redis
				await cacheManager.set({ key: factsCacheKey, ttl: CACHE_TTL.FACTS }, facts);
			} else {
				console.log('[city-page] Facts stale/missing, will fetch from API');
				// Will fetch with secondary data to optimize API calls
			}
		}

		// ============================================
		// 3. SECONDARY DATA (14d)
		// ============================================
		const secondaryCacheKey = `city-secondary:${cityCode}:${locale}:${currency}`;
		const secondaryCached = await cacheManager.get<SecondaryData>({
			key: secondaryCacheKey,
			ttl: CACHE_TTL.SECONDARY,
		});
		let secondary: SecondaryData | null = secondaryCached?.data || null;

		// ============================================
		// OPTIMIZATION: Fetch facts + secondary in ONE API call if both miss
		// ============================================
		if (!facts || !secondary) {
			console.log('[city-page] Fetching facts/secondary from API (market=ru for facts)');

			// Use market=ru, currency=RUB for universal facts
			// This will be enriched with requested locale/currency for secondary
			const apiResult = await aviasalesProvider.getPricesForDates({
				destination: cityCode,
				unique: true,
				direct: true,
				limit: 200,
				sorting: 'price',
				market: 'ru', // Universal for facts
				currency: 'RUB', // Universal for facts
			});

			if (!apiResult.success || !apiResult.data) {
				console.error('[city-page] API error:', apiResult.error);
				return errorResponse('API_ERROR', apiResult.error?.message || 'API error', 500);
			}

			console.log(`[city-page] API returned ${apiResult.data.length} flights for ${cityCode}`);

			// Save raw flights for later use
			factsFlights = apiResult.data;

			// Calculate facts if needed
			if (!facts) {
				facts = aggregateFacts(factsFlights);

				console.log(`[city-page] Aggregated facts: directFlights=${facts.directFlightsToCity}, cities=${facts.citiesToCity}, airports=${facts.airportsCount}`);

				// Update MongoDB L2
				const cityResult = await payload.find({
					collection: 'cities',
					where: { iataCode: { equals: cityCode } },
					limit: 1,
				});

				if (cityResult.docs.length > 0) {
					await payload.update({
						collection: 'cities',
						id: cityResult.docs[0].id,
						data: {
							statistics: {
								directFlightsToCity: facts.directFlightsToCity,
								citiesToCity: facts.citiesToCity,
								airportsCount: facts.airportsCount,
								factsLastUpdated: facts.lastUpdated,
							},
						},
					});
				}

				// Cache facts in Redis
				await cacheManager.set({ key: factsCacheKey, ttl: CACHE_TTL.FACTS }, facts);
			}

			// Calculate secondary if needed
			if (!secondary) {
				// Fetch city airports for aggregateSecondary
				const airportsResult = await payload.find({
					collection: 'airports',
					where: { cityCode: { equals: cityCode } },
					limit: 100,
					locale: locale as 'ru' | 'en',
				});

				// Enrich flights with requested locale BEFORE aggregating
				const enrichedFlights = await enrichFlights(payload, factsFlights, locale);
				secondary = aggregateSecondary(enrichedFlights, airportsResult.docs);

				console.log(`[city-page] Aggregated secondary: ${secondary.directFlightsToCity.length} cities, ${secondary.airports.length} airports`);

				// Cache secondary in Redis
				await cacheManager.set({ key: secondaryCacheKey, ttl: CACHE_TTL.SECONDARY }, secondary);
			}
		}

	// ============================================
	// 4. FLIGHTS DATA (24h, if origin provided)
	// ============================================
	let flightsData: any = null;
	let aggregatedFlightsByDayOfWeek: any = null;
	let airlines: any = null;

	if (origin) {
			const flightsCacheKey = `city-flights:${cityCode}:${origin}:${locale}:${currency}`;
			const flightsCached = await cacheManager.get<{
			flights: any;
			aggregated: any;
			airlines: any;
		}>({
			key: flightsCacheKey,
			ttl: CACHE_TTL.FLIGHTS,
		});
		let cachedFlights = flightsCached?.data || null;
			if (!cachedFlights) {
				console.log('[city-page] Fetching flights from API');

				const today = new Date();
				const sevenDaysLater = new Date(today);
				sevenDaysLater.setDate(today.getDate() + 7);

			// Request entire month to get flights for next 7 days
			const departureMonth = today.toISOString().substring(0, 7); // "2026-02"

			const flightsResult = await aviasalesProvider.getPricesForDates({
				origin,
				destination: cityCode,
				departure_at: departureMonth, // Request month, not specific date
				one_way: true, // One-way flights
				direct: false,
				limit: 200,
				sorting: 'price',
				unique: false,
				market: locale,
				currency: currency,
			});

			if (!flightsResult.success || !flightsResult.data) {
				console.warn('[city-page] Flights API error:', flightsResult.error);
				// Continue without flights data
			} else {
				console.log(`[city-page] Flights API returned ${flightsResult.data.length} flights from ${origin} to ${cityCode}`);

				// Filter flights for next 7 days only
				const todayStr = today.toISOString().split('T')[0];
				const sevenDaysLaterStr = sevenDaysLater.toISOString().split('T')[0];
				
				const filteredFlights = flightsResult.data.filter((flight) => {
					return flight.departDate >= todayStr && flight.departDate <= sevenDaysLaterStr;
				});

				console.log(`[city-page] Filtered to ${filteredFlights.length} flights within next 7 days (${todayStr} to ${sevenDaysLaterStr})`);

				// Extract airlines BEFORE enrichment (needs NormalizedFlight[])
				const extractedAirlines = await extractAirlines(payload, filteredFlights, locale);
				console.log(`[city-page] Extracted ${extractedAirlines.length} unique airlines`);

				// Enrich AFTER extracting airlines
				const enrichedFlights = await enrichFlights(payload, filteredFlights, locale);

				const aggregated = aggregateByWeekday(enrichedFlights, locale);

				console.log(`[city-page] Enriched ${enrichedFlights.length} flights for client-side filtering`);
				console.log(`[city-page] Aggregated by weekday: ${aggregated.length} unique routes`);

				const newCachedFlights = {
					flights: enrichedFlights,
				aggregated,
				airlines: extractedAirlines,
			};
			cachedFlights = newCachedFlights;

			// Cache
			await cacheManager.set({ key: flightsCacheKey, ttl: CACHE_TTL.FLIGHTS }, newCachedFlights);
		}
	}

	if (cachedFlights) {
		flightsData = cachedFlights.flights;
		aggregatedFlightsByDayOfWeek = cachedFlights.aggregated;
		airlines = cachedFlights.airlines;
	}
}
	let calendar: any = null;

	if (origin) {
		// Build cache key with all parameters (matching calendar endpoint logic)
		const calendarCacheKey = `city-calendar:${cityCode}:${origin}:${locale}:${currency}:${calendarDirect}:${minTripDuration || 'none'}:${maxTripDuration || 'none'}`;
		const calendarCached = await cacheManager.get<any>({
			key: calendarCacheKey,
			ttl: CACHE_TTL.CALENDAR,
		});
		let cachedCalendar = calendarCached?.data || null;

		if (!cachedCalendar) {
			console.log('[city-page] Fetching calendar from API');

			// Use query param or default to current month (matching calendar endpoint)
			// departure_at should be in YYYY-MM format for monthly data
			let departureAt = searchParams.get('departure_at') || searchParams.get('month');
			
			if (!departureAt) {
				// Default to current month in YYYY-MM format
				const today = new Date();
				departureAt = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
			} else if (departureAt.length > 7) {
				// If full date provided (YYYY-MM-DD), extract only year-month
				departureAt = departureAt.substring(0, 7);
			}

			// Build params matching calendar endpoint format
			const calendarParams = {
				origin,
				destination: cityCode,
				departure_at: departureAt,
				group_by: 'departure_at' as const,
				min_trip_duration: minTripDuration,
				max_trip_duration: maxTripDuration,
				currency: currency,
				market: locale,
				direct: calendarDirect,
			};

			console.log(`[city-page] Calendar request: ${origin} → ${cityCode}`);
			console.log(`[city-page] Calendar params:`, JSON.stringify(calendarParams, null, 2));
			
			const calendarResult = await aviasalesProvider.getGroupedPrices(calendarParams);

			if (!calendarResult.success || !calendarResult.data) {
				console.warn('[city-page] Calendar API error:', calendarResult.error);
				// Continue without calendar data
			} else {
				const prices = calendarResult.data;
				
				// Calculate stats (matching calendar endpoint logic)
				const stats = {
					minPrice: prices.length > 0 ? Math.min(...prices.map((p) => p.price)) : null,
					maxPrice: prices.length > 0 ? Math.max(...prices.map((p) => p.price)) : null,
					avgPrice: prices.length > 0 
						? Math.round(prices.reduce((sum, p) => sum + p.price, 0) / prices.length)
						: null,
					daysWithPrices: prices.length,
					groupBy: 'departure_at',
				};

				// Format calendar response (matching calendar endpoint structure)
				cachedCalendar = {
					data: prices,
					stats,
				};

				// Cache
				await cacheManager.set(
					{ key: calendarCacheKey, ttl: CACHE_TTL.CALENDAR },
					cachedCalendar,
				);
			}
		}

		calendar = cachedCalendar;
	}

	// ============================================
	// RESPONSE
	// ============================================
	const cacheStatus = [
		staticData ? 'static:hit' : 'static:miss',
		facts ? 'facts:hit' : 'facts:miss',
		secondary ? 'secondary:hit' : 'secondary:miss',
		origin && flightsData ? 'flights:hit' : origin ? 'flights:miss' : 'flights:n/a',
		origin && calendar ? 'calendar:hit' : origin ? 'calendar:miss' : 'calendar:n/a',
	].join(',');

	const response = {
		meta: {
			locale,
			currency,
			cacheStatus,
		},
		pageData: staticData.pageData,
		pageGlobalData: staticData.pageGlobalData,
		facts,
		directFlightsToCity: secondary?.directFlightsToCity || [],
		airports: secondary?.airports || [],
		flights: flightsData,
		aggregatedFlightsByDayOfWeek,
		airlines,
		calendar,
		userGeo: origin
			? { success: true, origin }
			: { success: false, message: 'No origin provided' },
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
		console.error('[city-page] Internal error:', error);
		return errorResponse('INTERNAL_ERROR', error instanceof Error ? error.message : 'Unknown error', 500);
	}
}
