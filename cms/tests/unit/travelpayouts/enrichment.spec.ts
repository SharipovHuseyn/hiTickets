import { describe, it, expect } from 'vitest'
import { buildFlightNavigationData } from '@/integrations/travelpayouts/enrichment'
import type { Payload } from 'payload'

// Simple in-memory mock for Payload.find
function createPayloadMock(): Payload {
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

  const find: Payload['find'] = (args: any) => {
    const { collection, where, limit } = args

    if (collection === 'cities') {
      // where: { iataCode: { in: [...] } } or equals
      const codes: string[] = where?.iataCode?.in || (where?.iataCode?.equals ? [where.iataCode.equals] : [])
      const docs = codes.length
        ? codes.map((c) => cities.get(c)).filter(Boolean)
        : Array.from(cities.values())
      return Promise.resolve({ docs: docs.slice(0, limit || docs.length) } as any)
    }

    if (collection === 'airlines') {
      const codes: string[] = where?.iataCode?.in || []
      const docs = codes.length
        ? codes.map((c) => airlines.get(c)).filter(Boolean)
        : Array.from(airlines.values())
      return Promise.resolve({ docs: docs.slice(0, limit || docs.length) } as any)
    }

    if (collection === 'airports') {
      const codes: string[] = where?.iataCode?.in || []
      const docs = codes.length
        ? codes.map((c) => airports.get(c)).filter(Boolean)
        : Array.from(airports.values())
      return Promise.resolve({ docs: docs.slice(0, limit || docs.length) } as any)
    }

    return Promise.resolve({ docs: [] } as any)
  }

  return { find } as unknown as Payload
}

describe('buildFlightNavigationData (unit)', () => {
  it('builds countries, cities, airlines, airports and routes from city-directions object', async () => {
    const payload = createPayloadMock()

    const directions = {
      AER: { origin: 'MOW', destination: 'AER', airline: 'WZ', price: 100 },
      CDG: { origin: 'MOW', destination: 'CDG', airline: 'AF', price: 200 },
    }

    const result = await buildFlightNavigationData(payload, directions, 'MOW', 'ru', 7, 'RUB')

    expect(result.countries.length).toBeGreaterThan(0)
    expect(result.cities.map((c) => c.iataCode)).toEqual(expect.arrayContaining(['AER', 'CDG']))
    expect(result.airlines.map((a) => a.iataCode)).toEqual(expect.arrayContaining(['WZ', 'AF']))
    expect(result.airports.map((a) => a.iataCode)).toEqual(expect.arrayContaining(['AER', 'CDG']))

    expect(result.routes.length).toBe(2)
    const route = result.routes[0]
    expect(route.origin.iataCode).toBe('MOW')
    expect(['AER', 'CDG']).toContain(route.destination.iataCode)
    expect(route.origin.name).toBe('Москва')
  })

  it('enriches countries with minimum prices and currency', async () => {
    const payload = createPayloadMock()

    const directions = {
      AER: { origin: 'MOW', destination: 'AER', airline: 'WZ', price: 5000 },
      CDG: { origin: 'MOW', destination: 'CDG', airline: 'AF', price: 15000 },
      MOW: { origin: 'LED', destination: 'MOW', airline: 'SU', price: 3000 },
    }

    const result = await buildFlightNavigationData(payload, directions, 'LED', 'ru', 7, 'RUB')

    // Check countries have minPrice and currency
    const russiaCountry = result.countries.find((c) => c.iataCode === 'RU')
    expect(russiaCountry).toBeDefined()
    expect(russiaCountry?.minPrice).toBe(3000) // Minimum price for Russia (from MOW with price 3000)
    expect(russiaCountry?.currency).toBe('RUB')

    const franceCountry = result.countries.find((c) => c.iataCode === 'FR')
    expect(franceCountry).toBeDefined()
    expect(franceCountry?.minPrice).toBe(15000) // Only one price for France (CDG)
    expect(franceCountry?.currency).toBe('RUB')
  })

  it('tracks minimum price across multiple cities in same country', async () => {
    const payload = createPayloadMock()

    const directions = {
      AER: { origin: 'LED', destination: 'AER', airline: 'WZ', price: 8000 },
      MOW: { origin: 'LED', destination: 'MOW', airline: 'SU', price: 3000 },
    }

    const result = await buildFlightNavigationData(payload, directions, 'LED', 'ru', 7, 'RUB')

    const russiaCountry = result.countries.find((c) => c.iataCode === 'RU')
    expect(russiaCountry).toBeDefined()
    // Should have the minimum of 3000 (MOW) and 8000 (AER)
    expect(russiaCountry?.minPrice).toBe(3000)
    expect(russiaCountry?.currency).toBe('RUB')
  })
})
