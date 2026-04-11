import { describe, it, expect, vi, beforeEach } from 'vitest'

// ---------------------------------------------------------------------------
// Mocks — hotelProvider
// ---------------------------------------------------------------------------

vi.mock('@/integrations/etg', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>
  return {
    ...actual,
    hotelProvider: {
      searchByRegion: vi.fn(async () => [
        {
          hid: 12345,
          name: 'Test Hotel',
          stars: 4,
          price: 150,
          currency: 'USD',
          matchHash: 'abc123',
          bookHash: 'bh_test',
          isPackage: false,
        },
        {
          hid: 67890,
          name: 'Package Hotel',
          stars: 5,
          price: 300,
          currency: 'USD',
          matchHash: 'pkg_hash',
          bookHash: 'bh_pkg',
          isPackage: true,
        },
      ]),
      searchByHotelIds: vi.fn(async () => [
        {
          hid: 12345,
          name: 'Test Hotel',
          stars: 4,
          price: 150,
          currency: 'USD',
          matchHash: 'abc123',
          bookHash: 'bh_test',
          isPackage: false,
        },
      ]),
    },
  }
})

// ---------------------------------------------------------------------------
// Mocks — Payload (CMS collections)
// ---------------------------------------------------------------------------

vi.mock('payload', () => {
  const find = (args: { collection: string; where?: Record<string, unknown>; limit?: number; locale?: string }) => {
    const { collection, where } = args

    if (collection === 'cities') {
      const iataCode = (where?.iataCode as Record<string, unknown>)?.equals
      if (iataCode === 'MSK') {
        return Promise.resolve({ docs: [{ iataCode: 'MSK', etgRegionId: 12345 }] })
      }
      return Promise.resolve({ docs: [] })
    }

    if (collection === 'etg-hotels') {
      const hids: number[] = (where?.hid as Record<string, unknown>)?.in as number[] || []
      const docs = []
      if (hids.includes(12345)) {
        docs.push({
          hid: 12345,
          name: 'Test Hotel CMS',
          starRating: 4,
          imagesExt: [{ url: 'https://img.example.com/{size}/hotel.jpg' }],
          address: '123 Test St',
          kind: 'Hotel',
          latitude: 55.75,
          longitude: 37.62,
          amenityGroups: [
            { group_name: 'General', amenities: ['WiFi', 'Parking'] },
            { group_name: 'Room', amenities: ['TV', 'AC'] },
          ],
        })
      }
      if (hids.includes(67890)) {
        docs.push({
          hid: 67890,
          name: 'Package Hotel CMS',
          starRating: 5,
          imagesExt: [{ url: 'https://img.example.com/{size}/pkg.jpg' }],
          address: '456 Pkg Ave',
          kind: 'Resort',
          latitude: 43.58,
          longitude: 39.72,
          amenityGroups: [
            { group_name: 'General', amenities: ['WiFi'] },
            { group_name: 'Pool', amenities: ['Pool'] },
          ],
        })
      }
      return Promise.resolve({ docs })
    }

    if (collection === 'etg-reviews') {
      const hids: number[] = (where?.hid as Record<string, unknown>)?.in as number[] || []
      const docs = []
      if (hids.includes(12345)) {
        docs.push({ hid: 12345, averageRating: 8.5, reviewCount: 120 })
      }
      return Promise.resolve({ docs })
    }

    if (collection === 'etg-poi') {
      const hids: number[] = (where?.hid as Record<string, unknown>)?.in as number[] || []
      const docs = []
      if (hids.includes(12345)) {
        docs.push({
          hid: 12345,
          pois: [
            { poi_name: 'Red Square', poi_type: 'landmark', distance: 500 },
            { poi_name: 'Metro Station', poi_type: 'transport', distance: 200 },
          ],
        })
      }
      return Promise.resolve({ docs })
    }

    return Promise.resolve({ docs: [] })
  }

  return {
    getPayload: async () => ({ find }),
  }
})

