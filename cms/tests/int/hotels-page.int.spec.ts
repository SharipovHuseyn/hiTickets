import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@payload-config', () => ({ default: {} }))

const mockFindGlobal = vi.fn(async () => ({ id: 'global-hotels-page', title: 'Hotels' }))

const hotelReviewMetaByHid: Record<number, { averageRating: number | null; reviewCount: number | null }> = {
  9003: { averageRating: 8.5, reviewCount: 100 },
  9004: { averageRating: 7.2, reviewCount: 55 },
  9101: { averageRating: 9.6, reviewCount: 220 },
  9102: { averageRating: 8.9, reviewCount: 180 },
  9103: { averageRating: 7.4, reviewCount: 90 },
  9201: { averageRating: 9.1, reviewCount: 50 },
  9202: { averageRating: 9.1, reviewCount: 180 },
  9203: { averageRating: null, reviewCount: 250 },
  9204: { averageRating: 9.1, reviewCount: 180 },
}

const countries = {
  RU: { id: 'country-ru', isoCode: 'RU', slug: 'russia', name: 'Россия', hotels: { etgRegionId: 1234 } },
  FR: { id: 'country-fr', isoCode: 'FR', slug: 'france', name: 'Франция', hotels: { etgRegionId: 2345 } },
  DE: { id: 'country-de', isoCode: 'DE', slug: 'germany', name: 'Германия', hotels: { etgRegionId: 3456 } },
} as const

const cities = {
  MOW: {
    id: 'city-mow',
    slug: 'moscow',
    name: 'Москва',
    iataCode: 'MOW',
    hotels: { etgRegionId: 5001 },
    country: countries.RU,
  },
  AER: {
    id: 'city-aer',
    slug: 'sochi',
    name: 'Сочи',
    iataCode: 'AER',
    hotels: { etgRegionId: 5010 },
    country: countries.RU,
  },
  LED: {
    id: 'city-led',
    slug: 'saint-petersburg',
    name: 'Санкт-Петербург',
    iataCode: 'LED',
    hotels: { etgRegionId: 5002 },
    country: countries.RU,
  },
  CDG: {
    id: 'city-cdg',
    slug: 'paris',
    name: 'Париж',
    iataCode: 'CDG',
    hotels: { etgRegionId: 6001 },
    country: countries.FR,
  },
} as const

const cityDocsByCountryId: Record<string, Array<(typeof cities)[keyof typeof cities]>> = {
  'country-ru': [cities.MOW, cities.AER, cities.LED],
  'country-fr': [cities.CDG],
  'country-de': [],
}

const mockFind = vi.fn(async (args: any) => {
  const { collection, where } = args

  if (collection === 'countries') {
    const isoCode = where?.isoCode?.equals
    if (isoCode) {
      const match = Object.values(countries).find((country) => country.isoCode === isoCode)
      return { docs: match ? [match] : [] }
    }

    const codes: string[] = where?.isoCode?.in || []
    if (codes.length > 0) {
      return {
        docs: codes
          .map((code) => countries[code as keyof typeof countries])
          .filter(Boolean),
      }
    }

    return { docs: [] }
  }

  if (collection === 'cities') {
    const countryId = where?.country?.equals
    if (countryId) {
      return { docs: cityDocsByCountryId[countryId] ?? [] }
    }

    const iataCodes: string[] = where?.iataCode?.in || []
    if (iataCodes.length > 0) {
      return {
        docs: iataCodes
          .map((code) => cities[code as keyof typeof cities])
          .filter(Boolean),
      }
    }

    return { docs: [] }
  }

  if (collection === 'etg-reviews') {
    return {
      docs: [
        {
          hid: 9003,
          averageRating: 8.5,
          reviewCount: 120,
          reviews: [{ author: 'Иван', rating: 9, text: 'Отличный отель!', date: '2024-01-10' }],
        },
        {
          hid: 9004,
          averageRating: 7.2,
          reviewCount: 55,
          reviews: [],
        },
      ],
    }
  }

  if (collection === 'etg-hotels') {
    const hids: number[] = where?.hid?.in || []
    const hotelsByHid: Record<number, { hid: number; name: string }> = {
      9003: { hid: 9003, name: 'Sochi Beach Resort' },
    }

    return {
      docs: hids.map((hid) => hotelsByHid[hid]).filter(Boolean),
    }
  }

  return { docs: [] }
})

vi.mock('payload', () => ({
  getPayload: async () => ({
    find: mockFind,
    findGlobal: mockFindGlobal,
    config: {
      localization: {
        locales: [{ code: 'ru' }, { code: 'en' }],
        defaultLocale: 'ru',
      },
    },
  }),
}))

