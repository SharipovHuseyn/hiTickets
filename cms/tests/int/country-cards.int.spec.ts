import { describe, it, expect, vi } from 'vitest'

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
  ])

  const countries = new Map<string, any>([
    [
      'RU',
      {
        isoCode: 'RU',
        name: 'Россия',
        media: { image: { url: 'https://example.com/ru.jpg' } },
      },
    ],
    [
      'FR',
      {
        isoCode: 'FR',
        name: 'Франция',
        media: { image: { url: 'https://example.com/fr.jpg' } },
      },
    ],
  ])

  const find = (args: any) => {
    const { collection, where, limit } = args

    if (collection === 'cities') {
      const codes: string[] = where?.iataCode?.in || []
      const docs = codes.length ? codes.map((c) => cities.get(c)).filter(Boolean) : Array.from(cities.values())
      return Promise.resolve({ docs: docs.slice(0, limit || docs.length) })
    }

    if (collection === 'countries') {
      const codes: string[] = where?.isoCode?.in || []
      const docs = codes.length ? codes.map((c) => countries.get(c)).filter(Boolean) : Array.from(countries.values())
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

describe('GET /api/v1/travelpayouts/country-cards (int)', () => {
  it('returns country cards with price and image', async () => {
    const { GET } = await import('@/app/api/v1/travelpayouts/country-cards/route')
    const req = makeRequest('http://localhost/api/v1/travelpayouts/country-cards?origin=MOW&locale=ru&currency=RUB&limit=7')
    const res = await GET(req)

    expect(res.status).toBe(200)
    const body = await res.json()

    expect(body.success).toBe(true)
    expect(body.data).toBeDefined()
    expect(body.data.length).toBeGreaterThan(0)

    const first = body.data[0]
    expect(first).toHaveProperty('name')
    expect(first).toHaveProperty('isoCode')
    expect(first).toHaveProperty('price')
    expect(first).toHaveProperty('image')

    // Sorted by price ascending
    const prices = body.data.map((c: any) => c.price)
    expect(prices[0]).toBeLessThanOrEqual(prices[1])

    // Cache headers
    const cache = res.headers.get('Cache-Control')
    expect(cache).toContain('s-maxage=604800')
  })

  it('handles upstream errors gracefully', async () => {
    const { GET } = await import('@/app/api/v1/travelpayouts/country-cards/route')
    const { aviasalesProvider } = await import('@/integrations/travelpayouts/providers/aviasales')
    ;(aviasalesProvider.getCityDirections as any).mockResolvedValueOnce({ success: false, error: { code: 'UPSTREAM', message: 'fail' } })

    const req = makeRequest('http://localhost/api/v1/travelpayouts/country-cards?origin=MOW')
    const res = await GET(req)

    expect(res.status).toBe(500)
    const body = await res.json()
    expect(body.success).toBe(false)
  })
})