vi.mock('@payload-config', () => ({ default: {} }))

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makePostRequest(url: string, body: unknown) {
  return {
    json: async () => body,
    nextUrl: new URL(url),
    headers: new Headers({ 'content-type': 'application/json' }),
  } as any
}

const VALID_BODY = {
  cityCode: 'MSK',
  checkin: '2026-06-01',
  checkout: '2026-06-03',
  guests: [{ adults: 2 }],
}

const VALID_BY_IDS_BODY = {
  hids: [12345, 67890],
  checkin: '2026-06-01',
  checkout: '2026-06-03',
  guests: [{ adults: 2 }],
}

// ---------------------------------------------------------------------------
// Tests — POST /api/v1/hotels/search
// ---------------------------------------------------------------------------

describe('POST /api/v1/hotels/search (int)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns 400 when body is not valid JSON', async () => {
    const { POST } = await import('@/app/api/v1/hotels/search/route')
    const req = {
      json: async () => { throw new Error('Invalid JSON') },
      nextUrl: new URL('http://localhost/api/v1/hotels/search'),
      headers: new Headers(),
    } as any
    const res = await POST(req)
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('INVALID_JSON')
  })

  it('returns 400 when required fields are missing', async () => {
    const { POST } = await import('@/app/api/v1/hotels/search/route')
    const req = makePostRequest('http://localhost/api/v1/hotels/search', {})
    const res = await POST(req)
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('VALIDATION_ERROR')
    expect(Array.isArray(body.error.errors)).toBe(true)
    expect(body.error.errors.length).toBeGreaterThan(0)
  })

  it('returns 404 when city is not found', async () => {
    const { POST } = await import('@/app/api/v1/hotels/search/route')
    const req = makePostRequest('http://localhost/api/v1/hotels/search', {
      ...VALID_BODY,
      cityCode: 'XXX',
    })
    const res = await POST(req)
    expect(res.status).toBe(404)
    const body = await res.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('NOT_FOUND')
  })

  it('returns 200 with correct response shape for valid params', async () => {
    const { POST } = await import('@/app/api/v1/hotels/search/route')
    const req = makePostRequest('http://localhost/api/v1/hotels/search', VALID_BODY)
    const res = await POST(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
    expect(body.meta).toMatchObject({
      cityCode: 'MSK',
      checkin: '2026-06-01',
      checkout: '2026-06-03',
      guests: 1,
    })
    expect(typeof body.meta.total).toBe('number')
    expect(typeof body.meta.regionId).toBe('number')
    expect(Array.isArray(body.data.hotels)).toBe(true)
    expect(typeof body.data.currency).toBe('string')
  })

  it('returns enriched hotel cards with reviews and POI', async () => {
    const { POST } = await import('@/app/api/v1/hotels/search/route')
    const req = makePostRequest('http://localhost/api/v1/hotels/search', VALID_BODY)
    const res = await POST(req)
    const body = await res.json()
    expect(body.data.hotels.length).toBe(2)

    // First hotel — fully enriched
    const card = body.data.hotels[0]
    expect(card.hid).toBe(12345)
    expect(card.hotel).toBeTruthy()
    expect(card.hotel.name).toBe('Test Hotel CMS')
    expect(card.hotel.starRating).toBe(4)
    expect(card.hotel.primaryPhoto).toContain('240x240')
    expect(card.hotel.address).toBe('123 Test St')
    expect(card.rate.price).toBe(150)
    expect(card.rate.currency).toBe('USD')
    expect(card.rate.matchHash).toBe('abc123')
    expect(card.rate.isPackage).toBe(false)
    expect(card.reviews.averageRating).toBe(8.5)
    expect(card.reviews.reviewCount).toBe(120)
    expect(card.pois.length).toBe(2)
    expect(card.pois[0].name).toBe('Red Square')
  })

  it('enforces package policy — hides price when isPackage=true', async () => {
    const { POST } = await import('@/app/api/v1/hotels/search/route')
    const req = makePostRequest('http://localhost/api/v1/hotels/search', VALID_BODY)
    const res = await POST(req)
    const body = await res.json()

    // Second hotel is a package rate
    const pkgCard = body.data.hotels[1]
    expect(pkgCard.hid).toBe(67890)
    expect(pkgCard.rate.isPackage).toBe(true)
    expect(pkgCard.rate.price).toBeNull()
    expect(pkgCard.rate.currency).toBeNull()
    // matchHash and bookHash should still be present
    expect(pkgCard.rate.matchHash).toBe('pkg_hash')
    expect(pkgCard.rate.bookHash).toBe('bh_pkg')
  })

  it('sets Cache-Control s-maxage=900 on successful response', async () => {
    const { POST } = await import('@/app/api/v1/hotels/search/route')
    const req = makePostRequest('http://localhost/api/v1/hotels/search', VALID_BODY)
    const res = await POST(req)
    expect(res.status).toBe(200)
    const cacheControl = res.headers.get('Cache-Control')
    expect(cacheControl).toContain('s-maxage=900')
  })

  // -------------------------------------------------------------------------
  // Amenities filter (Phase 9.5)
  // -------------------------------------------------------------------------

  describe('amenities filter (Phase 9.5)', () => {
    it('returns all hotels when no amenities filter is provided', async () => {
      const { POST } = await import('@/app/api/v1/hotels/search/route')
      const req = makePostRequest('http://localhost/api/v1/hotels/search', VALID_BODY)
      const res = await POST(req)
      const body = await res.json()
      expect(body.data.hotels.length).toBe(2)
      expect(body.meta.total).toBe(2)
    })

    it('filters hotels by single amenity (AND logic)', async () => {
      const { POST } = await import('@/app/api/v1/hotels/search/route')
      const req = makePostRequest('http://localhost/api/v1/hotels/search', {
        ...VALID_BODY,
        amenities: ['Parking'],
      })
      const res = await POST(req)
      const body = await res.json()
      expect(body.data.hotels.length).toBe(1)
      expect(body.data.hotels[0].hid).toBe(12345)
      expect(body.meta.total).toBe(1)
    })

    it('filters hotels by multiple amenities (AND logic — all must match)', async () => {
      const { POST } = await import('@/app/api/v1/hotels/search/route')
      const req = makePostRequest('http://localhost/api/v1/hotels/search', {
        ...VALID_BODY,
        amenities: ['WiFi', 'Pool'],
      })
      const res = await POST(req)
      const body = await res.json()
      expect(body.data.hotels.length).toBe(1)
      expect(body.data.hotels[0].hid).toBe(67890)
      expect(body.meta.total).toBe(1)
    })

    it('returns no hotels when no hotel matches all amenities', async () => {
      const { POST } = await import('@/app/api/v1/hotels/search/route')
      const req = makePostRequest('http://localhost/api/v1/hotels/search', {
        ...VALID_BODY,
        amenities: ['WiFi', 'Parking', 'Pool'],
      })
      const res = await POST(req)
      const body = await res.json()
      expect(body.data.hotels.length).toBe(0)
      expect(body.meta.total).toBe(0)
    })

    it('returns all hotels when amenities filter is an empty array', async () => {
      const { POST } = await import('@/app/api/v1/hotels/search/route')
      const req = makePostRequest('http://localhost/api/v1/hotels/search', {
        ...VALID_BODY,
        amenities: [],
      })
      const res = await POST(req)
      const body = await res.json()
      expect(body.data.hotels.length).toBe(2)
      expect(body.meta.total).toBe(2)
    })

    it('ignores non-string values in amenities array', async () => {
      const { POST } = await import('@/app/api/v1/hotels/search/route')
      const req = makePostRequest('http://localhost/api/v1/hotels/search', {
        ...VALID_BODY,
        amenities: ['WiFi', 123, null, ''],
      })
      const res = await POST(req)
      const body = await res.json()
      // Only 'WiFi' survives filtering — both hotels have WiFi
      expect(body.data.hotels.length).toBe(2)
      expect(body.meta.total).toBe(2)
    })

    it('enriched cards include amenities field', async () => {
      const { POST } = await import('@/app/api/v1/hotels/search/route')
      const req = makePostRequest('http://localhost/api/v1/hotels/search', VALID_BODY)
      const res = await POST(req)
      const body = await res.json()
      const card1 = body.data.hotels.find((h: { hid: number }) => h.hid === 12345)
      const card2 = body.data.hotels.find((h: { hid: number }) => h.hid === 67890)
      expect(Array.isArray(card1.hotel.amenities)).toBe(true)
      expect(card1.hotel.amenities).toEqual(expect.arrayContaining(['WiFi', 'Parking', 'TV', 'AC']))
      expect(card1.hotel.amenities.length).toBe(4)
      expect(Array.isArray(card2.hotel.amenities)).toBe(true)
      expect(card2.hotel.amenities).toEqual(expect.arrayContaining(['WiFi', 'Pool']))
      expect(card2.hotel.amenities.length).toBe(2)
    })
  })
})

