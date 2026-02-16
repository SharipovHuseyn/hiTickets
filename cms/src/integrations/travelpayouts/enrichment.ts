// cms/src/integrations/travelpayouts/enrichment.ts

import type { Payload } from 'payload'
import type { NormalizedFlight, NormalizedDirection } from './providers/aviasales/types'

/**
 * Обогащённая информация об аэропорте
 */
export interface EnrichedAirport {
  iataCode: string
  name: string | null
}

/**
 * Обогащённая информация о городе
 */
export interface EnrichedCity {
  iataCode: string
  name: string | null
}

/**
 * Обогащённая информация об авиакомпании
 */
export interface EnrichedAirline {
  iataCode: string
  name: string | null
  slug: string | null
}

/**
 * Обогащённый рейс с полными названиями
 */
export interface EnrichedFlight extends Omit<NormalizedFlight, 'origin' | 'destination' | 'airline' | 'originAirport' | 'destinationAirport'> {
  origin: EnrichedCity
  originAirport?: EnrichedAirport
  origin_country_code?: string // ISO код страны origin (added for aggregation)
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
  iataCode: string
  name: string | null
}

/**
 * Элемент навигационного меню
 */
export interface NavigationMenuItem {
  iataCode: string
  name: string
  minPrice?: number
  currency?: string
}

/**
 * Популярный маршрут с destination и origin
 */
export interface NavigationRoute {
  destination: NavigationMenuItem
  origin: NavigationMenuItem
}

/**
 * Популярный маршрут с ценой для страницы /flights/routes
 */
export interface PopularRoute {
  origin: {
    iataCode: string
    name: string
  }
  destination: {
    iataCode: string
    name: string
  }
  price: number
  currency: string
}

/**
 * Данные для навигационного меню FlightsNavigationMenu
 */
export interface FlightNavigationData {
  countries: NavigationMenuItem[]
  cities: NavigationMenuItem[]
  airlines: NavigationMenuItem[]
  airports: NavigationMenuItem[]
  routes: NavigationRoute[] // Маршруты с destination и origin
}

/**
 * Кэш для запросов к БД (в рамках одного запроса)
 */
interface EnrichmentCache {
  airports: Map<string, string | null>
  cities: Map<string, string | null>
  airlines: Map<string, { name: string | null; slug: string | null } | null>
}

/**
 * Получить название города по IATA-коду
 */
async function getCityName(
  payload: Payload,
  iataCode: string,
  cache: EnrichmentCache,
): Promise<string | null> {
  const cityData = cache.cities.get(iataCode) as any
  if (cityData) {
    return typeof cityData === 'string' ? cityData : (cityData.name || null)
  }

  try {
    const result = await payload.find({
      collection: 'cities',
      where: { iataCode: { equals: iataCode } },
      limit: 1,
      locale: 'ru', // Используем русскую локаль по умолчанию
    })

    const city = result.docs[0]
    const data = {
      name: city?.name || null,
      countryCode: city?.countryCode || null,
    }
    cache.cities.set(iataCode, data as any)
    return data.name
  } catch (error) {
    console.error(`Error fetching city ${iataCode}:`, error)
    cache.cities.set(iataCode, { name: null, countryCode: null } as any)
    return null
  }
}

/**
 * Получить код страны города по IATA-коду
 */
function getCityCountryCode(
  iataCode: string,
  cache: EnrichmentCache,
): string | null {
  const cityData = cache.cities.get(iataCode) as any
  if (cityData && typeof cityData === 'object') {
    return cityData.countryCode || null
  }
  return null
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
 * Получить название и slug авиакомпании по IATA-коду
 */
async function getAirlineData(
  payload: Payload,
  iataCode: string,
  cache: EnrichmentCache,
): Promise<{ name: string | null; slug: string | null } | null> {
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

    const data = {
      name: result.docs[0]?.name || null,
      slug: result.docs[0]?.slug || null,
    }
    cache.airlines.set(iataCode, data)
    return data
  } catch (error) {
    console.error(`Error fetching airline ${iataCode}:`, error)
    cache.airlines.set(iataCode, null)
    return null
  }
}

/**
 * Обогатить массив рейсов полными названиями из БД
 * @param locale - Locale for city/airport/airline names (default: 'ru')
 */
