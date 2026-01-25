import { describe, it, expect, vi, beforeEach } from 'vitest'
import { buildPopularRoutesData, type PopularRoute } from '@/integrations/travelpayouts/enrichment'

// Mock Payload instance
function createMockPayload(citiesData: Map<string, { iataCode: string; name: string }>) {
  return {
    find: vi.fn(async (args: any) => {
      const { collection, where, limit } = args

      if (collection === 'cities') {
        const codes: string[] = where?.iataCode?.in || []
        const docs = codes.map((c) => citiesData.get(c)).filter(Boolean)
        return { docs: docs.slice(0, limit || docs.length) }
      }

      return { docs: [] }
    }),
  } as any
}

describe('buildPopularRoutesData', () => {
  const defaultCities = new Map([
    ['MOW', { iataCode: 'MOW', name: 'Москва' }],
    ['AER', { iataCode: 'AER', name: 'Сочи' }],
    ['CDG', { iataCode: 'CDG', name: 'Париж' }],
    ['BKK', { iataCode: 'BKK', name: 'Бангкок' }],
    ['TYO', { iataCode: 'TYO', name: 'Токио' }],
  ])

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('builds enriched routes with origin and destination names', async () => {
    const payload = createMockPayload(defaultCities)
    const directions = {
      AER: { price: 3500, origin: 'MOW', destination: 'AER' },
      CDG: { price: 12000, origin: 'MOW', destination: 'CDG' },
    }

    const routes = await buildPopularRoutesData(payload, directions, 'MOW', 'RUB', 'ru')

    expect(routes).toHaveLength(2)

    // Проверяем структуру каждого маршрута
    routes.forEach((route) => {
      expect(route.origin).toHaveProperty('iataCode')
      expect(route.origin).toHaveProperty('name')
      expect(route.destination).toHaveProperty('iataCode')
      expect(route.destination).toHaveProperty('name')
      expect(route.price).toBeTypeOf('number')
      expect(route.currency).toBe('RUB')
    })

    // Проверяем origin
    expect(routes[0].origin.iataCode).toBe('MOW')
    expect(routes[0].origin.name).toBe('Москва')
  })

  it('sorts routes by destination city name (А-Я, A-Z)', async () => {
    const payload = createMockPayload(defaultCities)
    const directions = {
      AER: { price: 3500 },  // Сочи
      CDG: { price: 12000 }, // Париж
      BKK: { price: 25000 }, // Бангкок
      TYO: { price: 35000 }, // Токио
    }

    const routes = await buildPopularRoutesData(payload, directions, 'MOW', 'RUB', 'ru')

    // Порядок должен быть: Бангкок, Париж, Сочи, Токио (по алфавиту)
    const destinationNames = routes.map((r) => r.destination.name)
    expect(destinationNames).toEqual(['Бангкок', 'Париж', 'Сочи', 'Токио'])
  })

  it('skips destinations without price', async () => {
    const payload = createMockPayload(defaultCities)
    const directions = {
      AER: { price: 3500 },
      CDG: { price: undefined }, // Без цены
      BKK: { price: 25000 },
    }

    const routes = await buildPopularRoutesData(payload, directions, 'MOW', 'RUB', 'ru')

    expect(routes).toHaveLength(2)
    const destinations = routes.map((r) => r.destination.iataCode)
    expect(destinations).not.toContain('CDG')
  })

  it('skips destinations without city name in database', async () => {
    const limitedCities = new Map([
      ['MOW', { iataCode: 'MOW', name: 'Москва' }],
      ['AER', { iataCode: 'AER', name: 'Сочи' }],
      // CDG отсутствует в базе
    ])
    const payload = createMockPayload(limitedCities)

    const directions = {
      AER: { price: 3500 },
      CDG: { price: 12000 },
    }

    const routes = await buildPopularRoutesData(payload, directions, 'MOW', 'RUB', 'ru')

    expect(routes).toHaveLength(1)
    expect(routes[0].destination.iataCode).toBe('AER')
  })

  it('handles empty directions gracefully', async () => {
    const payload = createMockPayload(defaultCities)
    const directions = {}

    const routes = await buildPopularRoutesData(payload, directions, 'MOW', 'RUB', 'ru')

    expect(routes).toHaveLength(0)
  })

  it('uses origin IATA code as fallback name when not in database', async () => {
    const citiesWithoutOrigin = new Map([
      ['AER', { iataCode: 'AER', name: 'Сочи' }],
      // MOW отсутствует в базе
    ])
    const payload = createMockPayload(citiesWithoutOrigin)

    const directions = {
      AER: { price: 3500 },
    }

    const routes = await buildPopularRoutesData(payload, directions, 'MOW', 'RUB', 'ru')

    expect(routes).toHaveLength(1)
    expect(routes[0].origin.iataCode).toBe('MOW')
    expect(routes[0].origin.name).toBe('MOW') // Fallback to IATA code
  })

  it('respects currency parameter', async () => {
    const payload = createMockPayload(defaultCities)
    const directions = {
      AER: { price: 50 },
    }

    const routes = await buildPopularRoutesData(payload, directions, 'MOW', 'USD', 'en')

    expect(routes[0].currency).toBe('USD')
  })

  it('calls payload.find with correct parameters', async () => {
    const payload = createMockPayload(defaultCities)
    const directions = {
      AER: { price: 3500 },
      CDG: { price: 12000 },
    }

    await buildPopularRoutesData(payload, directions, 'MOW', 'RUB', 'ru')

    expect(payload.find).toHaveBeenCalledWith({
      collection: 'cities',
      where: {
        iataCode: { in: expect.arrayContaining(['MOW', 'AER', 'CDG']) },
      },
      limit: 3,
      locale: 'ru',
    })
  })

  it('handles Cyrillic sorting correctly', async () => {
    const cyrillicCities = new Map([
      ['MOW', { iataCode: 'MOW', name: 'Москва' }],
      ['LED', { iataCode: 'LED', name: 'Санкт-Петербург' }],
      ['AER', { iataCode: 'AER', name: 'Сочи' }],
      ['SVX', { iataCode: 'SVX', name: 'Екатеринбург' }],
      ['KZN', { iataCode: 'KZN', name: 'Казань' }],
    ])
    const payload = createMockPayload(cyrillicCities)

    const directions = {
      LED: { price: 5000 },
      AER: { price: 3500 },
      SVX: { price: 4000 },
      KZN: { price: 3000 },
    }

    const routes = await buildPopularRoutesData(payload, directions, 'MOW', 'RUB', 'ru')

    // Екатеринбург, Казань, Санкт-Петербург, Сочи (по алфавиту)
    const destinationNames = routes.map((r) => r.destination.name)
    expect(destinationNames).toEqual(['Екатеринбург', 'Казань', 'Санкт-Петербург', 'Сочи'])
  })
})
