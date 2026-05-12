import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@payload-config', () => ({ default: {} }))

const mockFindGlobal = vi.fn(async () => ({ id: 'global-hotels-page', title: 'Hotels' }))
const mockDownloadRegions = vi.fn(async function* () {
  yield {
    id: 1234,
    type: 'Country',
    country_code: 'RU',
    name: { ru: 'Россия', en: 'Russia' },
    country_name: { ru: 'Россия', en: 'Russia' },
  }
})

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

const hotelRegionByHid: Record<number, number | null> = {
  9003: 5010,
  9004: 5010,
  9101: 5010,
  9102: 5002,
  9103: 5001,
  9201: 5001,
  9202: 5002,
  9203: 5002,
  9204: 5002,
}

const hotelIdByHid: Record<number, string> = {
  9003: 'sochi-beach-resort',
  9004: 'sochi-budget-hotel',
  9101: 'hotel-gold',
  9102: 'hotel-silver',
  9103: 'hotel-bronze',
  9201: 'hotel-tie-low-reviews',
  9202: 'hotel-tie-high-reviews',
  9203: 'hotel-no-rating',
  9204: 'hotel-tie-same-reviews-b',
  9401: 'hotel-unknown-region',
  9402: 'hotel-known-region',
}

const hotelNameByHid: Record<number, string> = {
  9003: 'Sochi Beach Resort',
  9004: 'Sochi Budget Hotel',
  9101: 'Hotel Gold',
  9102: 'Hotel Silver',
  9103: 'Hotel Bronze',
  9201: 'Hotel Tie Low Reviews',
  9202: 'Hotel Tie High Reviews',
  9203: 'Hotel No Rating',
  9204: 'Hotel Tie Same Reviews B',
  9401: 'Hotel Unknown Region',
  9402: 'Hotel Known Region',
}

function buildSerpResult(hid: number, overrides: Record<string, any> = {}) {
  return {
    id: hotelIdByHid[hid] ?? `hotel-${hid}`,
    hid,
    name: hotelNameByHid[hid] ?? `Hotel ${hid}`,
    stars: 4,
    price: 7000,
    currency: 'RUB',
    matchHash: `hash-${hid}`,
    bookHash: `book-${hid}`,
    isPackage: false,
    meal: 'bb',
    freeCancellation: true,
    paymentType: 'now',
    ...overrides,
  }
}

const countries = {
  RU: { id: 'country-ru', isoCode: 'RU', slug: 'russia', name: 'Россия', etgRegionId: 1234 },
  FR: { id: 'country-fr', isoCode: 'FR', slug: 'france', name: 'Франция', etgRegionId: 2345 },
  DE: { id: 'country-de', isoCode: 'DE', slug: 'germany', name: 'Германия', etgRegionId: 3456 },
} as const

const cities = {
  MOW: {
    id: 'city-mow',
    slug: 'moscow',
    name: 'Москва',
    iataCode: 'MOW',
    etgRegionId: 5001,
    country: countries.RU,
  },
  AER: {
    id: 'city-aer',
    slug: 'sochi',
    name: 'Сочи',
    iataCode: 'AER',
    etgRegionId: 5010,
    country: countries.RU,
  },
  LED: {
    id: 'city-led',
    slug: 'saint-petersburg',
    name: 'Санкт-Петербург',
    iataCode: 'LED',
    etgRegionId: 5002,
    country: countries.RU,
  },
  CDG: {
    id: 'city-cdg',
    slug: 'paris',
    name: 'Париж',
    iataCode: 'CDG',
    etgRegionId: 6001,
    country: countries.FR,
  },
} as const

const cityDocsByCountryId: Record<string, Array<(typeof cities)[keyof typeof cities]>> = {
  'country-ru': [cities.MOW, cities.AER, cities.LED],
  'country-fr': [cities.CDG],
  'country-de': [],
}

type EtgRegionFixture = {
  etgRegionId: number
  type: string
  countryCode: string
  displayName: string
  name: { ru: string; en: string }
  countryName: { ru: string; en: string }
  iata?: string
  hids?: number[]
}

