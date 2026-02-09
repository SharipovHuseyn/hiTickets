import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock aviasales provider
vi.mock('@/integrations/travelpayouts/providers/aviasales', () => {
  return {
    aviasalesProvider: {
      getCityDirections: vi.fn(async () => ({
        success: true,
        data: {
          AER: { origin: 'MOW', destination: 'AER', airline: 'WZ', price: 100 },
          CDG: { origin: 'MOW', destination: 'CDG', airline: 'AF', price: 200 },
        },
        currency: 'rub',
        error: null,
      })),
    },
  }
})

// Mock Payload getPayload to return in-memory data
vi.mock('payload', () => {
  const cities = new Map<string, any>([
    [
      'AER',
      { iataCode: 'AER', name: 'Сочи', countryCode: 'RU', country: { isoCode: 'RU', name: 'Россия' } },
    ],
    [
      'CDG',
      { iataCode: 'CDG', name: 'Париж', countryCode: 'FR', country: { isoCode: 'FR', name: 'Франция' } },
    ],
    ['MOW', { iataCode: 'MOW', name: 'Москва', countryCode: 'RU', country: { isoCode: 'RU', name: 'Россия' } }],
  ])

  const airlines = new Map<string, any>([
    ['WZ', { iataCode: 'WZ', name: 'Wizz Air' }],
    ['AF', { iataCode: 'AF', name: 'Air France' }],
  ])

  const airports = new Map<string, any>([
    ['AER', { iataCode: 'AER', name: 'Сочи (Адлер) аэропорт' }],
    ['CDG', { iataCode: 'CDG', name: 'Шарль де Голль' }],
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

    if (collection === 'airlines') {
      const codes: string[] = where?.iataCode?.in || []
      const docs = codes.length
        ? codes.map((c) => airlines.get(c)).filter(Boolean)
        : Array.from(airlines.values())
      return Promise.resolve({ docs: docs.slice(0, limit || docs.length) })
    }

    if (collection === 'airports') {
      const codes: string[] = where?.iataCode?.in || []
      const docs = codes.length
        ? codes.map((c) => airports.get(c)).filter(Boolean)
        : Array.from(airports.values())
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

describe('GET /api/v1/travelpayouts/flights/navigation (int)', () => {
  beforeEach(() => {
    // ensure fresh mocks per test if needed
  })

  it('returns enriched navigation data with routes containing destination and origin', async () => {
    const { GET: getNavigation } = await import('@/app/api/v1/travelpayouts/flights/navigation/route')
    const req = makeRequest('http://localhost/api/v1/travelpayouts/flights/navigation?origin=MOW&locale=ru&currency=RUB&limit=7')
    const res = await getNavigation(req)

    expect(res.status).toBe(200)
    const body = await res.json()

    expect(body.success).toBe(true)
    expect(body.data).toBeDefined()
    expect(body.data.routes.length).toBeGreaterThan(0)

    const r = body.data.routes[0]
    expect(r.origin.iataCode).toBe('MOW')
    expect(['AER', 'CDG']).toContain(r.destination.iataCode)

    // Check countries have minPrice and currency
    expect(body.data.countries.length).toBeGreaterThan(0)
    const russiaCountry = body.data.countries.find((c: any) => c.iataCode === 'RU')
    expect(russiaCountry).toBeDefined()
    expect(russiaCountry.minPrice).toBe(100) // From AER direction
    expect(russiaCountry.currency).toBe('RUB')

    // Cache headers
    const cache = res.headers.get('Cache-Control')
    expect(cache).toContain('s-maxage=604800') // Updated to match actual TTL (7 days)
  })

  it('handles upstream errors gracefully', async () => {
    const { GET: getNavigation } = await import('@/app/api/v1/travelpayouts/flights/navigation/route')
    const { aviasalesProvider } = await import('@/integrations/travelpayouts/providers/aviasales')
    ;(aviasalesProvider.getCityDirections as any).mockResolvedValueOnce({ success: false, error: { code: 'UPSTREAM', message: 'fail' } })

    const req = makeRequest('http://localhost/api/v1/travelpayouts/flights/navigation?origin=MOW')
    const res = await getNavigation(req)

    expect(res.status).toBe(500)
    const body = await res.json()
    expect(body.success).toBe(false)
  })
})
