import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { HotelPageResult } from '@/integrations/etg/providers/hotel/types'

// ---------------------------------------------------------------------------
// Mock data helpers
// ---------------------------------------------------------------------------

const mockRate = (overrides: Partial<{
  roomName: string
  bookHash: string
  price: number
  currency: string
}> = {}) => ({
  roomName: overrides.roomName ?? 'Standard Room',
  boardType: 'ro',
  price: overrides.price ?? 200,
  currency: overrides.currency ?? 'USD',
  taxesIncluded: true,
  cancellationPolicy: 'refundable' as const,
  freeCancellationBefore: '2026-05-30T00:00:00Z',
  matchHash: 'match_abc',
  bookHash: overrides.bookHash ?? 'book_abc123',
})

const mockHpResult = (overrides: Partial<HotelPageResult> = {}): HotelPageResult => ({
  hid: '789',
  rates: [mockRate()],
  soldOut: false,
  ...overrides,
})

const mockCmsHotel = (overrides: Partial<{
  hid: number
  name: string
  starRating: number
  imagesExt: Array<{ url?: string }>
  etgRegionId: number
  address: string
  kind: string
  checkInTime: string
  checkOutTime: string
  latitude: number
  longitude: number
  amenityGroups: unknown[]
  descriptionStruct: unknown[]
  roomGroups: unknown[]
}> = {}) => ({
  hid: overrides.hid ?? 789,
  name: overrides.name ?? 'Grand Palace Hotel',
  starRating: overrides.starRating ?? 5,
  imagesExt: overrides.imagesExt ?? [{ url: 'https://img.example.com/{size}/hotel.jpg' }],
  etgRegionId: overrides.etgRegionId ?? 99001,
  address: overrides.address ?? 'Test Address 1',
  kind: overrides.kind ?? 'hotel',
  checkInTime: overrides.checkInTime ?? '14:00',
  checkOutTime: overrides.checkOutTime ?? '12:00',
  latitude: overrides.latitude ?? 55.7558,
  longitude: overrides.longitude ?? 37.6173,
  amenityGroups: overrides.amenityGroups ?? [],
  descriptionStruct: overrides.descriptionStruct ?? [],
  roomGroups: overrides.roomGroups ?? [],
})

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

// getHotelPage mock — can be overridden per-test
const mockGetHotelPage = vi.fn(async (): Promise<HotelPageResult> => mockHpResult())

vi.mock('@/integrations/etg', () => ({
  hotelProvider: {
    getHotelPage: mockGetHotelPage,
  },
}))

// Payload mock — supports etg-hotels and cities collections
vi.mock('payload', () => {
  const find = (args: any) => {
    const { collection, where } = args

    if (collection === 'etg-hotels') {
      const hidVal = where?.hid?.equals
      if (hidVal === 789) {
        return Promise.resolve({ docs: [mockCmsHotel()] })
      }
      return Promise.resolve({ docs: [] })
    }

    if (collection === 'cities') {
      const regionId = where?.etgRegionId?.equals
      if (regionId === 99001) {
        return Promise.resolve({ docs: [{ iataCode: 'MOW' }] })
      }
      return Promise.resolve({ docs: [] })
    }

    if (collection === 'etg-reviews') {
      const hidVal = where?.hid?.equals
      if (hidVal === 789) {
        return Promise.resolve({ docs: [{ hid: 789, reviews: [], reviewCount: 0, averageRating: 0 }] })
      }
      return Promise.resolve({ docs: [] })
    }

    if (collection === 'etg-poi') {
      const hidVal = where?.hid?.equals
      if (hidVal === 789) {
        return Promise.resolve({ docs: [{ hid: 789, pois: [] }] })
      }
      return Promise.resolve({ docs: [] })
    }

    return Promise.resolve({ docs: [] })
  }

  return {
    getPayload: async () => ({
      find,
      config: { localization: { locales: [{ code: 'ru' }, { code: 'en' }] } },
    }),
  }
})

vi.mock('@payload-config', () => ({ default: {} }))

// Affiliate marker
vi.mock('@/integrations/etg/config', () => ({
  getAffiliateMarker: () => 'test_partner',
}))

// ---------------------------------------------------------------------------
// Helper to build a POST NextRequest-like object
// ---------------------------------------------------------------------------

function makePostRequest(hid: string, body: Record<string, unknown> = {}) {
  const bodyStr = JSON.stringify(body)
  return {
    json: async () => JSON.parse(bodyStr),
  } as any
}