const etgRegions: EtgRegionFixture[] = [
  {
    etgRegionId: 1234,
    type: 'country',
    countryCode: 'RU',
    displayName: 'Россия',
    name: { ru: 'Россия', en: 'Russia' },
    countryName: { ru: 'Россия', en: 'Russia' },
  },
  {
    etgRegionId: 2345,
    type: 'Country',
    countryCode: 'FR',
    displayName: 'Франция',
    name: { ru: 'Франция', en: 'France' },
    countryName: { ru: 'Франция', en: 'France' },
  },
  {
    etgRegionId: 5001,
    type: 'city',
    countryCode: 'RU',
    iata: 'MOW',
    displayName: 'Москва',
    name: { ru: 'Москва', en: 'Moscow' },
    countryName: { ru: 'Россия', en: 'Russia' },
    hids: [9103, 9201],
  },
  {
    etgRegionId: 5002,
    type: 'city',
    countryCode: 'RU',
    iata: 'LED',
    displayName: 'Санкт-Петербург',
    name: { ru: 'Санкт-Петербург', en: 'Saint Petersburg' },
    countryName: { ru: 'Россия', en: 'Russia' },
    hids: [9102, 9202, 9203, 9204],
  },
  {
    etgRegionId: 5010,
    type: 'city',
    countryCode: 'RU',
    iata: 'AER',
    displayName: 'Сочи',
    name: { ru: 'Сочи', en: 'Sochi' },
    countryName: { ru: 'Россия', en: 'Russia' },
    hids: [9003, 9004, 9101, 9402],
  },
  {
    etgRegionId: 5011,
    type: 'railway_station',
    countryCode: 'RU',
    iata: 'AER',
    displayName: 'Сочи вокзал',
    name: { ru: 'Сочи вокзал', en: 'Sochi station' },
    countryName: { ru: 'Россия', en: 'Russia' },
    hids: [],
  },
  {
    etgRegionId: 6001,
    type: 'city',
    countryCode: 'FR',
    iata: 'CDG',
    displayName: 'Париж',
    name: { ru: 'Париж', en: 'Paris' },
    countryName: { ru: 'Франция', en: 'France' },
    hids: [],
  },
] as const

const baseMockFindImplementation = async (args: any): Promise<{ docs: any[] }> => {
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
          reviews: [
            {
              author: 'Иван',
              reviewPlus: 'Отличный отель!',
              reviewMinus: 'Шумоизоляция слабая',
              created: '2024-01-10',
            },
          ],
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

  if (collection === 'etg-regions') {
    const iataCodes: string[] = where?.iata?.in || []
    if (iataCodes.length > 0) {
      return {
        docs: etgRegions.filter(
          (region) => region.iata && iataCodes.includes(region.iata),
        ),
      }
    }

    const regionIds: number[] = where?.etgRegionId?.in || []
    if (regionIds.length > 0) {
      return {
        docs: etgRegions.filter((region) => regionIds.includes(region.etgRegionId)),
      }
    }

    const andClauses: any[] = where?.and || []
    const countryCodeEquals = andClauses.find((clause) => clause?.countryCode?.equals)?.countryCode?.equals
    if (countryCodeEquals) {
      return {
        docs: etgRegions.filter(
          (region) =>
            region.countryCode === countryCodeEquals &&
            region.type.toLowerCase() === 'country',
        ),
      }
    }

    const countryCodesIn: string[] =
      andClauses.find((clause) => Array.isArray(clause?.countryCode?.in))?.countryCode?.in || []
    if (countryCodesIn.length > 0) {
      return {
        docs: etgRegions.filter(
          (region) =>
            countryCodesIn.includes(region.countryCode) &&
            region.type.toLowerCase() === 'country',
        ),
      }
    }

    return { docs: [] }
  }

  return { docs: [] }
}

const mockFind = vi.fn(baseMockFindImplementation)

function makeEtgRegionsCursor(docs: EtgRegionFixture[]) {
  return {
    limit(limit: number) {
      return {
        toArray: async () => docs.slice(0, limit),
      }
    },
    toArray: async () => docs,
  }
}