const mockSearchByRegion = vi.fn(async ({ region_id }: { region_id: number }) => {
  if (region_id === 5010) {
    return [
      {
        hid: 9003,
        name: 'Sochi Beach Resort',
        stars: 5,
        price: 7500,
        currency: 'RUB',
        matchHash: 'hash-aer-1',
        bookHash: 'book-aer-1',
        isPackage: false,
        meal: 'bb',
        freeCancellation: true,
        paymentType: 'now',
      },
    ]
  }

  return []
})

vi.mock('@/integrations/etg', async (importOriginal) => {
  const original = await importOriginal<any>()

  return {
    ...original,
    hotelProvider: {
      searchByRegion: mockSearchByRegion,
    },
    HotelEnricher: vi.fn(function (this: any) {
      this.enrich = vi.fn(async (serpResults: any[]) =>
        serpResults.map((result) => {
          const reviewMeta = hotelReviewMetaByHid[result.hid] ?? {
            averageRating: 8.5,
            reviewCount: 100,
          }

          return {
            hid: result.hid,
            hotel: {
              hid: result.hid,
              name: result.name,
              starRating: result.stars,
              primaryPhoto: null,
              address: null,
              kind: null,
              latitude: null,
              longitude: null,
              images: [],
              amenities: ['wifi', 'spa'],
              roomAmenities: [],
              metapolicies: [],
              etgRegionId: 5010,
            },
            rate: {
              price: result.price,
              currency: result.currency,
              matchHash: result.matchHash,
              bookHash: result.bookHash,
              isPackage: result.isPackage,
              meal: result.meal,
              freeCancellation: result.freeCancellation,
              paymentType: result.paymentType,
            },
            reviews: reviewMeta,
            pois: [],
          }
        }),
      )
    }),
  }
})

const mockGetCityDirections = vi.fn(async () => ({
  success: true,
  data: {
    AER: { origin: 'MOW', destination: 'AER', airline: 'U6', price: 100 },
    CDG: { origin: 'MOW', destination: 'CDG', airline: 'AF', price: 200 },
  },
  currency: 'rub',
  error: null,
}))

vi.mock('@/integrations/travelpayouts/providers/aviasales', () => ({
  aviasalesProvider: {
    getCityDirections: mockGetCityDirections,
  },
}))

function makeRequest(url: string) {
  return {
    nextUrl: new URL(url),
    headers: new Headers(),
  } as any
}

