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
import { extractUniqueAirlineCodes } from '../../../flight-aggregations';
import { getCurrentMonthString } from '../../../flight-date-utils';
import { findPageGlobal } from '../../../page-static';
import type { CmsLocale } from '../../../locale-utils';

type PayloadClient = any;

interface AirportPageContext {
	params: Promise<{
		code: string;
	}>;
}

interface AirportFacts {
	directionsFromAirport: number;
	airlinesToAirport: number;
	directFlightsFromAirport: number;
	directFlightsToAirport: number;
	citiesToAirport: number;
}

function createEmptyDataStructure() {
	return {
		airport: null,
		pageGlobalData: null,
		flights: {
			nearestDates: [],
			cheapest: [],
			direct: [],
		},
		airlines: [],
		facts: {
			directionsFromAirport: 0,
			airlinesToAirport: 0,
			directFlightsFromAirport: 0,
			directFlightsToAirport: 0,
			citiesToAirport: 0,
		},
		directFlightsFromAirport: [],
		directFlightsToAirport: [],
		userGeo: {
			success: false,
			message: 'No origin provided',
		},
	};
}

async function findAirportByCodeOrSlug(payload: PayloadClient, code: string, locale: CmsLocale) {
	const normalized = code.trim();
	const iataCode = normalized.toUpperCase();
	const slug = normalized.toLowerCase();

	const airportResult = await payload.find({
		collection: 'airports',
		where: {
			or: [{ iataCode: { equals: iataCode } }, { slug: { equals: slug } }],
		},
		limit: 1,
		depth: 2,
		locale,
	});

	return airportResult.docs[0] ?? null;
}

function isAirportStatisticsFresh(airport: any, maxAgeDays = 30): boolean {
	const updatedAt = airport?.statistics?.statisticsUpdatedAt;
	if (!updatedAt) return false;

	const updatedAtDate = new Date(updatedAt);
	const now = new Date();
	const ageInMs = now.getTime() - updatedAtDate.getTime();
	const ageInDays = ageInMs / (1000 * 60 * 60 * 24);
	return ageInDays < maxAgeDays;
}

function computeAirportFacts(directFlightsFromAirport: any[], directFlightsToAirport: any[]): AirportFacts {
	const uniqueDestinations = new Set<string>();
	for (const flight of directFlightsFromAirport) {
		const destinationCode =
			typeof flight.destination === 'string'
				? flight.destination
				: flight.destination?.iataCode;
		if (destinationCode) uniqueDestinations.add(destinationCode);
	}

	const uniqueAirlines = new Set<string>();
	const uniqueCities = new Set<string>();
	for (const flight of directFlightsToAirport) {
		const airlineCode =
			typeof flight.airline === 'string' ? flight.airline : flight.airline?.iataCode;
		if (airlineCode) uniqueAirlines.add(airlineCode);

		const originCode = typeof flight.origin === 'string' ? flight.origin : flight.origin?.iataCode;
		if (originCode) uniqueCities.add(originCode);
	}

	return {
		directionsFromAirport: uniqueDestinations.size,
		airlinesToAirport: uniqueAirlines.size,
		directFlightsFromAirport: directFlightsFromAirport.length,
		directFlightsToAirport: directFlightsToAirport.length,
		citiesToAirport: uniqueCities.size,
	};
}

async function getAirportFacts(payload: PayloadClient, airport: any, directFrom: any[], directTo: any[]) {
	if (isAirportStatisticsFresh(airport)) {
		return {
			facts: {
				directionsFromAirport: airport.statistics?.directionsFromAirport || 0,
				airlinesToAirport: airport.statistics?.airlinesCount || 0,
				directFlightsFromAirport: airport.statistics?.directFlightsFrom || 0,
				directFlightsToAirport: airport.statistics?.directFlightsTo || 0,
				citiesToAirport: airport.statistics?.citiesCount || 0,
			},
			fromCache: true,
		};
	}

	const facts = computeAirportFacts(directFrom, directTo);

	try {
		await payload.update({
			collection: 'airports',
			id: airport.id,
			data: {
				statistics: {
					directionsFromAirport: facts.directionsFromAirport,
					airlinesCount: facts.airlinesToAirport,
					directFlightsFrom: facts.directFlightsFromAirport,
					directFlightsTo: facts.directFlightsToAirport,
					citiesCount: facts.citiesToAirport,
					statisticsUpdatedAt: new Date().toISOString(),
				},
			},
		});
	} catch (persistError) {
		console.error('[airport-page] Failed to persist airport statistics:', persistError);
	}

	return {
		facts,
		fromCache: false,
	};
}