const mockEtgRegionsCollectionFind = vi.fn((query: any) => {
  const countryCodeEquals = typeof query?.countryCode === 'string' ? query.countryCode : null
  const countryCodesIn: string[] = query?.countryCode?.$in || []
  const allowedTypes: string[] = query?.type?.$in || []
  const excludedType = query?.type?.$ne
  const hotelIdsIn: number[] = query?.hids?.$in || []

  let docs = etgRegions.slice()

  if (countryCodeEquals) {
    docs = docs.filter((region) => region.countryCode === countryCodeEquals)
  }

  if (countryCodesIn.length > 0) {
    docs = docs.filter((region) => countryCodesIn.includes(region.countryCode))
  }

  if (allowedTypes.length > 0) {
    docs = docs.filter((region) => allowedTypes.includes(region.type))
  }

  if (excludedType) {
    docs = docs.filter((region) => region.type !== excludedType)
  }

  if (hotelIdsIn.length > 0) {
    docs = docs.filter((region) => (region.hids || []).some((hid) => hotelIdsIn.includes(hid)))
  }

  return makeEtgRegionsCursor(docs)
})

vi.mock('payload', () => ({
  getPayload: async () => ({
    find: mockFind,
    findGlobal: mockFindGlobal,
    db: { collections: { 'etg-regions': { find: mockEtgRegionsCollectionFind } } },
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
    return [buildSerpResult(9003, { stars: 5, price: 7500, matchHash: 'hash-aer-1', bookHash: 'book-aer-1' })]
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
    DumpDownloader: vi.fn(function (this: any) {
      this.downloadRegions = (...args: any[]) => (mockDownloadRegions as any)(...args)
    }),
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
              etgRegionId: hotelRegionByHid[result.hid] ?? null,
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

const mockGetCityDirections = vi.fn(async (): Promise<any> => ({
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
  const originalHotelsDemoData = process.env.HOTELS_DEMO_DATA

  beforeEach(async () => {
    vi.clearAllMocks()
    process.env.HOTELS_DEMO_DATA = 'false'
    const { cacheManager } = await import('@/integrations/travelpayouts/core/cache-manager')
    ;(cacheManager as any).memoryCache.clear()

    mockFindGlobal.mockResolvedValue({ id: 'global-hotels-page', title: 'Hotels' } as any)
    mockFind.mockImplementation(baseMockFindImplementation)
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
        return [buildSerpResult(9003, { stars: 5, price: 7500, matchHash: 'hash-aer-1', bookHash: 'book-aer-1' })]
      }

      return []
    })
    mockDownloadRegions.mockImplementation(async function* () {
      yield {
        id: 1234,
        type: 'Country',
        country_code: 'RU',
        name: { ru: 'Россия', en: 'Russia' },
        country_name: { ru: 'Россия', en: 'Russia' },
      }
    })
  })

  afterAll(() => {
    if (originalHotelsDemoData === undefined) {
      delete process.env.HOTELS_DEMO_DATA
      return
    }

    process.env.HOTELS_DEMO_DATA = originalHotelsDemoData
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
        slug: 'aer',
        name: 'Сочи',
        iataCode: 'AER',
        etgRegionId: 5010,
        countryCode: 'RU',
      },
    ])
    expect(body.data.discoverCountry.cities.map((city: any) => city.iataCode)).not.toContain('LED')
  })

  it('bestHotelDestinations returns countries from popular direction cities across countries', async () => {
    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)
    const body = await res.json()

    expect(body.data.bestHotelDestinations).toHaveLength(2)
    expect(body.data.bestHotelDestinations.map((country: any) => country.isoCode)).toEqual(['RU', 'FR'])
    expect(body.data.bestHotelDestinations[0].cities.map((city: any) => city.iataCode)).toEqual(['AER'])
    expect(body.data.bestHotelDestinations[1].cities.map((city: any) => city.iataCode)).toEqual(['CDG'])
  })

  it('bestHotelDestinations ignores unmapped directions and keeps mapped countries', async () => {
    mockGetCityDirections.mockResolvedValueOnce({
      success: true,
      data: {
        AER: { origin: 'MOW', destination: 'AER', airline: 'U6', price: 100 },
        ZZZ: { origin: 'MOW', destination: 'ZZZ', airline: 'XX', price: 999 },
      },
      currency: 'rub',
      error: null,
    } as any)

    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data.discoverCountry.cities.map((city: any) => city.iataCode)).toEqual(['AER'])
    expect(body.data.bestHotelDestinations.map((country: any) => country.isoCode)).toEqual(['RU'])
    expect(body.data.bestHotelDestinations[0].cities.map((city: any) => city.iataCode)).toEqual(['AER'])
  })

  it('returns upstream error when popular directions cannot be loaded', async () => {
    mockGetCityDirections.mockResolvedValueOnce({
      success: false,
      data: null,
      currency: 'rub',
      error: { code: 'UPSTREAM', message: 'fail' },
    } as any)

    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)

    expect(res.status).toBe(502)
    const body = await res.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('UPSTREAM_ERROR')
  })

  it('popularHotelsByCity builds city groups from per-city ETG region SERP results', async () => {
    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)
    const body = await res.json()

    expect(mockSearchByRegion).toHaveBeenCalledWith(
      expect.objectContaining({ region_id: 5010, hotels_limit: 100 }),
    )
    expect(body.data.popularHotelsByCity.map((city: any) => city.iataCode)).toEqual(['AER'])
    expect(body.data.popularHotelsByCity[0].cityName).toBe('Сочи')
    expect(body.data.popularHotelsByCity[0].hotels[0]).toHaveProperty('hid')
    expect(body.data.popularHotelsByCity[0].hotels[0]).not.toHaveProperty('slug')
  })

  it('popularHotelsByCity sorts hotels locally by rating desc and keeps unrated hotels after rated ones', async () => {
    hotelReviewMetaByHid[9301] = { averageRating: null, reviewCount: 12 }
    hotelRegionByHid[9301] = 5010
    hotelIdByHid[9301] = 'hotel-unrated-cheap'
    hotelNameByHid[9301] = 'Hotel Unrated Cheap'

    mockSearchByRegion.mockResolvedValueOnce([
      buildSerpResult(9203, { price: 8200 }),
      buildSerpResult(9102, { price: 7900 }),
      buildSerpResult(9301, { price: 5000 }),
      buildSerpResult(9101, { price: 9600, stars: 5 }),
    ])

    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data.popularHotelsByCity.flatMap((group: any) => group.hotels).map((hotel: any) => hotel.hid)).toEqual([
      9101,
      9102,
      9301,
      9203,
    ])
  })

  it('popularHotelsByCity aggregates locally sorted hotels from multiple popular cities in the same country', async () => {
    mockGetCityDirections.mockResolvedValueOnce({
      success: true,
      data: {
        AER: { origin: 'MOW', destination: 'AER', airline: 'U6', price: 100 },
        LED: { origin: 'MOW', destination: 'LED', airline: 'DP', price: 120 },
      },
      currency: 'rub',
      error: null,
    })
    mockSearchByRegion.mockImplementation(async ({ region_id }: { region_id: number }) => {
      if (region_id === 5010) return [buildSerpResult(9003, { stars: 5, price: 7500 })]
      if (region_id === 5002) return [buildSerpResult(9102, { price: 7900 })]
      return []
    })

    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(mockSearchByRegion).toHaveBeenCalledTimes(2)
    expect(body.data.popularHotelsByCity.map((group: any) => group.iataCode)).toEqual(['AER', 'LED'])
    expect(body.data.bestHotelDestinations.map((country: any) => country.isoCode)).toEqual(['RU'])
    expect(body.data.bestHotelDestinations[0].cities.map((city: any) => city.iataCode)).toEqual(['AER', 'LED'])
  })

  it('popularHotelsByCity requests up to 100 hotels per city and trims to top 10 after sorting', async () => {
    const serpResults = Array.from({ length: 12 }, (_, index) => {
      const hid = 9301 + index
      hotelReviewMetaByHid[hid] = {
        averageRating: Number((10 - index / 10).toFixed(1)),
        reviewCount: 100 + index,
      }
      hotelRegionByHid[hid] = 5010
      hotelIdByHid[hid] = `hotel-${hid}`
      hotelNameByHid[hid] = `Hotel ${hid}`

      return buildSerpResult(hid, {
        price: 6000 + index,
        matchHash: `hash-aer-${hid}`,
        bookHash: `book-aer-${hid}`,
      })
    })
    mockSearchByRegion.mockResolvedValueOnce(serpResults)

    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)
    const body = await res.json()
    const hotelIds = body.data.popularHotelsByCity.flatMap((group: any) => group.hotels).map((hotel: any) => hotel.hid)

    expect(res.status).toBe(200)
    expect(mockSearchByRegion).toHaveBeenCalledWith(
      expect.objectContaining({ region_id: 5010, hotels_limit: 100 }),
    )
    expect(hotelIds).toHaveLength(10)
    expect(hotelIds).toEqual([9301, 9302, 9303, 9304, 9305, 9306, 9307, 9308, 9309, 9310])
  })

  it('does not cache empty shared SERP results across identical requests', async () => {
    mockSearchByRegion
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([buildSerpResult(9003, { stars: 5, price: 7500 })])

    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const firstRes = await GET(req)
    const firstBody = await firstRes.json()

    expect(firstRes.status).toBe(404)
    expect(firstBody.success).toBe(false)
    expect(firstBody.data.popularHotelsByCity).toEqual([])

    const secondRes = await GET(req)
    const secondBody = await secondRes.json()

    expect(secondRes.status).toBe(200)
    expect(secondBody.success).toBe(true)
    expect(secondBody.data.popularHotelsByCity[0].hotels.map((hotel: any) => hotel.hid)).toEqual([9003])
    expect(mockSearchByRegion).toHaveBeenCalledTimes(2)
  })

  it('reviewTitle maps averageRating correctly', async () => {
    const { reviewTitle } = await import('@/app/api/v1/hotels/page/review-title')

    expect(reviewTitle(9.5)).toBe('Превосходно')
    expect(reviewTitle(8)).toBe('Очень хорошо')
    expect(reviewTitle(7)).toBe('Хорошо')
    expect(reviewTitle(6)).toBe('Неплохо')
    expect(reviewTitle(5.9)).toBe('Удовлетворительно')
    expect(reviewTitle(null)).toBeNull()
  })

  it('hotelReviews returns hid-based reviews from shared SERP without hotelSlug', async () => {
    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)
    const body = await res.json()

    expect(body.data.hotelReviews).toEqual([
      {
        hid: 9003,
        hotelName: 'Sochi Beach Resort',
        author: 'Иван',
        rating: 8.5,
        text: 'Отличный отель! Шумоизоляция слабая',
        date: '2024-01-10',
      },
    ])
  })

  it('hotelReviews returns demo reviews when HOTELS_DEMO_DATA is enabled and shared hotels have no reviews', async () => {
    process.env.HOTELS_DEMO_DATA = 'True'
    mockFind.mockImplementation(async (args: any): Promise<{ docs: any[] }> => {
      if (args?.collection !== 'etg-reviews') {
        return baseMockFindImplementation(args)
      }

      if (args?.where?.hid?.in != null) {
        return { docs: [] }
      }

      return {
        docs: [
          {
            hid: 9991,
            hotelName: 'Demo Hotel Alpha',
            averageRating: 9.3,
            reviews: [
              {
                author: 'Мария',
                reviewPlus: 'Очень уютно',
                reviewMinus: 'Завтрак мог быть лучше',
                created: '2024-02-01',
              },
            ],
          },
          {
            hid: 9992,
            hotelName: 'Demo Hotel Beta',
            averageRating: 8.8,
            reviews: [
              {
                author: 'Олег',
                reviewPlus: 'Чисто и удобно',
                reviewMinus: null,
                created: '2024-02-02',
              },
            ],
          },
        ],
      }
    })

    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data.hotelReviews).toEqual([
      {
        hid: 9992,
        hotelName: 'Demo Hotel Beta',
        author: 'Олег',
        rating: 8.8,
        text: 'Чисто и удобно',
        date: '2024-02-02',
      },
      {
        hid: 9991,
        hotelName: 'Demo Hotel Alpha',
        author: 'Мария',
        rating: 9.3,
        text: 'Очень уютно Завтрак мог быть лучше',
        date: '2024-02-01',
      },
    ])
  })

  it('hotelReviews stays empty when HOTELS_DEMO_DATA is disabled and shared hotels have no reviews', async () => {
    process.env.HOTELS_DEMO_DATA = 'false'
    mockFind.mockImplementation(async (args: any): Promise<{ docs: any[] }> => {
      if (args?.collection !== 'etg-reviews') {
        return baseMockFindImplementation(args)
      }

      return { docs: [] }
    })

    const { GET } = await import('@/app/api/v1/hotels/page/route')
    const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
    const res = await GET(req)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data.hotelReviews).toEqual([])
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
