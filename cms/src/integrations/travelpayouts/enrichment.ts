// cms/src/integrations/travelpayouts/enrichment.ts

import type { Payload } from 'payload'
import type { NormalizedFlight, NormalizedDirection } from './providers/aviasales/types'

/**
 * Обогащённая информация об аэропорте
 */
export interface EnrichedAirport {
  code: string
  name: string | null
}

/**
 * Обогащённая информация о городе
 */
export interface EnrichedCity {
  code: string
  name: string | null
}

/**
 * Обогащённая информация об авиакомпании
 */
export interface EnrichedAirline {
  code: string
  name: string | null
}

/**
 * Обогащённый рейс с полными названиями
 */
export interface EnrichedFlight extends Omit<NormalizedFlight, 'origin' | 'destination' | 'airline'> {
  origin: EnrichedCity
  originAirport?: EnrichedAirport
  destination: EnrichedCity
  destinationAirport?: EnrichedAirport
  airline?: EnrichedAirline
}

/**
 * Обогащённое направление с полными названиями
 */
export interface EnrichedDirection extends Omit<NormalizedDirection, 'origin' | 'destination' | 'airline'> {
  origin: EnrichedCity
  destination: EnrichedCity
  airline?: EnrichedAirline
}

/**
 * Кэш для запросов к БД (в рамках одного запроса)
 */
interface EnrichmentCache {
  airports: Map<string, string | null>
  cities: Map<string, string | null>
  airlines: Map<string, string | null>
}

/**
 * Получить название города по IATA-коду
 */
async function getCityName(
  payload: Payload,
  iataCode: string,
  cache: EnrichmentCache,
): Promise<string | null> {
  if (cache.cities.has(iataCode)) {
    return cache.cities.get(iataCode)!
  }

  try {
    const result = await payload.find({
      collection: 'cities',
      where: { iataCode: { equals: iataCode } },
      limit: 1,
      locale: 'ru', // Используем русскую локаль по умолчанию
    })

    const name = result.docs[0]?.name || null
    cache.cities.set(iataCode, name)
    return name
  } catch (error) {
    console.error(`Error fetching city ${iataCode}:`, error)
    cache.cities.set(iataCode, null)
    return null
  }
}

/**
 * Получить название аэропорта по IATA-коду
 */
async function getAirportName(
  payload: Payload,
  iataCode: string,
  cache: EnrichmentCache,
): Promise<string | null> {
  if (cache.airports.has(iataCode)) {
    return cache.airports.get(iataCode)!
  }

  try {
    const result = await payload.find({
      collection: 'airports',
      where: { iataCode: { equals: iataCode } },
      limit: 1,
      locale: 'ru',
    })

    const name = result.docs[0]?.name || null
    cache.airports.set(iataCode, name)
    return name
  } catch (error) {
    console.error(`Error fetching airport ${iataCode}:`, error)
    cache.airports.set(iataCode, null)
    return null
  }
}

/**
 * Получить название авиакомпании по IATA-коду
 */
async function getAirlineName(
  payload: Payload,
  iataCode: string,
  cache: EnrichmentCache,
): Promise<string | null> {
  if (cache.airlines.has(iataCode)) {
    return cache.airlines.get(iataCode)!
  }

  try {
    const result = await payload.find({
      collection: 'airlines',
      where: { iataCode: { equals: iataCode } },
      limit: 1,
      locale: 'ru',
    })

    const name = result.docs[0]?.name || null
    cache.airlines.set(iataCode, name)
    return name
  } catch (error) {
    console.error(`Error fetching airline ${iataCode}:`, error)
    cache.airlines.set(iataCode, null)
    return null
  }
}

/**
 * Обогатить массив рейсов полными названиями из БД
 */