// ---------------------------------------------------------------------------
// Tests — POST /api/v1/hotels/search/by-ids
// ---------------------------------------------------------------------------

describe('POST /api/v1/hotels/search/by-ids (int)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns 400 when body is invalid', async () => {
    const { POST } = await import('@/app/api/v1/hotels/search/by-ids/route')
    const req = makePostRequest('http://localhost/api/v1/hotels/search/by-ids', {})
    const res = await POST(req)
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('VALIDATION_ERROR')
  })

  it('returns 400 when hids are not numbers', async () => {
    const { POST } = await import('@/app/api/v1/hotels/search/by-ids/route')
    const req = makePostRequest('http://localhost/api/v1/hotels/search/by-ids', {
      ...VALID_BY_IDS_BODY,
      hids: ['not_a_number'],
    })
    const res = await POST(req)
    expect(res.status).toBe(400)
  })

  it('returns 200 with correct response shape for valid params', async () => {
    const { POST } = await import('@/app/api/v1/hotels/search/by-ids/route')
    const req = makePostRequest('http://localhost/api/v1/hotels/search/by-ids', VALID_BY_IDS_BODY)
    const res = await POST(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
    expect(body.meta).toMatchObject({
      checkin: '2026-06-01',
      checkout: '2026-06-03',
      hidsRequested: 2,
    })
    expect(Array.isArray(body.data.hotels)).toBe(true)
    expect(body.data.hotels.length).toBe(1) // only one result from mock
  })

  it('returns enriched hotel card with all fields', async () => {
    const { POST } = await import('@/app/api/v1/hotels/search/by-ids/route')
    const req = makePostRequest('http://localhost/api/v1/hotels/search/by-ids', VALID_BY_IDS_BODY)
    const res = await POST(req)
    const body = await res.json()
    const card = body.data.hotels[0]
    expect(card.hid).toBe(12345)
    expect(card.hotel).toBeTruthy()
    expect(card.rate).toBeTruthy()
    expect(card.reviews).toBeTruthy()
    expect(card.pois).toBeTruthy()
  })

  it('sets Cache-Control s-maxage=900 on successful response', async () => {
    const { POST } = await import('@/app/api/v1/hotels/search/by-ids/route')
    const req = makePostRequest('http://localhost/api/v1/hotels/search/by-ids', VALID_BY_IDS_BODY)
    const res = await POST(req)
    expect(res.status).toBe(200)
    const cacheControl = res.headers.get('Cache-Control')
    expect(cacheControl).toContain('s-maxage=900')
  })
})
