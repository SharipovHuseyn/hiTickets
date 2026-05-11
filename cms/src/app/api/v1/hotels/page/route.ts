import { NextRequest } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { parseAndValidatePageRequest } from '../../page-request'
import { pageSuccessResponse } from '../../page-response'
import { pageErrorResponse } from '../../page-error-response'
import { buildCacheStatus } from '../../cache-status'
import { PAGE_CACHE_TTL } from '../../page-cache-utils'
import { findPageGlobal } from '../../page-static'
import { findCountryDoc } from './regions.repository'
import { mapCountryDocSummary } from './hotels-page.mapper'
import {
	buildBestDestinationsSection,
	buildPopularHotelsSection,
	buildReviewsSection,
	loadPopularCitiesSection,
	loadDiscoverCountrySection,
	loadSharedSerpSection,
} from './hotels-page.service'

export const dynamic = 'force-dynamic'

function envFlagEnabled(value: string | undefined): boolean {
	const normalized = value?.trim().toLowerCase()
	return normalized === 'true' || normalized === '1'
}

function logHotelsPage(stage: string, details: Record<string, unknown>) {
	console.info('[hotels-page]', stage, details)
}

function emptyData() {
	return {
		pageGlobalData: null,
		discoverCountry: null,
		bestHotelDestinations: [],
		popularHotelsByCity: [],
		hotelReviews: [],
		travelJournal: null,
	}
}

export async function GET(request: NextRequest) {
	const { searchParams } = request.nextUrl

	try {
		const payload = await getPayload({ config })
		const parsedRequest = parseAndValidatePageRequest(searchParams, payload.config)

		if (parsedRequest.error) {
			return pageErrorResponse({
				code: 'INVALID_PARAMETER',
				message: 'Missing or invalid required parameter: origin',
				statusCode: 400,
				meta: {},
				emptyDataStructure: emptyData(),
			})
		}

		const { origin, locale, currency } = parsedRequest.params!
		if (!origin) {
			return pageErrorResponse({
				code: 'INVALID_PARAMETER',
				message: 'Missing required parameter: origin',
				statusCode: 400,
				meta: { locale, currency },
				emptyDataStructure: emptyData(),
			})
		}

		const countryParam = searchParams.get('country')
		if (!countryParam) {
			return pageErrorResponse({
				code: 'INVALID_PARAMETER',
				message: 'Missing required parameter: country',
				statusCode: 400,
				meta: { locale, currency, origin },
				emptyDataStructure: emptyData(),
			})
		}

		const country = countryParam.toUpperCase()
		const countryDoc = await findCountryDoc(payload, country)
		if (!countryDoc) {
			return pageErrorResponse({
				code: 'COUNTRY_NOT_FOUND',
				message: `Country ${country} not found`,
				statusCode: 404,
				meta: { locale, currency, origin, country },
				emptyDataStructure: emptyData(),
			})
		}

		const countrySummary = mapCountryDocSummary(countryDoc, locale, country)
		const params = { origin, locale, currency }
		const enableDemoData = envFlagEnabled(process.env.HOTELS_DEMO_DATA)

		const [pageGlobalData, popularCitiesLayer] = await Promise.all([
			findPageGlobal(payload, 'hotels-page', locale),
			loadPopularCitiesSection(payload, params),
		])

		const allPopularCities = popularCitiesLayer.data
		const popularCities = allPopularCities.filter((city) => city.countryCode === country)

		const [sharedSerpLayer, discoverLayer] = await Promise.all([
			loadSharedSerpSection(payload, {
				country,
				origin,
				locale,
				currency,
				popularCities,
				countrySummary,
			}),
			loadDiscoverCountrySection(countrySummary, popularCities, { country, ...params }),
		])
		const sharedSerpHotels = sharedSerpLayer.data
		const reviews = await buildReviewsSection(payload, sharedSerpHotels, {
			enableDemoData,
			seed: `${country}:${origin}:${locale}:${currency}`,
		})

		const bestHotelDestinations = await buildBestDestinationsSection(payload, allPopularCities, locale)
		const popularHotelsByCity = buildPopularHotelsSection(sharedSerpHotels)

		logHotelsPage('route-aggregation', {
			origin,
			country,
			locale,
			currency,
			allPopularCitiesCount: allPopularCities.length,
			filteredPopularCitiesCount: popularCities.length,
			sharedSerpHotelsCount: sharedSerpHotels.length,
			bestHotelDestinationsCount: bestHotelDestinations.length,
			bestDestinationCitiesCount: bestHotelDestinations.reduce(
				(total, destination) => total + destination.cities.length,
				0,
			),
			popularHotelsByCityCount: popularHotelsByCity.length,
			popularHotelCardsCount: popularHotelsByCity.reduce(
				(total, group) => total + group.hotels.length,
				0,
			),
			hotelReviewsCount: reviews.length,
			demoDataEnabled: enableDemoData,
			cacheHits: {
				popularCities: popularCitiesLayer.hit,
				discover: discoverLayer.hit,
				serp: sharedSerpLayer.hit,
			},
		})

		if (popularHotelsByCity.length === 0) {
			logHotelsPage('route-404', {
				origin,
				country,
				locale,
				currency,
				allPopularCitiesCount: allPopularCities.length,
				filteredPopularCitiesCount: popularCities.length,
				sharedSerpHotelsCount: sharedSerpHotels.length,
				bestHotelDestinationsCount: bestHotelDestinations.length,
				hotelReviewsCount: reviews.length,
			})

			return pageErrorResponse({
				code: 'NOT_FOUND',
				message: 'Popular hotels not found',
				statusCode: 404,
				meta: { locale, currency, origin, country },
				emptyDataStructure: {
					pageGlobalData,
					discoverCountry: discoverLayer.data,
					bestHotelDestinations,
					popularHotelsByCity: [],
					hotelReviews: reviews,
					travelJournal: null,
				},
			})
		}

		return pageSuccessResponse(
			{
				pageGlobalData,
				discoverCountry: discoverLayer.data,
				bestHotelDestinations,
				popularHotelsByCity,
				hotelReviews: reviews,
				travelJournal: null,
			},
			{
				meta: {
					locale,
					currency,
					origin,
					country,
					cacheStatus: buildCacheStatus(
						[
							{ key: 'popularCities', value: popularCitiesLayer.hit ? 'hit' : 'miss' },
							{ key: 'discover', value: discoverLayer.hit ? 'hit' : 'miss' },
							{ key: 'serp', value: sharedSerpLayer.hit ? 'hit' : 'miss' },
						],
						{ separator: '|', uppercase: true },
					),
				},
				ttlSeconds: PAGE_CACHE_TTL.POPULAR_ROUTES,
				vary: 'Accept-Language',
			},
		)
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Unknown error'

		if (message.startsWith('UPSTREAM_POPULAR_DIRECTIONS:')) {
			return pageErrorResponse({
				code: 'UPSTREAM_ERROR',
				message: message.replace('UPSTREAM_POPULAR_DIRECTIONS:', ''),
				statusCode: 502,
				meta: {},
				emptyDataStructure: emptyData(),
			})
		}

		console.error('[hotels-page] Internal error:', error)
		return pageErrorResponse({
			code: 'INTERNAL_ERROR',
			message,
			statusCode: 500,
			meta: {},
			emptyDataStructure: emptyData(),
		})
	}
}