describe('GET /api/v1/hotels/page', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    const { cacheManager } = await import('@/integrations/travelpayouts/core/cache-manager')
    ;(cacheManager as any).memoryCache.clear()

    mockFindGlobal.mockResolvedValue({ id: 'global-hotels-page', title: 'Hotels' } as any)
    mockGetCityDirections.mockResolvedValue({
      success: true,
      data: {
        AER: { origin: 'MOW', destination: 'AER', airline: 'U6', price: 100 },
        CDG: { origin: 'MOW', destination: 'CDG', airline: 'AF', price: 200 },
      },
      currency: 'rub',
      error: null,
    })
    mockSearchByRegion.mockImplementation(async ({ region_id }: { region_id: number }) => {
      if (region_id === 5010) {
        return [
          {
            hid: 9003,
            name: 'Sochi Beach Resort',
            stars: 5,
            price: 7500,
            currency: 'RUB',
            matchHash: 'hash-aer-1',
            bookHash: 'book-aer-1',
            isPackage: false,
            meal: 'bb',
            freeCancellation: true,
            paymentType: 'now',
          },
        ]
      }

      return []
    })
  })

  it('returns 400 when origin is missing', async () => {
    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?country=RU&locale=ru&currency=RUB')
    const res = await GET(req)

    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.success).toBe(false)
  })

  it('returns 400 when country is missing', async () => {
    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&locale=ru&currency=RUB')
    const res = await GET(req)

    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.success).toBe(false)
  })

  it('returns 404 when country is missing in CMS', async () => {
    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=ZZ&locale=ru&currency=RUB')
    const res = await GET(req)

    expect(res.status).toBe(404)
    const body = await res.json()
    expect(body.success).toBe(false)
  })

  it('returns pageGlobalData on happy path', async () => {
    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.data.pageGlobalData).toBeDefined()
  })

  it('discoverCountry returns only popular cities for the current country', async () => {
    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)
    const body = await res.json()

    expect(body.data.discoverCountry.isoCode).toBe('RU')
    expect(body.data.discoverCountry.cities).toEqual([
      {
        slug: 'sochi',
        name: 'Сочи',
        iataCode: 'AER',
        etgRegionId: 5010,
      },
    ])
    expect(body.data.discoverCountry.cities.map((city: any) => city.iataCode)).not.toContain('LED')
  })

  it('bestHotelDestinations returns countries with cities from popular directions', async () => {
    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)
    const body = await res.json()

    expect(body.data.bestHotelDestinations).toHaveLength(2)
    expect(body.data.bestHotelDestinations.map((country: any) => country.isoCode)).toEqual(['RU', 'FR'])
    expect(body.data.bestHotelDestinations[0].cities.map((city: any) => city.iataCode)).toEqual(['MOW', 'AER', 'LED'])
  })

  it('skips destinations missing from CMS without failing', async () => {
    mockGetCityDirections.mockResolvedValueOnce({
      success: true,
      data: {
        AER: { origin: 'MOW', destination: 'AER', airline: 'U6', price: 100 },
        ZZZ: { origin: 'MOW', destination: 'ZZZ', airline: 'XX', price: 999 },
      },
      currency: 'rub',
      error: null,
    })

    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data.bestHotelDestinations.map((country: any) => country.isoCode)).toEqual(['RU'])
  })

  it('returns upstream error when popular directions cannot be loaded', async () => {
    mockGetCityDirections.mockResolvedValueOnce({
      success: false,
      data: null,
      currency: 'rub',
      error: { code: 'UPSTREAM', message: 'fail' },
    })

    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)

    expect(res.status).toBe(502)
    const body = await res.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('UPSTREAM_ERROR')
  })

  it('popularHotelsByCity uses the same popular cities as discoverCountry', async () => {
    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)
    const body = await res.json()

    const discoverCityCodes = body.data.discoverCountry.cities.map((city: any) => city.iataCode)
    const hotelCityCodes = body.data.popularHotelsByCity.map((city: any) => city.iataCode)

    expect(hotelCityCodes).toEqual(discoverCityCodes)
    expect(body.data.popularHotelsByCity[0].hotels[0]).toHaveProperty('hid')
    expect(body.data.popularHotelsByCity[0].hotels[0]).not.toHaveProperty('slug')
  })

  it('popularHotelsByCity sorts hotels by averageRating descending', async () => {
    mockSearchByRegion.mockResolvedValueOnce([
      {
        hid: 9103,
        name: 'Hotel Bronze',
        stars: 3,
        price: 6100,
        currency: 'RUB',
        matchHash: 'hash-aer-9103',
        bookHash: 'book-aer-9103',
        isPackage: false,
        meal: 'ro',
        freeCancellation: true,
        paymentType: 'now',
      },
      {
        hid: 9101,
        name: 'Hotel Gold',
        stars: 5,
        price: 9600,
        currency: 'RUB',
        matchHash: 'hash-aer-9101',
        bookHash: 'book-aer-9101',
        isPackage: false,
        meal: 'bb',
        freeCancellation: true,
        paymentType: 'now',
      },
      {
        hid: 9102,
        name: 'Hotel Silver',
        stars: 4,
        price: 7900,
        currency: 'RUB',
        matchHash: 'hash-aer-9102',
        bookHash: 'book-aer-9102',
        isPackage: false,
        meal: 'bb',
        freeCancellation: true,
        paymentType: 'now',
      },
    ])

    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data.popularHotelsByCity[0].hotels.map((hotel: any) => hotel.hid)).toEqual([
      9101,
      9102,
      9103,
    ])
  })

  it('popularHotelsByCity breaks same-rating ties by reviewCount descending and excludes unrated hotels', async () => {
    mockSearchByRegion.mockResolvedValueOnce([
      {
        hid: 9201,
        name: 'Hotel Tie Low Reviews',
        stars: 4,
        price: 7000,
        currency: 'RUB',
        matchHash: 'hash-aer-9201',
        bookHash: 'book-aer-9201',
        isPackage: false,
        meal: 'bb',
        freeCancellation: true,
        paymentType: 'now',
      },
      {
        hid: 9203,
        name: 'Hotel No Rating',
        stars: 5,
        price: 8200,
        currency: 'RUB',
        matchHash: 'hash-aer-9203',
        bookHash: 'book-aer-9203',
        isPackage: false,
        meal: 'bb',
        freeCancellation: true,
        paymentType: 'now',
      },
      {
        hid: 9202,
        name: 'Hotel Tie High Reviews',
        stars: 4,
        price: 7600,
        currency: 'RUB',
        matchHash: 'hash-aer-9202',
        bookHash: 'book-aer-9202',
        isPackage: false,
        meal: 'bb',
        freeCancellation: true,
        paymentType: 'now',
      },
    ])

    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data.popularHotelsByCity[0].hotels.map((hotel: any) => hotel.hid)).toEqual([
      9202,
      9201,
    ])
  })

  it('popularHotelsByCity breaks full ties by hid ascending', async () => {
    mockSearchByRegion.mockResolvedValueOnce([
      {
        hid: 9204,
        name: 'Hotel Tie Same Reviews B',
        stars: 4,
        price: 7600,
        currency: 'RUB',
        matchHash: 'hash-aer-9204',
        bookHash: 'book-aer-9204',
        isPackage: false,
        meal: 'bb',
        freeCancellation: true,
        paymentType: 'now',
      },
      {
        hid: 9202,
        name: 'Hotel Tie Same Reviews A',
        stars: 4,
        price: 7600,
        currency: 'RUB',
        matchHash: 'hash-aer-9202',
        bookHash: 'book-aer-9202',
        isPackage: false,
        meal: 'bb',
        freeCancellation: true,
        paymentType: 'now',
      },
    ])

    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data.popularHotelsByCity[0].hotels.map((hotel: any) => hotel.hid)).toEqual([
      9202,
      9204,
    ])
  })

  it('popularHotelsByCity applies the 50-item limit after sorting', async () => {
    const manyHotels = Array.from({ length: 55 }, (_, index) => {
      const hid = 9301 + index
      hotelReviewMetaByHid[hid] = {
        averageRating: hid >= 9351 ? 9.5 + (hid - 9350) / 100 : 5 + index / 100,
        reviewCount: 100 + index,
      }

      return {
        hid,
        name: `Hotel ${hid}`,
        stars: 4,
        price: 6000 + index,
        currency: 'RUB',
        matchHash: `hash-aer-${hid}`,
        bookHash: `book-aer-${hid}`,
        isPackage: false,
        meal: 'bb',
        freeCancellation: true,
        paymentType: 'now',
      }
    })

    mockSearchByRegion.mockResolvedValueOnce(manyHotels)

    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)
    const body = await res.json()
    const hotelIds = body.data.popularHotelsByCity[0].hotels.map((hotel: any) => hotel.hid)

    expect(res.status).toBe(200)
    expect(hotelIds).toHaveLength(50)
    expect(hotelIds).toEqual(expect.arrayContaining([9351, 9352, 9353, 9354, 9355]))
    expect(hotelIds).not.toEqual(expect.arrayContaining([9301, 9302, 9303, 9304, 9305]))
  })

  it('returns explicit error when no rated hotels remain in popularHotelsByCity', async () => {
    mockSearchByRegion.mockResolvedValueOnce([
      {
        hid: 9203,
        name: 'Hotel No Rating',
        stars: 5,
        price: 8200,
        currency: 'RUB',
        matchHash: 'hash-aer-9203',
        bookHash: 'book-aer-9203',
        isPackage: false,
        meal: 'bb',
        freeCancellation: true,
        paymentType: 'now',
      },
    ])

    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(404)
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('NOT_FOUND')
    expect(body.error.message).toBe('Popular hotels not found')
    expect(body.data.popularHotelsByCity).toEqual([])
  })

  it('returns empty hotel groups when popular city has no etgRegionId', async () => {
    mockGetCityDirections.mockResolvedValueOnce({
      success: true,
      data: {
        LED: { origin: 'MOW', destination: 'LED', airline: 'DP', price: 100 },
      },
      currency: 'rub',
      error: null,
    })

    const { cacheManager } = await import('@/integrations/travelpayouts/core/cache-manager')
    ;(cacheManager as any).memoryCache.clear()

    const originalAer = cities.AER.hotels.etgRegionId
    ;(cities.AER as { hotels: { etgRegionId: number | null } }).hotels.etgRegionId = null

    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)
    const body = await res.json()

    expect(body.data.popularHotelsByCity).toEqual([])

    ;(cities.AER as { hotels: { etgRegionId: number | null } }).hotels.etgRegionId = originalAer
  })

  it('reviewTitle maps averageRating correctly', async () => {
    const { reviewTitle } = await import('@/app/api/v1/hotels/page/route')

    expect(reviewTitle(9.5)).toBe('Превосходно')
    expect(reviewTitle(8)).toBe('Очень хорошо')
    expect(reviewTitle(7)).toBe('Хорошо')
    expect(reviewTitle(6)).toBe('Неплохо')
    expect(reviewTitle(5.9)).toBe('Удовлетворительно')
    expect(reviewTitle(null)).toBeNull()
  })

  it('hotelReviews returns hid-based reviews without hotelSlug', async () => {
    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)
    const body = await res.json()

    expect(body.data.hotelReviews).toEqual([
      {
        hid: 9003,
        hotelName: 'Sochi Beach Resort',
        author: 'Иван',
        rating: 9,
        text: 'Отличный отель!',
        date: '2024-01-10',
      },
    ])
  })

  it('happy path returns all blocks and travelJournal:null', async () => {
    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.success).toBe(true)
    expect(body.meta.origin).toBe('MOW')
    expect(body.meta.country).toBe('RU')
    expect(body.data.travelJournal).toBeNull()
    expect(res.headers.get('Cache-Control')).toContain('s-maxage')
  })
})