export async function enrichFlights(
  payload: Payload,
  flights: NormalizedFlight[],
  locale: string = 'ru',
): Promise<EnrichedFlight[]> {  console.log('[ENRICHMENT] Starting enrichment for', flights.length, 'flights', 'locale:', locale);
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
    console.log('[ENRICHMENT] Loading cities:', Array.from(cityCodes).length);
    const citiesResult = await payload.find({
      collection: 'cities',
      where: { iataCode: { in: Array.from(cityCodes) } },
      limit: cityCodes.size,
      locale: locale as 'ru' | 'en',
    });
    console.log('[ENRICHMENT] Found cities:', citiesResult.docs.length);
    citiesResult.docs.forEach((city) => {
      if (city.iataCode) {
        // Store both name and countryCode (ISO code)
        cache.cities.set(city.iataCode, {
          name: city.name,
          countryCode: city.countryCode || null,
        } as any)
      }
    })
  }

  // Предзагрузить все аэропорты пакетно
  if (airportCodes.size > 0) {
    console.log('[ENRICHMENT] Loading airports:', Array.from(airportCodes).length);
    const airportsResult = await payload.find({
      collection: 'airports',
      where: { iataCode: { in: Array.from(airportCodes) } },
      limit: airportCodes.size,
      locale: locale as 'ru' | 'en',
    })
    airportsResult.docs.forEach((airport) => {
      if (airport.iataCode) {
        cache.airports.set(airport.iataCode, airport.name)
      }
    })
  }

  // Предзагрузить все авиакомпании пакетно
  if (airlineCodes.size > 0) {
    console.log('[ENRICHMENT] Loading airlines:', Array.from(airlineCodes).length);
    const airlinesResult = await payload.find({
      collection: 'airlines',
      where: { iataCode: { in: Array.from(airlineCodes) } },
      limit: airlineCodes.size,
      locale: locale as 'ru' | 'en',
    })
    airlinesResult.docs.forEach((airline) => {
      if (airline.iataCode) {
        cache.airlines.set(airline.iataCode, {
          name: airline.name,
          slug: airline.slug,
        })
      }
    })
  }

  // Обогатить каждый рейс
  const enrichedFlights = await Promise.all(
    flights.map(async (flight) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const enriched: any = {
        ...flight,
        origin: {
          iataCode: flight.origin,
          name: await getCityName(payload, flight.origin, cache),
        },
        origin_country_code: getCityCountryCode(flight.origin, cache),
        destination: {
          iataCode: flight.destination,
          name: await getCityName(payload, flight.destination, cache),
        },
      }

      if (flight.originAirport) {
        enriched.originAirport = {
          iataCode: flight.originAirport,
          name: await getAirportName(payload, flight.originAirport, cache),
        }
      }

      if (flight.destinationAirport) {
        enriched.destinationAirport = {
          iataCode: flight.destinationAirport,
          name: await getAirportName(payload, flight.destinationAirport, cache),
        }
      }

      if (flight.airline) {
        const airlineData = await getAirlineData(payload, flight.airline, cache)
        enriched.airline = {
          iataCode: flight.airline,
          name: airlineData?.name || null,
          slug: airlineData?.slug || null,
        }
      }

      return enriched as EnrichedFlight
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
        cache.airlines.set(airline.iataCode, {
          name: airline.name,
          slug: airline.slug || null,
        })
      }
    })
  }

  // Обогатить каждое направление
  const enrichedDirections = await Promise.all(
    directions.map(async (dir) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const enriched: any = {
        ...dir,
        origin: {
          iataCode: dir.origin,
          name: await getCityName(payload, dir.origin, cache),
        },
        destination: {
          iataCode: dir.destination,
          name: await getCityName(payload, dir.destination, cache),
        },
      }

      if (dir.airline) {
        const airlineData = await getAirlineData(payload, dir.airline, cache)
        enriched.airline = {
          iataCode: dir.airline,
          name: airlineData?.name || null,
          slug: airlineData?.slug || null,
        }
      }

      return enriched as EnrichedDirection
    }),
  )

  return enrichedDirections
}

/**
 * Создать данные для навигационного меню из популярных направлений (v1/city-directions)
 * Извлекает уникальные страны, города, авиакомпании, аэропорты и маршруты
 *
 * @param payload - Payload CMS instance
 * @param directions - Объект из v1/city-directions: { "AER": {...}, "CDG": {...} }
 * @param originIataCode - IATA код города отправления (для маршрутов)
 * @param locale - Локаль (ru, en)
 * @param limit - Максимальное количество элементов в каждой категории
 * @param currency - Валюта (RUB, USD, EUR) для цен
 */
