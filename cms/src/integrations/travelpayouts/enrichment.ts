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
 * Обогащённая информация о стране
 */
export interface EnrichedCountry {
  code: string
  name: string | null
}

/**
 * Элемент навигационного меню
 */
export interface NavigationMenuItem {
  iataCode: string
  name: string
}

/**
 * Данные для навигационного меню FlightsNavigationMenu
 */
export interface FlightNavigationData {
  countries: NavigationMenuItem[]
  cities: NavigationMenuItem[]
  airlines: NavigationMenuItem[]
  airports: NavigationMenuItem[]
  routes: NavigationMenuItem[]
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

/**
 * Создать данные для навигационного меню из популярных направлений
 * Извлекает уникальные страны, города, авиакомпании, аэропорты и маршруты
 */
export async function buildFlightNavigationData(
  payload: Payload,
  directions: NormalizedFlight[],
  locale: string = 'ru',
  limit: number = 7,
): Promise<FlightNavigationData> {
  console.log('[NAVIGATION] Building flight navigation data for', directions.length, 'directions')

  // Собираем уникальные коды
  const uniqueOrigins = new Set<string>()
  const uniqueDestinations = new Set<string>()
  const uniqueAirlines = new Set<string>()
  const uniqueOriginAirports = new Set<string>()
  const uniqueDestinationAirports = new Set<string>()

  directions.forEach((flight) => {
    uniqueOrigins.add(flight.origin)
    uniqueDestinations.add(flight.destination)
    if (flight.airline) uniqueAirlines.add(flight.airline)
    if (flight.originAirport) uniqueOriginAirports.add(flight.originAirport)
    if (flight.destinationAirport) uniqueDestinationAirports.add(flight.destinationAirport)
  })

  // Для корректного построения стран и маршрутов нужно иметь данные как по origin, так и по destination
  const allCityCodes = new Set<string>([...uniqueOrigins, ...uniqueDestinations])

  console.log('[NAVIGATION] Unique origins:', uniqueOrigins.size)
  console.log('[NAVIGATION] Unique destinations:', uniqueDestinations.size)
  console.log('[NAVIGATION] Unique airlines:', uniqueAirlines.size)
  console.log('[NAVIGATION] Unique airports:', uniqueOriginAirports.size + uniqueDestinationAirports.size)

  // Получаем полные данные городов (с populate для country)
  const citiesData = await payload.find({
    collection: 'cities',
    where: {
      iataCode: { in: Array.from(allCityCodes) },
    },
    limit: allCityCodes.size,
    locale,
    depth: 2, // Загружаем связанные данные country
  })

  console.log('[NAVIGATION] Loaded cities:', citiesData.docs.length)

  // Собираем уникальные страны из загруженных городов
  const countriesMap = new Map<string, { name: string; iataCode: string }>()
  const citiesMap = new Map<string, { name: string; countryCode: string }>()

  citiesData.docs.forEach((city) => {
    if (city.iataCode && city.name) {
      citiesMap.set(city.iataCode, {
        name: city.name,
        countryCode: city.countryCode || '',
      })

      // Если есть связанная страна
      if (city.country && typeof city.country === 'object' && 'isoCode' in city.country && 'name' in city.country) {
        const countryData = city.country as { isoCode: string; name: string }
        if (countryData.isoCode && countryData.name) {
          countriesMap.set(countryData.isoCode, {
            name: countryData.name,
            iataCode: countryData.isoCode,
          })
        }
      }
    }
  })

  console.log('[NAVIGATION] Unique countries from cities:', countriesMap.size)

  // Получаем данные авиакомпаний
  const airlinesData = await payload.find({
    collection: 'airlines',
    where: {
      iataCode: { in: Array.from(uniqueAirlines) },
    },
    limit: uniqueAirlines.size,
    locale,
  })

  console.log('[NAVIGATION] Loaded airlines:', airlinesData.docs.length)

  const airlinesMap = new Map<string, string>()
  airlinesData.docs.forEach((airline) => {
    if (airline.iataCode && airline.name) {
      airlinesMap.set(airline.iataCode, airline.name)
    }
  })

  // Получаем данные аэропортов
  const allAirportCodes = new Set([...uniqueOriginAirports, ...uniqueDestinationAirports])
  const airportsData = await payload.find({
    collection: 'airports',
    where: {
      iataCode: { in: Array.from(allAirportCodes) },
    },
    limit: allAirportCodes.size,
    locale,
  })

  console.log('[NAVIGATION] Loaded airports:', airportsData.docs.length)

  const airportsMap = new Map<string, string>()
  airportsData.docs.forEach((airport) => {
    if (airport.iataCode && airport.name) {
      airportsMap.set(airport.iataCode, airport.name)
    }
  })

  // Формируем популярные маршруты (destination-origin пары)
  const routesMap = new Map<string, { name: string; iataCode: string }>()
  directions.slice(0, limit).forEach((flight) => {
    const originCity = citiesMap.get(flight.origin)
    const destCity = citiesMap.get(flight.destination)

    if (originCity && destCity) {
      const routeCode = `${flight.destination}-${flight.origin}`
      routesMap.set(routeCode, {
        name: `${originCity.name} — ${destCity.name}`,
        iataCode: routeCode,
      })
    }
  })

  console.log('[NAVIGATION] Popular routes:', routesMap.size)

  // Формируем итоговые массивы (ограничиваем limit)
  const countries: NavigationMenuItem[] = Array.from(countriesMap.entries())
    .slice(0, limit)
    .map(([code, data]) => ({
      iataCode: code,
      name: data.name,
    }))

  const cities: NavigationMenuItem[] = Array.from(citiesMap.entries())
    .slice(0, limit)
    .map(([code, data]) => ({
      iataCode: code,
      name: data.name,
    }))

  const airlines: NavigationMenuItem[] = Array.from(airlinesMap.entries())
    .slice(0, limit)
    .map(([code, name]) => ({
      iataCode: code,
      name,
    }))

  const airports: NavigationMenuItem[] = Array.from(airportsMap.entries())
    .slice(0, limit)
    .map(([code, name]) => ({
      iataCode: code,
      name,
    }))

  const routes: NavigationMenuItem[] = Array.from(routesMap.values()).slice(0, limit)

  console.log('[NAVIGATION] Final counts - Countries:', countries.length, 'Cities:', cities.length, 'Airlines:', airlines.length, 'Airports:', airports.length, 'Routes:', routes.length)

  return {
    countries,
    cities,
    airlines,
    airports,
    routes,
  }
}