export async function enrichFlights(
  payload: Payload,
  flights: NormalizedFlight[],
): Promise<EnrichedFlight[]> {  console.log('[ENRICHMENT] Starting enrichment for', flights.length, 'flights');
    const cache: EnrichmentCache = {
    airports: new Map(),
    cities: new Map(),
    airlines: new Map(),
  }

  // Собрать все уникальные коды для пакетной загрузки
  const cityCodes = new Set<string>()
  const airportCodes = new Set<string>()
  const airlineCodes = new Set<string>()

  flights.forEach((flight) => {
    cityCodes.add(flight.origin)
    cityCodes.add(flight.destination)
    if (flight.originAirport) airportCodes.add(flight.originAirport)
    if (flight.destinationAirport) airportCodes.add(flight.destinationAirport)
    if (flight.airline) airlineCodes.add(flight.airline)
  })

  // Предзагрузить все города пакетно
  if (cityCodes.size > 0) {
    console.log('[ENRICHMENT] Loading cities:', Array.from(cityCodes));
    const citiesResult = await payload.find({
      collection: 'cities',
      where: { iataCode: { in: Array.from(cityCodes) } },
      limit: cityCodes.size,
      locale: 'ru',
    });
    console.log('[ENRICHMENT] Found cities:', citiesResult.docs.length);
    citiesResult.docs.forEach((city) => {
      if (city.iataCode) {
        cache.cities.set(city.iataCode, city.name)
      }
    })
  }

  // Предзагрузить все аэропорты пакетно
  if (airportCodes.size > 0) {
    const airportsResult = await payload.find({
      collection: 'airports',
      where: { iataCode: { in: Array.from(airportCodes) } },
      limit: airportCodes.size,
      locale: 'ru',
    })
    airportsResult.docs.forEach((airport) => {
      if (airport.iataCode) {
        cache.airports.set(airport.iataCode, airport.name)
      }
    })
  }

  // Предзагрузить все авиакомпании пакетно
  if (airlineCodes.size > 0) {
    const airlinesResult = await payload.find({
      collection: 'airlines',
      where: { iataCode: { in: Array.from(airlineCodes) } },
      limit: airlineCodes.size,
      locale: 'ru',
    })
    airlinesResult.docs.forEach((airline) => {
      if (airline.iataCode) {
        cache.airlines.set(airline.iataCode, airline.name)
      }
    })
  }

  // Обогатить каждый рейс
  const enrichedFlights = await Promise.all(
    flights.map(async (flight) => {
      const enriched: EnrichedFlight = {
        ...flight,
        origin: {
          code: flight.origin,
          name: await getCityName(payload, flight.origin, cache),
        },
        destination: {
          code: flight.destination,
          name: await getCityName(payload, flight.destination, cache),
        },
      }

      if (flight.originAirport) {
        enriched.originAirport = {
          code: flight.originAirport,
          name: await getAirportName(payload, flight.originAirport, cache),
        }
      }

      if (flight.destinationAirport) {
        enriched.destinationAirport = {
          code: flight.destinationAirport,
          name: await getAirportName(payload, flight.destinationAirport, cache),
        }
      }

      if (flight.airline) {
        enriched.airline = {
          code: flight.airline,
          name: await getAirlineName(payload, flight.airline, cache),
        }
      }

      return enriched
    }),
  )

  return enrichedFlights
}

/**
 * Обогатить массив направлений полными названиями из БД
 */
export async function enrichDirections(
  payload: Payload,
  directions: NormalizedDirection[],
): Promise<EnrichedDirection[]> {
  const cache: EnrichmentCache = {
    airports: new Map(),
    cities: new Map(),
    airlines: new Map(),
  }

  // Собрать все уникальные коды
  const cityCodes = new Set<string>()
  const airlineCodes = new Set<string>()

  directions.forEach((dir) => {
    cityCodes.add(dir.origin)
    cityCodes.add(dir.destination)
    if (dir.airline) airlineCodes.add(dir.airline)
  })

  // Предзагрузить города
  if (cityCodes.size > 0) {
    const citiesResult = await payload.find({
      collection: 'cities',
      where: { iataCode: { in: Array.from(cityCodes) } },
      limit: cityCodes.size,
      locale: 'ru',
    })
    citiesResult.docs.forEach((city) => {
      if (city.iataCode) {
        cache.cities.set(city.iataCode, city.name)
      }
    })
  }

  // Предзагрузить авиакомпании
  if (airlineCodes.size > 0) {
    const airlinesResult = await payload.find({
      collection: 'airlines',
      where: { iataCode: { in: Array.from(airlineCodes) } },
      limit: airlineCodes.size,
      locale: 'ru',
    })
    airlinesResult.docs.forEach((airline) => {
      if (airline.iataCode) {
        cache.airlines.set(airline.iataCode, airline.name)
      }
    })
  }

  // Обогатить каждое направление
  const enrichedDirections = await Promise.all(
    directions.map(async (dir) => {
      const enriched: EnrichedDirection = {
        ...dir,
        origin: {
          code: dir.origin,
          name: await getCityName(payload, dir.origin, cache),
        },
        destination: {
          code: dir.destination,
          name: await getCityName(payload, dir.destination, cache),
        },
      }

      if (dir.airline) {
        enriched.airline = {
          code: dir.airline,
          name: await getAirlineName(payload, dir.airline, cache),
        }
      }

      return enriched
    }),
  )

  return enrichedDirections
}
