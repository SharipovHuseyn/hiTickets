import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock hotelProvider from ETG integration
vi.mock('@/integrations/etg', () => ({
  hotelProvider: {
    searchSerp: vi.fn(async () => [
      { hid: 'test_hotel', name: 'Test Hotel', stars: 4, price: 150, currency: 'USD', matchHash: 'abc123' },
    ]),
  },
}))

// Mock Payload getPayload to return in-memory data
vi.mock('payload', () => {
  const find = (args: any) => {
    const { collection, where } = args

    if (collection === 'cities') {
      const iataCode = where?.iataCode?.equals
      if (iataCode === 'MSK') {
        return Promise.resolve({ docs: [{ iataCode: 'MSK', etgRegionId: 12345 }] })
      }
      return Promise.resolve({ docs: [] })
    }

    if (collection === 'hotels') {
      const hids: string[] = where?.etgHotelId?.in || []
      if (hids.includes('test_hotel')) {
        return Promise.resolve({
          docs: [
            {
              etgHotelId: 'test_hotel',
              name: 'Test Hotel CMS',
              starRating: 4,
              photos: [{ url: 'https://img.example.com/hotel.jpg' }],
            },
          ],
        })
      }
      return Promise.resolve({ docs: [] })
    }

    return Promise.resolve({ docs: [] })
  }

  return {
    getPayload: async () => ({ find }),
  }
})

// Mock payload config to avoid executing real buildConfig
vi.mock('@payload-config', () => ({ default: {} }))

// Helper to create NextRequest-like object
function makeRequest(url: string) {
  return {
    nextUrl: new URL(url),
    headers: new Headers(),
  } as any
}

describe('GET /api/v1/hotels/search (int)', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it('returns 400 when required params are missing', async () => {
    const { GET } = await import('@/app/api/v1/hotels/search/route')
    const req = makeRequest('http://localhost/api/v1/hotels/search')
    const res = await GET(req)
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.success).toBe(false)
    expect(body.error?.message).toBeTruthy()
  })

  it('returns 200 with correct response shape for valid params', async () => {
    const { GET } = await import('@/app/api/v1/hotels/search/route')
    const req = makeRequest(
      'http://localhost/api/v1/hotels/search?cityCode=MSK&checkin=2026-06-01&checkout=2026-06-03&adults=2'
    )
    const res = await GET(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
    expect(body.meta).toMatchObject({ cityCode: 'MSK', checkin: '2026-06-01', checkout: '2026-06-03', adults: '2' })
    expect(typeof body.meta.total).toBe('number')
    expect(Array.isArray(body.data.hotels)).toBe(true)
    expect(typeof body.data.currency).toBe('string')
    // HotelCard shape
    const card = body.data.hotels[0]
    expect(card).toHaveProperty('hid')
    expect(card).toHaveProperty('rate')
    expect(card).toHaveProperty('hotel')
  })

  it('sets Cache-Control s-maxage=900 on successful response', async () => {
    const { GET } = await import('@/app/api/v1/hotels/search/route')
    const req = makeRequest(
      'http://localhost/api/v1/hotels/search?cityCode=MSK&checkin=2026-06-01&checkout=2026-06-03&adults=2'
    )
    const res = await GET(req)
    expect(res.status).toBe(200)
    const cacheControl = res.headers.get('Cache-Control')
    // cachedJsonResponse uses s-maxage (CDN-facing), not max-age
    expect(cacheControl).toContain('s-maxage=900')
  })
})