export async function buildFlightNavigationData(
  payload: Payload,
  directions: Record<string, { price?: number; airline?: string; destination?: string }>,
  originIataCode: string,
  locale: string = 'ru',
  limit: number = 7,
  currency: string = 'RUB',
): Promise<FlightNavigationData> {
  console.log('[NAVIGATION] Building flight navigation data for', Object.keys(directions).length, 'directions');

  // Собираем уникальные коды destinations
  const destinationCodes = new Set<string>(Object.keys(directions));

  console.log('[NAVIGATION] Unique destinations:', destinationCodes.size);

  // Получаем полные данные городов (с populate для country)
  const citiesData = await payload.find({
    collection: 'cities',
    where: {
      iataCode: { in: Array.from(destinationCodes) },
    },
    limit: destinationCodes.size,
    locale: locale as 'ru' | 'en',
    depth: 2, // Загружаем связанные данные country
  });

  console.log('[NAVIGATION] Loaded cities:', citiesData.docs.length);

  // Собираем уникальные страны из загруженных городов
  const countriesMap = new Map<string, { name: string; iataCode: string; minPrice?: number }>();
  const citiesMap = new Map<string, { name: string; countryCode: string }>();

  citiesData.docs.forEach((city) => {
    if (city.iataCode && city.name) {
      citiesMap.set(city.iataCode, {
        name: city.name,
        countryCode: city.countryCode || '',
      });

      // Если есть связанная страна
      if (city.country && typeof city.country === 'object' && 'isoCode' in city.country && 'name' in city.country) {
        const countryData = city.country as { isoCode: string; name: string };
        if (countryData.isoCode && countryData.name) {
          countriesMap.set(countryData.isoCode, {
            name: countryData.name,
            iataCode: countryData.isoCode,
          });
        }
      } else {
        console.info(`[NAVIGATION] ❌ No country object for city ${city.iataCode}`);
      }
    }
  });

  console.log('[NAVIGATION] Unique countries from cities:', countriesMap.size);

  // Агрегируем минимальные цены для стран из направлений
  Object.entries(directions).forEach(([destinationCode, direction]) => {
    const cityData = citiesMap.get(destinationCode);
    if (cityData && cityData.countryCode && direction.price !== undefined) {
      const countryData = countriesMap.get(cityData.countryCode);
      if (countryData) {
        // Обновляем минимальную цену если текущая цена меньше или цена еще не установлена
        if (countryData.minPrice === undefined || direction.price < countryData.minPrice) {
          countryData.minPrice = direction.price;
          countriesMap.set(cityData.countryCode, countryData);
        }
      }
    }
  });

  console.log('[NAVIGATION] Enriched countries with min prices');

  // Собираем уникальные авиакомпании и аэропорты из directions
  const uniqueAirlines = new Set<string>();

  Object.values(directions).forEach((direction) => {
    if (direction.airline) uniqueAirlines.add(direction.airline);
    if (direction.destination) {
      // v1/city-directions содержит destination как IATA код города
      // нужны аэропорты destination городов
      // для этого нужно найти аэропорты в коллекции или использовать city code как airport code
    }
  });

  // Получаем данные авиакомпаний
  const airlinesData = await payload.find({
    collection: 'airlines',
    where: {
      iataCode: { in: Array.from(uniqueAirlines) },
    },
    limit: uniqueAirlines.size,
    locale: locale as 'ru' | 'en',
  });

  console.log('[NAVIGATION] Loaded airlines:', airlinesData.docs.length);

  const airlinesMap = new Map<string, string>();
  airlinesData.docs.forEach((airline) => {
    if (airline.iataCode && airline.name) {
      airlinesMap.set(airline.iataCode, airline.name);
    }
  });

  // Получаем данные аэропортов для destination городов
  const airportsData = await payload.find({
    collection: 'airports',
    where: {
      iataCode: { in: Array.from(destinationCodes) },
    },
    limit: destinationCodes.size,
    locale: locale as 'ru' | 'en',
  });

  console.log('[NAVIGATION] Loaded airports:', airportsData.docs.length);

  const airportsMap = new Map<string, string>();
  airportsData.docs.forEach((airport) => {
    if (airport.iataCode && airport.name) {
      airportsMap.set(airport.iataCode, airport.name);
    }
  });

  // Получаем origin город для маршрутов
  let originCityName = originIataCode;
  try {
    const originCityData = await payload.find({
      collection: 'cities',
      where: { iataCode: { equals: originIataCode } },
      limit: 1,
      locale: locale as 'ru' | 'en',
    });
    if (originCityData.docs.length > 0) {
      originCityName = originCityData.docs[0].name || originIataCode;
    }
  } catch (error) {
    console.error(`[NAVIGATION] Error fetching origin city ${originIataCode}:`, error);
  }

  // Формируем популярные маршруты
  const routesArray: NavigationRoute[] = [];
  Object.entries(directions).slice(0, limit).forEach(([destinationCode, _direction]) => {
    const destCity = citiesMap.get(destinationCode);

    if (destCity) {
      routesArray.push({
        destination: {
          iataCode: destinationCode,
          name: destCity.name,
        },
        origin: {
          iataCode: originIataCode,
          name: originCityName,
        },
      });
    }
  });

  console.log('[NAVIGATION] Popular routes:', routesArray.length);

  // Формируем итоговые массивы (ограничиваем limit)
  const countries: NavigationMenuItem[] = Array.from(countriesMap.entries())
    .slice(0, limit)
    .map(([code, data]) => ({
      iataCode: code,
      name: data.name,
      minPrice: data.minPrice,
      currency: data.minPrice !== undefined ? currency : undefined,
    }));

  const cities: NavigationMenuItem[] = Array.from(citiesMap.entries())
    .slice(0, limit)
    .map(([code, data]) => ({
      iataCode: code,
      name: data.name,
    }));

  const airlines: NavigationMenuItem[] = Array.from(airlinesMap.entries())
    .slice(0, 12)
    .map(([code, name]) => ({
      iataCode: code,
      name,
    }));

  const airports: NavigationMenuItem[] = Array.from(airportsMap.entries())
    .slice(0, limit)
    .map(([code, name]) => ({
      iataCode: code,
      name,
    }));

  const routes: NavigationRoute[] = routesArray.slice(0, limit);

  return {
    countries,
    cities,
    airlines,
    airports,
    routes,
  };
}

