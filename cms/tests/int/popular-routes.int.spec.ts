import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock aviasales provider
vi.mock('@/integrations/travelpayouts/providers/aviasales', () => {
  return {
    aviasalesProvider: {
      getCityDirections: vi.fn(async () => ({
        success: true,
        data: {
          AER: { origin: 'MOW', destination: 'AER', airline: 'WZ', price: 3500 },
          CDG: { origin: 'MOW', destination: 'CDG', airline: 'AF', price: 12000 },
          BKK: { origin: 'MOW', destination: 'BKK', airline: 'TG', price: 25000 },
        },
        currency: 'rub',
        error: null,
      })),
    },
  }
})

// Mock cacheManager
vi.mock('@/integrations/travelpayouts/core/cache-manager', () => {
  return {
    cacheManager: {
      get: vi.fn(async () => null),
      set: vi.fn(async () => undefined),
      init: vi.fn(async () => undefined),
    },
  }
})

// Mock Payload getPayload to return in-memory data
vi.mock('payload', () => {
  const cities = new Map<string, any>([
    ['AER', { iataCode: 'AER', name: 'Сочи', countryCode: 'RU' }],
    ['CDG', { iataCode: 'CDG', name: 'Париж', countryCode: 'FR' }],
    ['BKK', { iataCode: 'BKK', name: 'Бангкок', countryCode: 'TH' }],
    ['MOW', { iataCode: 'MOW', name: 'Москва', countryCode: 'RU' }],
  ])

  const find = (args: any) => {
    const { collection, where, limit } = args

    if (collection === 'cities') {
      const codes: string[] = where?.iataCode?.in || (where?.iataCode?.equals ? [where.iataCode.equals] : [])
      const docs = codes.length
        ? codes.map((c) => cities.get(c)).filter(Boolean)
        : Array.from(cities.values())
      return Promise.resolve({ docs: docs.slice(0, limit || docs.length) })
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

describe('GET /api/v1/travelpayouts/flights/popular-routes (int)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns enriched popular routes sorted by destination name', async () => {
    const { GET: getPopularRoutes } = await import('@/app/api/v1/travelpayouts/flights/popular-routes/route')
    const req = makeRequest('http://localhost/api/v1/travelpayouts/flights/popular-routes?origin=MOW&locale=ru&currency=RUB')
    const res = await getPopularRoutes(req)

    expect(res.status).toBe(200)
    const body = await res.json()

    expect(body.success).toBe(true)
    expect(body.data).toBeDefined()
    expect(body.data.length).toBe(3)

    // Проверяем структуру маршрута
    const route = body.data[0]
    expect(route.origin).toHaveProperty('iataCode')
    expect(route.origin).toHaveProperty('name')
    expect(route.destination).toHaveProperty('iataCode')
    expect(route.destination).toHaveProperty('name')
    expect(route.price).toBeTypeOf('number')
    expect(route.currency).toBe('RUB')

    // Проверяем сортировку по первой букве destination name (Бангкок, Париж, Сочи)
    const destinationNames = body.data.map((r: any) => r.destination.name)
    expect(destinationNames).toEqual(['Бангкок', 'Париж', 'Сочи'])

    // Проверяем origin
    expect(route.origin.iataCode).toBe('MOW')
    expect(route.origin.name).toBe('Москва')
  })

  it('returns Cache-Control headers', async () => {
    const { GET: getPopularRoutes } = await import('@/app/api/v1/travelpayouts/flights/popular-routes/route')
    const req = makeRequest('http://localhost/api/v1/travelpayouts/flights/popular-routes?origin=MOW')
    const res = await getPopularRoutes(req)

    expect(res.status).toBe(200)
    const cache = res.headers.get('Cache-Control')
    expect(cache).toContain('s-maxage=86400')
    expect(cache).toContain('stale-while-revalidate=172800')
  })

  it('includes meta information in response', async () => {
    const { GET: getPopularRoutes } = await import('@/app/api/v1/travelpayouts/flights/popular-routes/route')
    const req = makeRequest('http://localhost/api/v1/travelpayouts/flights/popular-routes?origin=MOW&currency=USD&locale=en')
    const res = await getPopularRoutes(req)

    expect(res.status).toBe(200)
    const body = await res.json()

    expect(body.meta).toBeDefined()
    expect(body.meta.origin).toBe('MOW')
    expect(body.meta.currency).toBe('USD')
    expect(body.meta.locale).toBe('en')
    expect(body.meta.count).toBe(3)
  })

  it('handles upstream API errors gracefully', async () => {
    const { GET: getPopularRoutes } = await import('@/app/api/v1/travelpayouts/flights/popular-routes/route')
    const { aviasalesProvider } = await import('@/integrations/travelpayouts/providers/aviasales')
    ;(aviasalesProvider.getCityDirections as any).mockResolvedValueOnce({
      success: false,
      error: { code: 'UPSTREAM_ERROR', message: 'External API unavailable' },
    })

    const req = makeRequest('http://localhost/api/v1/travelpayouts/flights/popular-routes?origin=MOW')
    const res = await getPopularRoutes(req)

    expect(res.status).toBe(500)
    const body = await res.json()
    expect(body.success).toBe(false)
    expect(body.error).toBeDefined()
    expect(body.error.code).toBe('UPSTREAM_ERROR')
  })

  it('uses geo detection when origin is not provided', async () => {
    const { GET: getPopularRoutes } = await import('@/app/api/v1/travelpayouts/flights/popular-routes/route')
    const req = makeRequest('http://localhost/api/v1/travelpayouts/flights/popular-routes')
    const res = await getPopularRoutes(req)

    expect(res.status).toBe(200)
    const body = await res.json()

    expect(body.success).toBe(true)
    expect(body.meta.detectedOrigin).toBe(true)
  })

  it('returns cached data when available', async () => {
    const { cacheManager } = await import('@/integrations/travelpayouts/core/cache-manager')
    const cachedRoutes = [
      {
        origin: { iataCode: 'MOW', name: 'Москва' },
        destination: { iataCode: 'AER', name: 'Сочи' },
        price: 3500,
        currency: 'RUB',
      },
    ]
    ;(cacheManager.get as any).mockResolvedValueOnce({
      data: cachedRoutes,
      fromCache: true,
      isStale: false,
    })

    const { GET: getPopularRoutes } = await import('@/app/api/v1/travelpayouts/flights/popular-routes/route')
    const req = makeRequest('http://localhost/api/v1/travelpayouts/flights/popular-routes?origin=MOW')
    const res = await getPopularRoutes(req)

    expect(res.status).toBe(200)
    const body = await res.json()

    expect(body.success).toBe(true)
    expect(body.data).toEqual(cachedRoutes)
    expect(body.meta.fromCache).toBe(true)
  })
})
