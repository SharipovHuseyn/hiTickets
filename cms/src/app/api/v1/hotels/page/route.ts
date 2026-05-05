import { NextRequest } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { hotelProvider, HotelEnricher } from '@/integrations/etg'
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales'
import { cacheManager } from '@/integrations/travelpayouts/core/cache-manager'
import { parseAndValidatePageRequest } from '../../page-request'
import { pageSuccessResponse } from '../../page-response'
import { pageErrorResponse } from '../../page-error-response'
import { buildCacheStatus } from '../../cache-status'
import { getCachedOrBuild, PAGE_CACHE_TTL } from '../../page-cache-utils'
import { findPageGlobal } from '../../page-static'

export const dynamic = 'force-dynamic'

type PopularCity = {
  slug: string
  name: string
  iataCode: string
  etgRegionId?: number | null
  hotels?: {
    etgRegionId?: number | null
  } | null
}

type CountryDoc = {
  id: string
  isoCode: string
  slug: string
  name: string
  etgRegionId?: number | null
  hotels?: {
    etgRegionId?: number | null
  } | null
}

type CityDoc = PopularCity & {
  id: string
  country?: CountryDoc | null
}

export function reviewTitle(avg: number | null): string | null {
  if (avg === null || avg === undefined) return null
  if (avg >= 9) return 'Превосходно'
  if (avg >= 8) return 'Очень хорошо'
  if (avg >= 7) return 'Хорошо'
  if (avg >= 6) return 'Неплохо'
  return 'Удовлетворительно'
}

function getEtgRegionId(entity: { etgRegionId?: number | null; hotels?: { etgRegionId?: number | null } | null } | null | undefined): number | null {
  return entity?.etgRegionId ?? entity?.hotels?.etgRegionId ?? null
}

function buildDefaultDates(): { checkin: string; checkout: string } {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)

  const checkoutDate = new Date(tomorrow)
  checkoutDate.setDate(checkoutDate.getDate() + 2)

  const fmt = (date: Date) => date.toISOString().split('T')[0]

  return {
    checkin: fmt(tomorrow),
    checkout: fmt(checkoutDate),
  }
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

async function loadPopularDirectionCities({
  payload,
  origin,
  locale,
  currency,
}: {
  payload: any
  origin: string
  locale: string
  currency: string
}) {
  const directionsResult = await aviasalesProvider.getCityDirections({
    origin,
    currency,
    market: locale,
  })

  if (!directionsResult.success || !directionsResult.data) {
    return {
      ok: false as const,
      error: directionsResult.error?.message || 'Failed to load popular directions',
    }
  }

  const destinationCodes = Object.keys(directionsResult.data)
  if (destinationCodes.length === 0) {
    return {
      ok: true as const,
      cities: [] as CityDoc[],
    }
  }

  const citiesResult = await payload.find({
    collection: 'cities',
    where: { iataCode: { in: destinationCodes } },
    limit: destinationCodes.length,
    locale,
    depth: 1,
  })

  const cityByIataCode = new Map<string, CityDoc>()
  for (const city of citiesResult.docs as CityDoc[]) {
    if (city.iataCode) {
      cityByIataCode.set(city.iataCode, city)
    }
  }

  return {
    ok: true as const,
    cities: destinationCodes
      .map((code) => cityByIataCode.get(code))
      .filter((city): city is CityDoc => Boolean(city)),
  }
}

function mapPopularCity(city: CityDoc): PopularCity {
  return {
    slug: city.slug,
    name: city.name,
    iataCode: city.iataCode,
    etgRegionId: getEtgRegionId(city),
  }
}