export const dynamic = 'force-dynamic';

/**
 * GET /api/v1/airports/[code]/page
 *
 * Query params:
 * - origin: IATA code for user origin city (optional)
 * - locale: ru|en (default: ru)
 * - currency: supported currency code (default: RUB)
 */
export async function GET(request: NextRequest, context: AirportPageContext) {
	const { code } = await context.params;
	const codeLower = code.toLowerCase();
	const { searchParams } = new URL(request.url);

	try {
		const payload = await getPayload({ config });
		const parsedRequest = parseAndValidatePageRequest(searchParams, payload.config);
		if (parsedRequest.error) {
			return parsedRequest.error;
		}

		const { origin, locale, currency } = parsedRequest.params!;
		const hasOrigin = Boolean(origin);
		const safeOrigin = origin || null;
		const originLower = safeOrigin ? safeOrigin.toLowerCase() : 'none';
		const currencyLower = currency.toLowerCase();
		const today = new Date().toISOString().split('T')[0];
		const currentMonth = getCurrentMonthString();

		const airportDoc = await findAirportByCodeOrSlug(payload, code, locale);
		if (!airportDoc) {
			return pageErrorResponse({
				code: 'NOT_FOUND',
				message: `Airport ${code} not found`,
				statusCode: 404,
				meta: { locale, currency, origin: safeOrigin },
				emptyDataStructure: createEmptyDataStructure(),
			});
		}

		const airportIata = (airportDoc.iataCode || '').toUpperCase();
		const airportIataLower = airportIata.toLowerCase();
		const pageGlobalData = await findPageGlobal(payload, 'airports-flights-page', locale);

		const flightsLayer = await getCachedOrBuild(cacheManager, {
			key: `airport-flights:${airportIataLower}:${originLower}:${locale}:${currencyLower}`,
			ttl: PAGE_CACHE_TTL.FLIGHTS,
			logLabel: 'airport-page',
			onMiss: async () => {
				if (!safeOrigin) {
					return {
						nearestDates: [],
						cheapest: [],
						direct: [],
					};
				}

				const flightsResult = await aviasalesProvider.getPricesForDates({
					origin: safeOrigin,
					destination: airportIata,
					limit: 45,
					direct: false,
					unique: false,
					sorting: 'price',
					market: locale,
					currency,
					departure_at: today,
				});

				if (!flightsResult.success || !flightsResult.data) {
					console.warn('[airport-page] Flights API error:', flightsResult.error);
					return {
						nearestDates: [],
						cheapest: [],
						direct: [],
					};
				}

				const enrichedFlights = await enrichFlights(payload, flightsResult.data, locale);

				const nearestDates = enrichedFlights
					.slice()
					.sort(
						(left, right) =>
							new Date(left.departDate).getTime() - new Date(right.departDate).getTime(),
					)
					.slice(0, 15);

				const cheapest = enrichedFlights
					.slice()
					.sort((left, right) => left.price - right.price)
					.slice(0, 15);

				const direct = enrichedFlights.filter((flight) => flight.transfers === 0).slice(0, 15);

				return {
					nearestDates,
					cheapest,
					direct,
				};
			},
		});

		const directFlightsFromLayer = await getCachedOrBuild(cacheManager, {
			key: `airport-direct-from:${airportIataLower}:${locale}:${currencyLower}`,
			ttl: PAGE_CACHE_TTL.FLIGHT_DERIVATIVES,
			logLabel: 'airport-page',
			onMiss: async () => {
				const directFromResult = await aviasalesProvider.getPricesForDates({
					origin: airportIata,
					limit: 200,
					direct: true,
					unique: true,
					sorting: 'price',
					market: locale,
					currency,
					departure_at: today,
				});

				if (!directFromResult.success || !directFromResult.data) {
					console.warn('[airport-page] Direct from API error:', directFromResult.error);
					return [];
				}

				return enrichFlights(payload, directFromResult.data, locale);
			},
		});

		const directFlightsToLayer = await getCachedOrBuild(cacheManager, {
			key: `airport-direct-to:${airportIataLower}:${locale}:${currencyLower}`,
			ttl: PAGE_CACHE_TTL.FLIGHT_DERIVATIVES,
			logLabel: 'airport-page',
			onMiss: async () => {
				const directToResult = await aviasalesProvider.getPricesForDates({
					destination: airportIata,
					limit: 200,
					direct: true,
					unique: true,
					sorting: 'price',
					market: locale,
					currency,
					departure_at: today,
				});

				if (!directToResult.success || !directToResult.data) {
					console.warn('[airport-page] Direct to API error:', directToResult.error);
					return [];
				}

				return enrichFlights(payload, directToResult.data, locale);
			},
		});

		const directFlightsFromAirport = directFlightsFromLayer.data;
		const directFlightsToAirport = directFlightsToLayer.data;

		const factsResult = await getAirportFacts(
			payload,
			airportDoc,
			directFlightsFromAirport,
			directFlightsToAirport,
		);

		const airlinesLayer = await getCachedOrBuild(cacheManager, {
			key: `airport-airlines:${airportIataLower}:${originLower}:${locale}:${currencyLower}`,
			ttl: PAGE_CACHE_TTL.FLIGHT_DERIVATIVES,
			logLabel: 'airport-page',
			onMiss: async () => {
				let airlineCodes: string[] = [];

				if (safeOrigin) {
					const monthlyFlightsResult = await aviasalesProvider.getPricesForDates({
						origin: safeOrigin,
						destination: airportIata,
						limit: 200,
						direct: false,
						unique: false,
						sorting: 'price',
						market: locale,
						currency,
						departure_at: currentMonth,
					});

					if (monthlyFlightsResult.success && monthlyFlightsResult.data) {
						airlineCodes = extractUniqueAirlineCodes(monthlyFlightsResult.data);
					}
				}

				if (airlineCodes.length === 0) {
					airlineCodes = extractUniqueAirlineCodes(directFlightsToAirport);
				}

				if (airlineCodes.length === 0) {
					return [];
				}

				const airlinesResult = await payload.find({
					collection: 'airlines',
					where: { iataCode: { in: airlineCodes } },
					limit: airlineCodes.length,
					locale,
				});

				return airlinesResult.docs
					.map((airline: any) => ({
						iataCode: airline.iataCode || '',
						name: airline.name,
						slug: airline.slug,
					}))
					.sort((left: any, right: any) => left.iataCode.localeCompare(right.iataCode));
			},
		});

		const cacheStatus = buildCacheStatus([
			{ key: 'static', value: 'n/a' },
			{ key: 'flights', value: hasOrigin ? (flightsLayer.hit ? 'hit' : 'miss') : 'n/a' },
			{
				key: 'directFrom',
				value: directFlightsFromLayer.hit ? 'hit' : 'miss',
			},
			{
				key: 'directTo',
				value: directFlightsToLayer.hit ? 'hit' : 'miss',
			},
			{ key: 'airlines', value: hasOrigin ? (airlinesLayer.hit ? 'hit' : 'miss') : 'n/a' },
			{ key: 'facts', value: factsResult.fromCache ? 'hit' : 'miss' },
		]);

		const meta = {
			locale,
			currency,
			origin: safeOrigin,
			airport: {
				iataCode: airportIata,
				slug: airportDoc.slug,
				name: airportDoc.name,
			},
			cacheStatus,
		};

		const data = {
			airport: airportDoc,
			pageGlobalData,
			flights: flightsLayer.data,
			airlines: airlinesLayer.data || [],
			facts: factsResult.facts,
			directFlightsFromAirport,
			directFlightsToAirport,
			userGeo: safeOrigin
				? { success: true, origin: safeOrigin }
				: { success: false, message: 'No origin provided' },
		};

		return pageSuccessResponse(data, {
			meta,
			ttlSeconds: PAGE_CACHE_TTL.FLIGHTS,
			vary: 'Accept-Language, X-User-Geo',
		});
	} catch (requestError) {
		console.error('[airport-page] Internal error:', requestError);

		return pageErrorResponse({
			code: 'INTERNAL_ERROR',
			message: requestError instanceof Error ? requestError.message : 'Unknown error',
			statusCode: 500,
			meta: {},
			emptyDataStructure: createEmptyDataStructure(),
		});
	}
}