/**
 * Создать обогащённые данные популярных маршрутов для страницы /flights/routes
 * Возвращает массив маршрутов с origin/destination names и ценами,
 * отсортированный по первой букве названия города назначения (А-Я, A-Z)
 *
 * @param payload - Payload CMS instance
 * @param directions - Объект из v1/city-directions: { "AER": {...}, "CDG": {...} }
 * @param originIataCode - IATA код города отправления
 * @param currency - Валюта (RUB, USD, EUR)
 * @param locale - Локаль (ru, en)
 */
export async function buildPopularRoutesData(
  payload: Payload,
  directions: Record<string, { price?: number; origin?: string; destination?: string }>,
  originIataCode: string,
  currency: string = 'RUB',
  locale: string = 'ru',
): Promise<PopularRoute[]> {
  console.log('[POPULAR_ROUTES] Building popular routes for', Object.keys(directions).length, 'directions from', originIataCode);

  // Собираем все IATA коды городов (origin + destinations)
  const destinationCodes = new Set<string>(Object.keys(directions));
  const allCityCodes = new Set<string>([originIataCode, ...destinationCodes]);

  // Загружаем все города одним запросом
  const citiesData = await payload.find({
    collection: 'cities',
    where: {
      iataCode: { in: Array.from(allCityCodes) },
    },
    limit: allCityCodes.size,
    locale: locale as 'ru' | 'en',
  });

  console.log('[POPULAR_ROUTES] Loaded cities:', citiesData.docs.length);

  // Создаём маппинг iataCode -> name
  const citiesMap = new Map<string, string>();
  citiesData.docs.forEach((city) => {
    if (city.iataCode && city.name) {
      citiesMap.set(city.iataCode, city.name);
    }
  });

  // Получаем название origin города
  const originName = citiesMap.get(originIataCode) || originIataCode;

  // Формируем массив маршрутов
  const routes: PopularRoute[] = [];
  
  Object.entries(directions).forEach(([destinationCode, direction]) => {
    const destinationName = citiesMap.get(destinationCode);
    
    // Пропускаем если нет названия или цены
    if (!destinationName || direction.price === undefined) {
      console.log(`[POPULAR_ROUTES] Skipping ${destinationCode}: no name or price`);
      return;
    }

    routes.push({
      origin: {
        iataCode: originIataCode,
        name: originName,
      },
      destination: {
        iataCode: destinationCode,
        name: destinationName,
      },
      price: direction.price,
      currency,
    });
  });

  console.log('[POPULAR_ROUTES] Built', routes.length, 'routes before sorting');

  // Сортируем по первой букве названия destination city (А-Я, A-Z)
  routes.sort((a, b) => {
    const nameA = a.destination.name.toLowerCase();
    const nameB = b.destination.name.toLowerCase();
    return nameA.localeCompare(nameB, locale, { sensitivity: 'base' });
  });

  console.log('[POPULAR_ROUTES] Sorted', routes.length, 'routes by destination name');

  return routes;
}