function sortHotelsByRatingDesc(
  hotels: Array<{
    hid: number
    reviews?: { averageRating?: number | null; reviewCount?: number | null } | null
  }>,
) {
  return hotels
    .filter((hotel) => hotel.reviews?.averageRating !== null && hotel.reviews?.averageRating !== undefined)
    .sort((a, b) => {
      const aRating = a.reviews?.averageRating ?? null
      const bRating = b.reviews?.averageRating ?? null
      const aReviewCount = a.reviews?.reviewCount ?? null
      const bReviewCount = b.reviews?.reviewCount ?? null

      if (aRating === null) return 1
      if (bRating === null) return -1

      if (bRating !== aRating) {
        return bRating - aRating
      }

      if (aReviewCount === null) return 1
      if (bReviewCount === null) return -1

      if (aReviewCount !== bReviewCount) {
        return bReviewCount - aReviewCount
      }

      return a.hid - b.hid
    })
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

    const countryResult = await payload.find({
      collection: 'countries',
      where: { isoCode: { equals: country } },
      limit: 1,
      locale,
      depth: 0,
    })

    const countryDoc = (countryResult.docs[0] ?? null) as CountryDoc | null
    if (!countryDoc) {
      return pageErrorResponse({
        code: 'COUNTRY_NOT_FOUND',
        message: `Country ${country} not found`,
        statusCode: 404,
        meta: { locale, currency, origin, country },
        emptyDataStructure: emptyData(),
      })
    }

    const pageGlobalData = await findPageGlobal(payload, 'hotels-page', locale)

    const popularCitiesLayer = await getCachedOrBuild(cacheManager, {
      key: `hotels-popular-cities:${origin.toLowerCase()}:${locale}:${currency.toLowerCase()}`,
      ttl: PAGE_CACHE_TTL.POPULAR_ROUTES,
      logLabel: 'hotels-page',
      onMiss: async () => {
        const result = await loadPopularDirectionCities({ payload, origin, locale, currency })
        if (!result.ok) {
          throw new Error(`UPSTREAM_POPULAR_DIRECTIONS:${result.error}`)
        }

        return result.cities
      },
    })

    const allPopularCities = popularCitiesLayer.data
    const popularCities = allPopularCities.filter((city) => city.country?.isoCode === country)

    const discoverLayer = await getCachedOrBuild(cacheManager, {
      key: `hotels-discover-country:${country.toLowerCase()}:${origin.toLowerCase()}:${locale}:${currency.toLowerCase()}`,
      ttl: PAGE_CACHE_TTL.POPULAR_ROUTES,
      logLabel: 'hotels-page',
      onMiss: async () => ({
        isoCode: countryDoc.isoCode,
        slug: countryDoc.slug,
        name: countryDoc.name,
        etgRegionId: getEtgRegionId(countryDoc),
        cities: popularCities.map(mapPopularCity),
      }),
    })

    const bestDestLayer = await getCachedOrBuild(cacheManager, {
      key: `hotels-best-destinations:${origin.toLowerCase()}:${locale}:${currency.toLowerCase()}`,
      ttl: PAGE_CACHE_TTL.POPULAR_ROUTES,
      logLabel: 'hotels-page',
      onMiss: async () => {
        const uniqueCountries = new Map<string, CountryDoc>()
        for (const city of allPopularCities) {
          if (city.country?.isoCode && !uniqueCountries.has(city.country.isoCode)) {
            uniqueCountries.set(city.country.isoCode, city.country)
          }
        }

        const cmsCountriesResult = await payload.find({
          collection: 'countries',
          where: { isoCode: { in: Array.from(uniqueCountries.keys()) } },
          limit: uniqueCountries.size,
          locale,
          depth: 0,
        })

        return Promise.all(
          (cmsCountriesResult.docs as CountryDoc[]).map(async (countryItem) => {
            const countryCitiesResult = await payload.find({
              collection: 'cities',
              where: { country: { equals: countryItem.id } },
              limit: 500,
              locale,
              depth: 0,
            })

            return {
              isoCode: countryItem.isoCode,
              slug: countryItem.slug,
              name: countryItem.name,
              etgRegionId: getEtgRegionId(countryItem),
              cities: (countryCitiesResult.docs as CityDoc[]).map(mapPopularCity),
            }
          }),
        )
      },
    })

    const popularLayer = await getCachedOrBuild(cacheManager, {
      key: `hotels-popular:${country.toLowerCase()}:${origin.toLowerCase()}:${locale}:${currency.toLowerCase()}`,
      ttl: PAGE_CACHE_TTL.POPULAR_ROUTES,
      logLabel: 'hotels-page',
      onMiss: async () => {
        const { checkin, checkout } = buildDefaultDates()
        const groups = []

        for (const city of popularCities) {
          const cityEtgRegionId = getEtgRegionId(city)
          if (!cityEtgRegionId) continue

          const serpResults = await hotelProvider.searchByRegion({
            region_id: cityEtgRegionId,
            checkin,
            checkout,
            currency,
            language: locale,
            residency: country.toLowerCase(),
            guests: [{ adults: 2, children: [] }],
          })

          const enricher = new HotelEnricher(payload)
          const hotels = sortHotelsByRatingDesc(await enricher.enrich(serpResults, locale, currency)).slice(
            0,
            50,
          )

          if (hotels.length === 0) continue

          groups.push({
            citySlug: city.slug,
            cityName: city.name,
            iataCode: city.iataCode,
            etgRegionId: cityEtgRegionId,
            countrySlug: countryDoc.slug,
            countryName: countryDoc.name,
            isoCode: countryDoc.isoCode,
            hotels: hotels.map((card: any) => ({
              hid: card.hid,
              hotel_info: {
                name: card.hotel?.name ?? null,
                starRating: card.hotel?.starRating ?? null,
                amenities: card.hotel?.amenities ?? [],
                cityName: city.name,
                citySlug: city.slug,
                countryName: countryDoc.name,
                countrySlug: countryDoc.slug,
                isoCode: countryDoc.isoCode,
              },
              reviews: {
                averageRating: card.reviews?.averageRating ?? null,
                reviewTitle: reviewTitle(card.reviews?.averageRating ?? null),
                reviewCount: card.reviews?.reviewCount ?? null,
              },
              pricePerNight:
                card.rate?.price !== null && card.rate?.price !== undefined && card.rate?.currency
                  ? { value: card.rate.price, currency: card.rate.currency }
                  : null,
            })),
          })
        }

        return groups
      },
    })

    const reviewsLayer = await getCachedOrBuild(cacheManager, {
      key: `hotels-reviews:${country.toLowerCase()}:${locale}`,
      ttl: PAGE_CACHE_TTL.FACTS,
      logLabel: 'hotels-page',
      onMiss: async () => {
        const reviewsResult = await payload.find({
          collection: 'etg-reviews',
          limit: 20,
          depth: 0,
        })

        const validReviews = (reviewsResult.docs as Array<any>).filter(
          (doc) => Array.isArray(doc.reviews) && doc.reviews.length > 0,
        )

        const hotelsResult = await payload.find({
          collection: 'etg-hotels',
          where: { hid: { in: validReviews.map((doc) => doc.hid) } },
          limit: validReviews.length,
          depth: 0,
        })

        const hotelNames = new Map<number, string>()
        for (const hotel of hotelsResult.docs as Array<any>) {
          hotelNames.set(hotel.hid, hotel.name)
        }

        return validReviews.map((doc) => {
          const firstReview = doc.reviews[0]

          return {
            hid: doc.hid,
            hotelName: hotelNames.get(doc.hid) ?? null,
            author: firstReview?.author ?? null,
            rating: firstReview?.rating ?? null,
            text: firstReview?.text ?? null,
            date: firstReview?.date ?? null,
          }
        })
      },
    })

    if (popularLayer.data.length === 0) {
      return pageErrorResponse({
        code: 'NOT_FOUND',
        message: 'Popular hotels not found',
        statusCode: 404,
        meta: { locale, currency, origin, country },
        emptyDataStructure: {
          pageGlobalData,
          discoverCountry: discoverLayer.data,
          bestHotelDestinations: bestDestLayer.data,
          popularHotelsByCity: [],
          hotelReviews: reviewsLayer.data,
          travelJournal: null,
        },
      })
    }

    return pageSuccessResponse(
      {
        pageGlobalData,
        discoverCountry: discoverLayer.data,
        bestHotelDestinations: bestDestLayer.data,
        popularHotelsByCity: popularLayer.data,
        hotelReviews: reviewsLayer.data,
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
              { key: 'bestDest', value: bestDestLayer.hit ? 'hit' : 'miss' },
              { key: 'popular', value: popularLayer.hit ? 'hit' : 'miss' },
              { key: 'reviews', value: reviewsLayer.hit ? 'hit' : 'miss' },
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