function makeContext(hid: string) {
  return {
    params: Promise.resolve({ hid }),
  }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('POST /api/v1/hotels/[hid]/page (int)', () => {
  beforeEach(() => {
    vi.resetModules()
    mockGetHotelPage.mockImplementation(async () => mockHpResult())
  })

  // --- 400: missing required body fields ---

  it('returns 400 when checkin is missing', async () => {
    const { POST } = await import('@/app/api/v1/hotels/[hid]/page/route')
    const res = await POST(
      makePostRequest('789', { checkout: '2026-06-03', adults: 2 }),
      makeContext('789'),
    )
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('MISSING_PARAMS')
    expect(body.error.message).toContain('checkin')
  })

  it('returns 400 when checkout is missing', async () => {
    const { POST } = await import('@/app/api/v1/hotels/[hid]/page/route')
    const res = await POST(
      makePostRequest('789', { checkin: '2026-06-01', adults: 2 }),
      makeContext('789'),
    )
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('MISSING_PARAMS')
    expect(body.error.message).toContain('checkout')
  })

  it('returns 400 when adults is missing', async () => {
    const { POST } = await import('@/app/api/v1/hotels/[hid]/page/route')
    const res = await POST(
      makePostRequest('789', { checkin: '2026-06-01', checkout: '2026-06-03' }),
      makeContext('789'),
    )
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('MISSING_PARAMS')
    expect(body.error.message).toContain('adults')
  })

  it('returns 400 when body is invalid JSON', async () => {
    const { POST } = await import('@/app/api/v1/hotels/[hid]/page/route')
    const badRequest = {
      json: async () => { throw new SyntaxError('Unexpected token') },
    } as any
    const res = await POST(badRequest, makeContext('789'))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('INVALID_JSON')
  })

  // --- 404: hotel not in CMS ---

  it('returns 404 when hid is not found in etg-hotels', async () => {
    const { POST } = await import('@/app/api/v1/hotels/[hid]/page/route')
    const res = await POST(
      makePostRequest('999999', { checkin: '2026-06-01', checkout: '2026-06-03', adults: 2 }),
      makeContext('999999'),
    )
    expect(res.status).toBe(404)
    const body = await res.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('NOT_FOUND')
  })

  it('returns 404 when hid is non-numeric', async () => {
    const { POST } = await import('@/app/api/v1/hotels/[hid]/page/route')
    const res = await POST(
      makePostRequest('not-a-number', { checkin: '2026-06-01', checkout: '2026-06-03', adults: 2 }),
      makeContext('not-a-number'),
    )
    expect(res.status).toBe(404)
    const body = await res.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('NOT_FOUND')
  })

  // --- 200: happy path ---

  it('returns 200 with correct response shape', async () => {
    const { POST } = await import('@/app/api/v1/hotels/[hid]/page/route')
    const res = await POST(
      makePostRequest('789', { checkin: '2026-06-01', checkout: '2026-06-03', adults: 2 }),
      makeContext('789'),
    )
    expect(res.status).toBe(200)
    const body = await res.json()

    expect(body.success).toBe(true)
    expect(body.meta).toMatchObject({
      hid: '789',
      checkin: '2026-06-01',
      checkout: '2026-06-03',
      adults: 2,
    })

    // Hotel shape
    expect(body.data).toMatchObject({
      hid: '789',
      name: 'Grand Palace Hotel',
      starRating: 5,
    })
    expect(typeof body.data.primaryPhoto).toBe('string')
    expect(body.data.primaryPhoto).not.toContain('{size}')

    // Rates shape
    expect(Array.isArray(body.data.rates)).toBe(true)
    expect(body.data.rates.length).toBeGreaterThan(0)
    const rate = body.data.rates[0]
    expect(rate).toHaveProperty('roomName')
    expect(rate).toHaveProperty('price')
    expect(rate).toHaveProperty('currency')
    expect(rate).toHaveProperty('bookHash')
    expect(rate).toHaveProperty('isPackage')
    expect(rate.isPackage).toBe(false)

    // Affiliate URL
    expect(typeof body.data.affiliateUrl).toBe('string')
    expect(body.data.affiliateUrl).toContain('ostrovok.ru')
    expect(body.data.affiliateUrl).toContain('789')

    // bookHash
    expect(body.data.bookHash).toBe('book_abc123')

    // soldOut
    expect(body.data.soldOut).toBe(false)
  })

  it('sets Cache-Control s-maxage=600 on successful response', async () => {
    const { POST } = await import('@/app/api/v1/hotels/[hid]/page/route')
    const res = await POST(
      makePostRequest('789', { checkin: '2026-06-01', checkout: '2026-06-03', adults: 2 }),
      makeContext('789'),
    )
    expect(res.status).toBe(200)
    const cacheControl = res.headers.get('Cache-Control')
    expect(cacheControl).toContain('s-maxage=600')
  })

  // --- {size} template replaced in primaryPhoto ---

  it('replaces {size} placeholder in primaryPhoto', async () => {
    const { POST } = await import('@/app/api/v1/hotels/[hid]/page/route')
    const res = await POST(
      makePostRequest('789', { checkin: '2026-06-01', checkout: '2026-06-03', adults: 2 }),
      makeContext('789'),
    )
    const body = await res.json()
    expect(body.data.primaryPhoto).toContain('240x240')
    expect(body.data.primaryPhoto).not.toContain('{size}')
  })

  // --- soldOut ---

  it('returns soldOut=true and empty rates when ETG has no availability', async () => {
    mockGetHotelPage.mockResolvedValueOnce(mockHpResult({ rates: [], soldOut: true }))

    const { POST } = await import('@/app/api/v1/hotels/[hid]/page/route')
    const res = await POST(
      makePostRequest('789', { checkin: '2026-06-01', checkout: '2026-06-03', adults: 2 }),
      makeContext('789'),
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.data.soldOut).toBe(true)
    expect(body.data.rates).toHaveLength(0)
    expect(body.data.bookHash).toBeNull()
  })

  // --- bookHash: cheapest rate selected ---

  it('selects cheapest rate bookHash when multiple rates', async () => {
    mockGetHotelPage.mockResolvedValueOnce(
      mockHpResult({
        rates: [
          mockRate({ price: 350, bookHash: 'book_expensive' }),
          mockRate({ price: 150, bookHash: 'book_cheap' }),
          mockRate({ price: 250, bookHash: 'book_mid' }),
        ],
      }),
    )

    const { POST } = await import('@/app/api/v1/hotels/[hid]/page/route')
    const res = await POST(
      makePostRequest('789', { checkin: '2026-06-01', checkout: '2026-06-03', adults: 2 }),
      makeContext('789'),
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.data.bookHash).toBe('book_cheap')
    expect(body.data.rates).toHaveLength(3)
  })

  // --- isPackage: all HP rates are false ---

  it('marks all rates as isPackage=false (HP rates are never packages)', async () => {
    mockGetHotelPage.mockResolvedValueOnce(
      mockHpResult({
        rates: [
          mockRate({ bookHash: 'book_1' }),
          mockRate({ bookHash: 'book_2' }),
        ],
      }),
    )

    const { POST } = await import('@/app/api/v1/hotels/[hid]/page/route')
    const res = await POST(
      makePostRequest('789', { checkin: '2026-06-01', checkout: '2026-06-03', adults: 2 }),
      makeContext('789'),
    )
    const body = await res.json()
    expect(body.data.rates.every((r: any) => r.isPackage === false)).toBe(true)
  })

  // --- partner_extra uses cityCode when available ---

  it('includes city-based partner_extra in affiliate URL when city found', async () => {
    const { POST } = await import('@/app/api/v1/hotels/[hid]/page/route')
    const res = await POST(
      makePostRequest('789', { checkin: '2026-06-01', checkout: '2026-06-03', adults: 2 }),
      makeContext('789'),
    )
    const body = await res.json()
    // City 99001 → iataCode 'MOW' → partner_extra=hp_MOW
    expect(body.data.affiliateUrl).toContain('hp_MOW')
  })

  // --- 500: upstream ETG error propagated ---

  it('returns 500 when hotelProvider.getHotelPage throws', async () => {
    mockGetHotelPage.mockRejectedValueOnce(new Error('ETG upstream timeout'))

    const { POST } = await import('@/app/api/v1/hotels/[hid]/page/route')
    const res = await POST(
      makePostRequest('789', { checkin: '2026-06-01', checkout: '2026-06-03', adults: 2 }),
      makeContext('789'),
    )
    expect(res.status).toBe(500)
    const body = await res.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('INTERNAL_ERROR')
    expect(body.error.message).toContain('ETG upstream timeout')
  })

  // --- meta fields reflected correctly ---

  it('reflects currency and locale in meta', async () => {
    const { POST } = await import('@/app/api/v1/hotels/[hid]/page/route')
    const res = await POST(
      makePostRequest('789', {
        checkin: '2026-06-01',
        checkout: '2026-06-03',
        adults: 1,
        currency: 'RUB',
        locale: 'en',
      }),
      makeContext('789'),
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.meta.currency).toBe('RUB')
    expect(body.meta.locale).toBe('en')
  })

  // =========================================================================
  // book_hash / package policy — explicit regression guards
  // =========================================================================

  describe('book_hash / package policy', () => {
    it('preserves book_hash from ETG response in API output rates', async () => {
      mockGetHotelPage.mockResolvedValueOnce(
        mockHpResult({
          rates: [
            mockRate({ price: 100, bookHash: 'bh_aaa' }),
            mockRate({ price: 200, bookHash: 'bh_bbb' }),
          ],
        }),
      )

      const { POST } = await import('@/app/api/v1/hotels/[hid]/page/route')
      const res = await POST(
        makePostRequest('789', { checkin: '2026-06-01', checkout: '2026-06-03', adults: 2 }),
        makeContext('789'),
      )
      expect(res.status).toBe(200)
      const body = await res.json()

      // Each rate preserves its original bookHash
      expect(body.data.rates[0].bookHash).toBe('bh_aaa')
      expect(body.data.rates[1].bookHash).toBe('bh_bbb')

      // Top-level bookHash matches the cheapest rate
      expect(body.data.bookHash).toBe('bh_aaa')
    })

    it('returns null bookHash when no rates have bookHash', async () => {
      mockGetHotelPage.mockResolvedValueOnce(
        mockHpResult({
          rates: [
            mockRate({ price: 100, bookHash: '' }),
            mockRate({ price: 200, bookHash: '' }),
          ],
        }),
      )

      const { POST } = await import('@/app/api/v1/hotels/[hid]/page/route')
      const res = await POST(
        makePostRequest('789', { checkin: '2026-06-01', checkout: '2026-06-03', adults: 2 }),
        makeContext('789'),
      )
      expect(res.status).toBe(200)
      const body = await res.json()

      expect(body.data.bookHash).toBeNull()
    })

    it('enforces isPackage=false policy on all hotel page rates', async () => {
      mockGetHotelPage.mockResolvedValueOnce(
        mockHpResult({
          rates: [
            mockRate({ price: 100, bookHash: 'bh_1' }),
            mockRate({ price: 200, bookHash: 'bh_2' }),
            mockRate({ price: 300, bookHash: 'bh_3' }),
          ],
        }),
      )

      const { POST } = await import('@/app/api/v1/hotels/[hid]/page/route')
      const res = await POST(
        makePostRequest('789', { checkin: '2026-06-01', checkout: '2026-06-03', adults: 2 }),
        makeContext('789'),
      )
      const body = await res.json()

      // Regression guard: every HP rate must be non-package
      expect(body.data.rates).toHaveLength(3)
      for (const rate of body.data.rates) {
        expect(rate.isPackage).toBe(false)
      }
    })

    it('preserves full response contract when hotel is sold out', async () => {
      mockGetHotelPage.mockResolvedValueOnce(
        mockHpResult({ rates: [], soldOut: true }),
      )

      const { POST } = await import('@/app/api/v1/hotels/[hid]/page/route')
      const res = await POST(
        makePostRequest('789', { checkin: '2026-06-01', checkout: '2026-06-03', adults: 2 }),
        makeContext('789'),
      )
      expect(res.status).toBe(200)
      const body = await res.json()

      // Sold-out flags
      expect(body.data.soldOut).toBe(true)

      // rates must be an empty array — not undefined, not null
      expect(body.data.rates).toEqual([])

      // bookHash must be null when sold out
      expect(body.data.bookHash).toBeNull()

      // affiliate URL still present and valid
      expect(typeof body.data.affiliateUrl).toBe('string')
      expect(body.data.affiliateUrl).toContain('ostrovok.ru')

      // Hotel static data still intact
      expect(body.data.name).toBe('Grand Palace Hotel')
      expect(body.data.starRating).toBe(5)
      expect(typeof body.data.primaryPhoto).toBe('string')
    })

    it('falls back to default locale for invalid locale values', async () => {
      const { POST } = await import('@/app/api/v1/hotels/[hid]/page/route')
      const res = await POST(
        makePostRequest('789', {
          checkin: '2026-06-01',
          checkout: '2026-06-03',
          adults: 2,
          locale: 'xx',
        }),
        makeContext('789'),
      )

      // Invalid locale must not cause a 400 — it falls back gracefully
      expect(res.status).toBe(200)
      const body = await res.json()
      expect(body.meta.locale).toBe('ru')
    })
  })
})
