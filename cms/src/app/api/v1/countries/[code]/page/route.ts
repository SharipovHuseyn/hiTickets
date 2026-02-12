// cms/src/app/api/v1/countries/[code]/page/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { getPayload } from 'payload';
import config from '@payload-config';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { enrichFlights } from '@/integrations/travelpayouts/enrichment';
import { cacheManager } from '@/integrations/travelpayouts/core/cache-manager';
import { errorResponse, HTTP_CACHE_TTL } from '../../../travelpayouts/utils';
import { getValidCurrencies, isValidCurrency } from '../../../currencies';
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

	// Parse and validate parameters
	const origin = searchParams.get('origin')?.toUpperCase();
	const locale = searchParams.get('locale')?.toLowerCase() || 'ru';
	const currency = searchParams.get('currency')?.toUpperCase() || 'RUB';

	console.log(
		`[country-page] Request for ${countryCode}, origin=${origin || 'none'}, locale=${locale}, currency=${currency}`,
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
		
		// Get valid currencies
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
		// 1. STATIC DATA (7d) - Country + CountriesFlightsPage
		// ============================================
		const staticCacheKey = `country-page-static:${countryCode}:${locale}`;
		const staticCached = await cacheManager.get<{
			pageData: any;
			pageGlobalData: any;
		}>({
			key: staticCacheKey,
			ttl: CACHE_TTL.STATIC,
		});
		let staticData = staticCached?.data || null;

		if (!staticData) {
			console.log('[country-page] Fetching static data from CMS');

			// Fetch country by slug OR ISO code (supports both /countries/{slug} and /countries/{iso})
			const countryResult = await payload.find({
				collection: 'countries',
				where: {
					or: [
						{ slug: { equals: countryCode.toLowerCase() } },
						{ isoCode: { equals: countryCode } },
					],
				},
				limit: 1,
				locale: locale as 'ru' | 'en',
				depth: 2, // Get capital and airports relationships
			});

			if (countryResult.docs.length === 0) {
				return errorResponse('INVALID_PARAMS', `Country ${countryCode} not found`, 404);
			}

			const countryDoc = countryResult.docs[0];
			
			// Extract capital IATA code from relationship
			const capitalCity = countryDoc.geography?.capital;
			const capitalIataCode = typeof capitalCity === 'object' && capitalCity !== null 
				? (capitalCity as any).iataCode 
				: null;
			
			// Extract airport IATA codes from CMS relationship: airports.country -> countries.id
			const airportsByCountry = await payload.find({
				collection: 'airports',
				where: {
					country: { equals: countryDoc.id },
				},
				limit: 1000,
				depth: 0,
				locale: locale as 'ru' | 'en',
			});

			let airportIataCodes = Array.from(
				new Set(
					airportsByCountry.docs
						.map((airport: any) => airport.iataCode)
						.filter((code: string | null | undefined): code is string => Boolean(code))
				)
			);

			// Fallback to countries.airports for backward compatibility
			if (airportIataCodes.length === 0) {
				const airportsArray = Array.isArray(countryDoc.airports) ? countryDoc.airports : [];
				const airportIataFromObjects = airportsArray
					.map((airport) =>
						typeof airport === 'object' && airport !== null ? (airport as any).iataCode : null
					)
					.filter((code): code is string => Boolean(code));
				const airportIds = airportsArray
					.filter((airport) => typeof airport === 'string')
					.map((airport) => airport as string);

				let airportsById: Array<{ iataCode?: string }> = [];
				if (airportIds.length > 0) {
					const airportsResult = await payload.find({
						collection: 'airports',
						where: {
							id: { in: airportIds as string[] },
						},
						limit: airportIds.length,
						depth: 0,
					});
					airportsById = airportsResult.docs as Array<{ iataCode?: string }>;
				}

				airportIataCodes = Array.from(
					new Set(
						[...airportIataFromObjects, ...airportsById.map((airport) => airport.iataCode)]
							.filter((code): code is string => Boolean(code))
					)
				);
			}

			// Fetch CountriesFlightsPage global
			const pageGlobal = await payload.findGlobal({
				slug: 'countries-flights-page',
				locale: locale as 'ru' | 'en',
			});

			const pageData = {
				name: countryDoc.name,
				isoCode: countryDoc.isoCode,
				slug: countryDoc.slug,
				capital: capitalIataCode,
				airports: airportIataCodes,
				airportsCount: airportIataCodes.length,
			};

			const newStaticData = { pageData, pageGlobalData: pageGlobal };
			staticData = newStaticData;

			// Cache static data
			await cacheManager.set({ key: staticCacheKey, ttl: CACHE_TTL.STATIC }, newStaticData);
		}

		const pageData = staticData?.pageData || {
			name: '',
			isoCode: countryCode,
			slug: countryCode.toLowerCase(),
			capital: null,
			airports: [],
			airportsCount: 0,
		};
		const pageGlobalData = staticData?.pageGlobalData || null;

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
		const factsCacheKey = `country-facts:${countryCode}`;
		const factsCached = await cacheManager.get<CountryFacts>({
			key: factsCacheKey,
			ttl: CACHE_TTL.FACTS,
		});
		let facts: CountryFacts | null = factsCached?.data || null;

		if (!facts) {
			console.log('[country-page] Facts cache miss, checking MongoDB L2');

			// Check MongoDB L2 (Country.statistics)
			const countryResult = await payload.find({
				collection: 'countries',
				where: {
					or: [
						{ slug: { equals: countryCode.toLowerCase() } },
						{ isoCode: { equals: countryCode } },
					],
				},
				limit: 1,
			});

			const countryDoc = countryResult.docs[0];
			const stats = countryDoc?.statistics;

			const isFactsFresh =
				stats?.factsLastUpdated &&
				new Date(stats.factsLastUpdated).getTime() > Date.now() - CACHE_TTL.FACTS * 1000;

			if (isFactsFresh && stats) {
				console.log('[country-page] Restoring facts from MongoDB L2');
				facts = {
					directFlightsCount: stats.directFlights || 0,
					airlinesCount: stats.airlinesCount || 0,
					airportsCount: countryAirportsCount,
					lastUpdated: stats.factsLastUpdated!,
				};

				// Restore to Redis
				await cacheManager.set({ key: factsCacheKey, ttl: CACHE_TTL.FACTS }, facts);
			} else {
				console.log('[country-page] Facts stale/missing, fetching from API');

				if (!countryCapital) {
					console.warn('[country-page] No capital defined, skipping facts');
				} else {
					// Fetch facts using capital city
					const factsResult = await aviasalesProvider.getPricesForDates({
						destination: countryCapital,
						unique: true,
						direct: true,
						limit: 200,
						sorting: 'price',
						market: 'ru', // Universal for facts
						currency: 'RUB',
					});

					if (factsResult.success && factsResult.data) {
						facts = aggregateFacts(factsResult.data);
						facts.airportsCount = countryAirportsCount;

						console.log(`[country-page] Aggregated facts: directFlights=${facts.directFlightsCount}, airlines=${facts.airlinesCount}, airports=${facts.airportsCount}`);

						// Update MongoDB L2
						await payload.update({
							collection: 'countries',
							id: countryDoc.id,
							data: {
								statistics: {
									directFlights: facts.directFlightsCount,
									airlinesCount: facts.airlinesCount,
									airportsCount: facts.airportsCount,
									factsLastUpdated: facts.lastUpdated,
								},
							},
						});

						// Cache facts in Redis
						await cacheManager.set({ key: factsCacheKey, ttl: CACHE_TTL.FACTS }, facts);
					}
				}
			}
		}

		// ============================================
		// 3. FLIGHTS DATA (24h) + dependent layers
		// ============================================
		let flightsData: any = null;
		let airlines: any = null;
		let directFlightsToCountry: any = null;
		let airports: any = null;

		if (origin) {
			const flightsCacheKey = `country-flights:${countryCode}:${origin}:${locale}:${currency}`;
			const flightsCached = await cacheManager.get<{
				flights: any;
				airlines: any;
			}>({
				key: flightsCacheKey,
				ttl: CACHE_TTL.FLIGHTS,
			});
			let cachedFlights = flightsCached?.data || null;

			if (!cachedFlights) {
				console.log('[country-page] Fetching flights from API with parallel requests');

				// Determine destinations (up to 5 airports or capital)
				const destinations = countryAirportsForFlights.length > 0
					? countryAirportsForFlights
					: countryCapital ? [countryCapital] : [];

				if (destinations.length === 0) {
					console.warn('[country-page] No destinations for flights');
				} else {
					const today = new Date();
					const sevenDaysLater = new Date(today);
					sevenDaysLater.setDate(today.getDate() + 7);
					const departureMonth = today.toISOString().substring(0, 7);

					// ✅ PARALLEL REQUESTS for all destinations
					console.log(`[country-page] Fetching flights to ${destinations.length} destinations in parallel`);
					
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

					console.log(`[country-page] Total flights from ${destinations.length} airports: ${allFlights.length}`);

					// Filter to next 7 days
					const todayStr = today.toISOString().split('T')[0];
					const sevenDaysLaterStr = sevenDaysLater.toISOString().split('T')[0];
					
					const filteredFlights = allFlights.filter((flight) => {
						return flight.departDate >= todayStr && flight.departDate <= sevenDaysLaterStr;
					});

					console.log(`[country-page] Filtered to ${filteredFlights.length} flights within next 7 days`);

					if (filteredFlights.length > 0) {
						// Extract airlines BEFORE enrichment
						const airlinesCodes = Array.from(new Set(filteredFlights.map(f => f.airline).filter(Boolean)));
						const airlinesData = await payload.find({
							collection: 'airlines',
							where: { iataCode: { in: airlinesCodes } },
							limit: 100,
							locale: locale as 'ru' | 'en',
						});

						const extractedAirlines = airlinesData.docs.map(doc => ({
							iataCode: doc.iataCode,
							name: doc.name,
						}));

						// Enrich flights
						const enrichedFlights = await enrichFlights(payload, filteredFlights, locale);

						const newCachedFlights = {
							flights: enrichedFlights,
							airlines: extractedAirlines,
						};
						cachedFlights = newCachedFlights;

						// Cache
						await cacheManager.set({ key: flightsCacheKey, ttl: CACHE_TTL.FLIGHTS }, newCachedFlights);

						console.log(`[country-page] Cached ${enrichedFlights.length} flights, ${extractedAirlines.length} airlines`);
					}
				}
			}

			if (cachedFlights) {
				flightsData = cachedFlights.flights;
				airlines = cachedFlights.airlines;

				// ============================================
				// 4. DIRECT FLIGHTS TO COUNTRY (24h) - derived from Flights
				// ============================================
				const directFlightsCacheKey = `country-direct-flights:${countryCode}:${locale}:${currency}`;
				const directFlightsCached = await cacheManager.get<any>({
					key: directFlightsCacheKey,
					ttl: CACHE_TTL.DIRECT_FLIGHTS,
				});
				directFlightsToCountry = directFlightsCached?.data || null;

				if (!directFlightsToCountry && flightsData && flightsData.length > 0) {
					console.log('[country-page] Aggregating direct flights from cached flights');
					directFlightsToCountry = aggregateDirectFlights(flightsData);
					
					// Cache
					await cacheManager.set(
						{ key: directFlightsCacheKey, ttl: CACHE_TTL.DIRECT_FLIGHTS },
						directFlightsToCountry
					);
				}

				// ============================================
				// 5. AIRPORTS DATA (24h) - derived from Flights
				// ============================================
				const airportsCacheKey = `country-airports:${countryCode}:${origin}:${locale}:${currency}`;
				const airportsCached = await cacheManager.get<any>({
					key: airportsCacheKey,
					ttl: CACHE_TTL.AIRPORTS,
				});
				airports = airportsCached?.data || null;
				if (airports) {
					airports = normalizeAirportPrices(airports);
				}

				if (!airports) {
					console.log('[country-page] Aggregating airports from cached flights');
					
					// Prepare airport references (IATA codes only for aggregation)
					const airportRefs = countryAirports.map((iataCode: string) => ({
						iataCode,
						name: '', // Not needed anymore - will be in _refs
					}));

					airports = normalizeAirportPrices(aggregateAirports(flightsData || [], airportRefs));
					
					// Cache
					await cacheManager.set(
						{ key: airportsCacheKey, ttl: CACHE_TTL.AIRPORTS },
						airports
					);
				}
			}
		}

		// ============================================
		// 6. CALENDAR DATA (24h)
		// ============================================
		let calendar: any = null;

		if (origin) {
			const calendarCacheKey = `country-calendar:${countryCode}:${origin}:${locale}:${currency}`;
			const calendarCached = await cacheManager.get<any>({
				key: calendarCacheKey,
				ttl: CACHE_TTL.CALENDAR,
			});
			let cachedCalendar = calendarCached?.data || null;

			if (!cachedCalendar) {
				console.log('[country-page] Fetching calendar from API with parallel requests');

				// Determine destinations (up to 5 airports or capital)
				const destinations = countryAirportsForSearch.length > 0
					? countryAirportsForSearch
					: countryCapital ? [countryCapital] : [];

				if (destinations.length === 0) {
					console.warn('[country-page] No destinations for calendar');
				} else {
					// Default to current month
					const today = new Date();
					const departureAt = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

					// ✅ PARALLEL REQUESTS for all destinations
					console.log(`[country-page] Fetching calendar for ${destinations.length} destinations in parallel`);
					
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

					// Aggregate calendars
					cachedCalendar = aggregateCalendar(calendarResults);

					console.log(`[country-page] Aggregated calendar: ${cachedCalendar.data.length} days with prices`);

					// Cache
					await cacheManager.set(
						{ key: calendarCacheKey, ttl: CACHE_TTL.CALENDAR },
						cachedCalendar
					);
				}
			}

			calendar = cachedCalendar;
		}

		// ============================================
		// RESPONSE
		// ============================================
		
		// Build _refs for Hybrid Enrichment (client-side enrichment)
		const countryCodes = directFlightsToCountry ? directFlightsToCountry.map((c: any) => c.iataCode) : [];
		const airportCodes = airports ? airports.map((a: any) => a.iataCode) : [];
		const airlineCodes = airlines ? airlines.map((a: any) => a.iataCode) : [];
		
		const _refs = await buildRefs(payload, locale, {
			countryCodes,
			airportCodes,
			airlineCodes,
		});
		
		const cacheStatus = [
			'static:' + (staticData ? 'HIT' : 'MISS'),
			'facts:' + (facts ? 'HIT' : 'MISS'),
			'directFlights:' + (directFlightsToCountry ? 'HIT' : origin ? 'MISS' : 'N/A'),
			'airports:' + (airports ? 'HIT' : origin ? 'MISS' : 'N/A'),
			'flights:' + (flightsData ? 'HIT' : origin ? 'MISS' : 'N/A'),
			'calendar:' + (calendar ? 'HIT' : origin ? 'MISS' : 'N/A'),
		].join('|');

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
			calendar: calendar || { data: [], stats: { minPrice: null, maxPrice: null, avgPrice: null, daysWithPrices: 0, groupBy: 'departure_at' } },
			userGeo: origin
				? { success: true, origin }
				: { success: false, message: 'не удалось определить ваше местопожение для сбора рейсов' },
			_refs,
		};

		return NextResponse.json(response, {
			headers: {
				'Cache-Control': `public, s-maxage=${CACHE_TTL.FLIGHTS}, stale-while-revalidate=${CACHE_TTL.FLIGHTS * 2}`,
				'Vary': 'Accept-Language, X-User-Geo',
				'X-Cache-Status': cacheStatus,
			},
		});
	} catch (error) {
		console.error('[country-page] Internal error:', error);
		return errorResponse('INTERNAL_ERROR', error instanceof Error ? error.message : 'Unknown error', 500);
	}
}
