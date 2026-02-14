// cms/src/integrations/travelpayouts/providers/aviasales/transformers.ts

import { buildBookingUrl, buildSearchUrl } from './endpoints';
import { enrichWithBadges } from '../../utils/badges';
import type {
  // API v2 types
  RawLatestPrice,
  RawMonthMatrixPrice,
  RawNearestPlace,
  RawWeekMatrixPrice,
  // API v1 types
  RawCheapPrice,
  RawDirectPrice,
  RawCalendarPrice,
  RawCityDirection,
  RawMonthlyPrice,
  // API v3 types
  RawPriceForDate,
  RawGroupedPrice,
  RawLatestPriceV3,
  RawSpecialOffer,
  RawPopularOrigin,
  RawPriceRangeResult,
  // Normalized types
  NormalizedFlight,
  NormalizedDirection,
  NormalizedCalendarPrice,
} from './types';

/**
 * Генерировать уникальный ID билета
 * Детерминированный хэш для дедупликации
 */
function generateFlightId(
  origin: string,
  destination: string,
  departDate: string,
  price: number,
): string {
  return `${origin}-${destination}-${departDate}-${price}`.toLowerCase();
}

// ============================================
// API v2 TRANSFORMERS
// ============================================

/**
 * Трансформировать /v2/prices/latest → NormalizedFlight
 */
export function transformLatestPrice(
  raw: RawLatestPrice,
  currency: string,
  marker?: string,
): NormalizedFlight {
  const now = new Date();

  return {
    id: generateFlightId(raw.origin, raw.destination, raw.depart_date, raw.value),

    origin: raw.origin,
    destination: raw.destination,
    distance: raw.distance,

    departDate: raw.depart_date,
    returnDate: raw.return_date || null,

    price: raw.value,
    currency,
    tripClass: raw.trip_class,

    transfers: raw.number_of_changes,

    actual: raw.actual,
    foundAt: new Date(raw.found_at),
    fetchedAt: now,

    bookingUrl: buildSearchUrl(
      raw.origin,
      raw.destination,
      raw.depart_date,
      raw.return_date || null,
      marker,
    ),
    badges: [], // Будет заполнено позже через enrichWithBadges
  };
}

/**
 * Трансформировать массив /v2/prices/latest
 */
export function transformLatestPrices(
  raw: RawLatestPrice[],
  currency: string,
  marker?: string,
): NormalizedFlight[] {
  if (!Array.isArray(raw)) {
    console.error('[transformLatestPrices] Invalid input: raw is not an array', typeof raw);
    return [];
  }
  const flights = raw.map((price) => transformLatestPrice(price, currency, marker));
  // Обогащаем бейджами
  return enrichWithBadges(flights);
}

/**
 * Трансформировать /v2/prices/month-matrix → NormalizedCalendarPrice
 */
export function transformMonthMatrixPrice(
  raw: RawMonthMatrixPrice,
  currency: string,
): NormalizedCalendarPrice {
  return {
    date: raw.depart_date,
    price: raw.value,
    currency,
    origin: raw.origin,
    destination: raw.destination,
    transfers: raw.number_of_changes,
    tripClass: raw.trip_class,
    distance: raw.distance,
    returnDate: raw.return_date || null,
    actual: raw.actual,
    fetchedAt: new Date(),
  };
}

/**
 * Трансформировать массив /v2/prices/month-matrix
 */
export function transformMonthMatrix(
  raw: RawMonthMatrixPrice[],
  currency: string,
): NormalizedCalendarPrice[] {
  if (!Array.isArray(raw)) {
    console.error('[transformMonthMatrix] Invalid input: raw is not an array', typeof raw);
    return [];
  }
  return raw
    .map((price) => transformMonthMatrixPrice(price, currency))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Трансформировать /v2/prices/nearest-places-matrix → NormalizedFlight
 */
export function transformNearestPlace(
  raw: RawNearestPlace,
  currency: string,
  marker?: string,
): NormalizedFlight {
  const now = new Date();

  // Рассчитать время прибытия
  let arrivalDate: string | undefined;
  if (raw.depart_date && raw.duration) {
    const departTime = new Date(raw.depart_date);
    const arrivalTime = new Date(departTime.getTime() + raw.duration * 60 * 1000);
    arrivalDate = arrivalTime.toISOString();
  }

  return {
    id: generateFlightId(raw.origin, raw.destination, raw.depart_date, raw.value),

    origin: raw.origin,
    destination: raw.destination,
    distance: raw.distance,

    departDate: raw.depart_date,
    returnDate: raw.return_date || null,

    price: raw.value,
    currency,
    tripClass: raw.trip_class,

    transfers: raw.number_of_changes,
    duration: raw.duration || undefined,
    arrivalDate,
    gate: raw.gate,

    actual: raw.actual,
    foundAt: new Date(raw.found_at),
    fetchedAt: now,

    bookingUrl: buildSearchUrl(
      raw.origin,
      raw.destination,
      raw.depart_date,
      raw.return_date,
      marker,
    ),
    badges: [],
  };
}

/**
 * Трансформировать массив /v2/prices/nearest-places-matrix
 */
export function transformNearestPlaces(
  raw: RawNearestPlace[],
  currency: string,
  marker?: string,
): NormalizedFlight[] {
  if (!Array.isArray(raw)) {
    console.error('[transformNearestPlaces] Invalid input: raw is not an array', typeof raw);
    return [];
  }
  return raw.map((price) => transformNearestPlace(price, currency, marker));
}

/**
 * Трансформировать /v2/prices/week-matrix → NormalizedCalendarPrice
 */
export function transformWeekMatrix(
  raw: RawWeekMatrixPrice[],
  currency: string,
): NormalizedCalendarPrice[] {
  if (!Array.isArray(raw)) {
    console.error('[transformWeekMatrix] Invalid input: raw is not an array', typeof raw);
    return [];
  }
  return raw
    .map((price) => ({
      date: price.depart_date,
      price: price.value,
      currency,
      origin: price.origin,
      destination: price.destination,
      transfers: price.number_of_changes,
      tripClass: price.trip_class,
      distance: price.distance,
      returnDate: price.return_date || null,
      actual: price.actual,
      fetchedAt: new Date(),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

// ============================================
// API v1 TRANSFORMERS (для совместимости)
// ============================================

/**
 * Трансформировать /v1/prices/cheap (вложенная структура)
 */
export function transformCheapPrices(
  raw: Record<string, Record<string, RawCheapPrice>>,
  currency: string,
  origin: string,
  marker?: string,
): NormalizedFlight[] {
  const results: NormalizedFlight[] = [];
  const now = new Date();

  for (const [destination, byTransfers] of Object.entries(raw)) {
    for (const [transferKey, price] of Object.entries(byTransfers)) {
      const departDate = price.departure_at.split('T')[0]; // Extract YYYY-MM-DD

      results.push({
        id: generateFlightId(origin, destination, departDate, price.price),
        origin,
        destination,
        departDate: price.departure_at,
        returnDate: price.return_at,
        price: price.price,
        currency,
        tripClass: 0, // v1 API — только эконом
        airline: price.airline,
        flightNumber: String(price.flight_number),
        transfers: parseInt(transferKey, 10) || 0,
        actual: new Date(price.expires_at) > now,
        foundAt: now,
        fetchedAt: now,
        bookingUrl: buildSearchUrl(origin, destination, departDate, null, marker),
        badges: [],
      });
    }
  }

  return results.sort((a, b) => a.price - b.price);
}

/**
 * Трансформировать /v1/prices/direct
 */
export function transformDirectPrices(
  raw: Record<string, Record<string, RawDirectPrice>>,
  currency: string,
  origin: string,
  marker?: string,
): NormalizedFlight[] {
  // Структура идентична cheap, но все transfers = 0
  return transformCheapPrices(raw, currency, origin, marker).map((flight) => ({
    ...flight,
    transfers: 0,
  }));
}

/**
 * Трансформировать /v1/prices/calendar
 */
export function transformCalendarPrices(
  raw: Record<string, RawCalendarPrice>,
  currency: string,
): NormalizedCalendarPrice[] {
  return Object.entries(raw)
    .map(([date, price]) => ({
      date,
      price: price.price,
      currency,
      origin: price.origin,
      destination: price.destination,
      airline: price.airline,
      transfers: price.transfers,
      tripClass: 0 as const,
      returnDate: price.return_at,
      actual: new Date(price.expires_at) > new Date(),
      fetchedAt: new Date(),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Трансформировать /v1/city-directions → NormalizedDirection
 */
export function transformCityDirection(
  raw: RawCityDirection,
  currency: string,
  _marker?: string,
): NormalizedDirection {
  const departDate = raw.departure_at.split('T')[0];

  return {
    id: generateFlightId(raw.origin, raw.destination, departDate, raw.price),
    origin: raw.origin,
    destination: raw.destination,
    price: raw.price,
    currency,
    airline: raw.airline,
    transfers: raw.transfers,
    departDate: raw.departure_at,
    returnDate: raw.return_at,
    expiresAt: new Date(raw.expires_at),
    fetchedAt: new Date(),
    badges: [],
  };
}

/**
 * Трансформировать объект /v1/city-directions в массив
 */
export function transformCityDirections(
  raw: Record<string, RawCityDirection>,
  currency: string,
  _marker?: string,
): NormalizedDirection[] {
  if (!raw || typeof raw !== 'object') {
    console.error('[transformCityDirections] Invalid input: raw is not an object', typeof raw);
    return [];
  }
  const directions = Object.values(raw)
    .map((dir) => transformCityDirection(dir, currency, _marker))
    .sort((a, b) => a.price - b.price);
  
  // Обогащаем бейджами
  return enrichWithBadges(directions);
}

/**
 * Трансформировать /v1/prices/monthly
 */
export function transformMonthlyPrices(
  raw: Record<string, RawMonthlyPrice>,
  currency: string,
): NormalizedCalendarPrice[] {
  return Object.entries(raw)
    .map(([month, price]) => ({
      date: month, // YYYY-MM
      price: price.price,
      currency,
      origin: price.origin,
      destination: price.destination,
      airline: price.airline,
      transfers: price.transfers,
      tripClass: 0 as const,
      returnDate: price.return_at,
      actual: new Date(price.expires_at) > new Date(),
      fetchedAt: new Date(),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

// ============================================
// API v3 TRANSFORMERS (ПРЕДПОЧТИТЕЛЬНЫЕ)
// ============================================

/**
 * Трансформировать /aviasales/v3/prices_for_dates
 * Основной трансформер для поиска по датам
 */
export function transformPricesForDates(
  raw: RawPriceForDate[],
  currency: string,
  marker?: string,
): NormalizedFlight[] {
  // Валидация данных
  if (!Array.isArray(raw)) {
    console.error('[transformPricesForDates] Invalid input: raw is not an array', typeof raw);
    return [];
  }

  const now = new Date();

  const flights = raw.map((price) => {
    // Рассчитать время прибытия на основе departDate + duration (в минутах)
    let arrivalDate: string | undefined;
    if (price.departure_at && price.duration) {
      const departTime = new Date(price.departure_at);
      const arrivalTime = new Date(departTime.getTime() + price.duration * 60 * 1000);
      arrivalDate = arrivalTime.toISOString();
    }

    return {
      id: generateFlightId(
        price.origin,
        price.destination,
        price.departure_at.split('T')[0],
        price.price,
      ),
      origin: price.origin,
      originAirport: price.origin_airport,
      destination: price.destination,
      destinationAirport: price.destination_airport,
      departDate: price.departure_at,
      returnDate: price.return_at || null,
      price: price.price,
      currency,
      tripClass: 0 as const,
      airline: price.airline,
      flightNumber: price.flight_number,
      transfers: price.transfers,
      duration: price.duration,
      arrivalDate,
      actual: true,
      foundAt: now,
      fetchedAt: now,
      bookingUrl: buildBookingUrl(price.link, marker),
      badges: [], // Будет заполнено позже
    };
  });

  // Обогащаем бейджами
  return enrichWithBadges(flights);
}

/**
 * Трансформировать /aviasales/v3/grouped_prices
 * Для календаря и группировки по месяцам
 */
export function transformGroupedPrices(
  raw: Record<string, RawGroupedPrice>,
  currency: string,
): NormalizedCalendarPrice[] {
  if (!raw || typeof raw !== 'object') {
    console.error('[transformGroupedPrices] Invalid input: raw is not an object', typeof raw);
    return [];
  }
  return Object.entries(raw)
    .map(([date, price]) => ({
      date,
      price: price.price,
      currency,
      origin: price.origin,
      destination: price.destination,
      airline: price.airline,
      transfers: price.transfers,
      duration: price.duration,
      tripClass: 0 as const,
      returnDate: price.return_at || null,
      actual: true,
      fetchedAt: new Date(),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Трансформировать /aviasales/v3/get_latest_prices
 */
export function transformLatestPricesV3(
  raw: RawLatestPriceV3[],
  currency: string,
  marker?: string,
): NormalizedFlight[] {
  const now = new Date();

  return raw.map((price) => {
    // Рассчитать время прибытия
    let arrivalDate: string | undefined;
    if (price.depart_date && price.duration) {
      const departTime = new Date(price.depart_date);
      const arrivalTime = new Date(departTime.getTime() + price.duration * 60 * 1000);
      arrivalDate = arrivalTime.toISOString();
    }

    return {
      id: generateFlightId(
        price.origin,
        price.destination,
        price.depart_date,
        price.value,
      ),
      origin: price.origin,
      destination: price.destination,
      distance: price.distance,
      departDate: price.depart_date,
      returnDate: price.return_date || null,
      price: price.value,
      currency,
      tripClass: price.trip_class || 0,
      transfers: price.number_of_changes,
      duration: price.duration,
      arrivalDate,
      actual: price.actual,
      foundAt: new Date(price.found_at),
      fetchedAt: now,
      bookingUrl: buildSearchUrl(
        price.origin,
        price.destination,
        price.depart_date,
        price.return_date || null,
        marker,
      ),
      badges: [],
    };
  });
}

/**
 * Трансформировать /aviasales/v3/get_special_offers
 */
export function transformSpecialOffers(
  raw: RawSpecialOffer[],
  currency: string,
  marker?: string,
): NormalizedFlight[] {
  if (!Array.isArray(raw)) {
    console.error('[transformSpecialOffers] Invalid input: raw is not an array', typeof raw);
    return [];
  }
  const now = new Date();

  return raw.map((offer) => {
    // Рассчитать время прибытия
    let arrivalDate: string | undefined;
    if (offer.departure_at && offer.duration) {
      const departTime = new Date(offer.departure_at);
      const arrivalTime = new Date(departTime.getTime() + offer.duration * 60 * 1000);
      arrivalDate = arrivalTime.toISOString();
    }

    return {
      id: generateFlightId(
        offer.origin,
        offer.destination,
        offer.departure_at.split('T')[0],
        offer.price,
      ),
      origin: offer.origin,
      originAirport: offer.origin_airport,
      destination: offer.destination,
      destinationAirport: offer.destination_airport,
      departDate: offer.departure_at,
      returnDate: offer.return_at || null,
      price: offer.price,
      currency,
      tripClass: 0 as const,
      airline: offer.airline,
      flightNumber: offer.flight_number,
      transfers: 0,
      duration: offer.duration,
      arrivalDate,
      actual: true,
      foundAt: now,
      fetchedAt: now,
      bookingUrl: buildBookingUrl(offer.link, marker),
      badges: [],
    };
  });
}

/**
 * Трансформировать /aviasales/v3/get_popular_directions
 * Направления В указанный город (откуда летят)
 */
export function transformPopularDirections(
  raw: RawPopularOrigin[],
  currency: string,
  _marker?: string,
): NormalizedDirection[] {
  if (!Array.isArray(raw)) {
    console.error('[transformPopularDirections] Invalid input: raw is not an array', typeof raw);
    return [];
  }
  const now = new Date();

  const directions = raw
    .map((dir) => {
      // Рассчитать время прибытия на основе времени вылета и средней длительности
      // Для популярных направлений duration обычно недоступен, используем returnDate как примерную дату прибытия
      let arrivalDate: string | undefined;
      if (dir.departure_at && dir.return_at) {
        // Если есть обратный рейс, берем середину между вылетом и возвратом как приблизительное прибытие
        const departTime = new Date(dir.departure_at);
        const returnTime = new Date(dir.return_at);
        const estimatedArrival = new Date(departTime.getTime() + (returnTime.getTime() - departTime.getTime()) / 2);
        arrivalDate = estimatedArrival.toISOString();
      }

      return {
        id: generateFlightId(
          dir.city_iata,
          '', // destination неизвестен из raw
          dir.departure_at?.split('T')[0] || '',
          dir.price,
        ),
        origin: dir.city_iata,
        destination: '', // Заполнить из контекста запроса
        price: dir.price,
        currency,
        transfers: 0,
        departDate: dir.departure_at,
        returnDate: dir.return_at || null,
        arrivalDate,
        expiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000), // +7 дней
        fetchedAt: now,
        badges: [],
      };
    })
    .sort((a, b) => a.price - b.price);

  // Обогащаем бейджами
  return enrichWithBadges(directions);
}

/**
 * Трансформировать /aviasales/v3/search_by_price_range
 */
export function transformSearchByPriceRange(
  raw: RawPriceRangeResult[],
  currency: string,
  marker?: string,
): NormalizedFlight[] {
  if (!Array.isArray(raw)) {
    console.error('[transformSearchByPriceRange] Invalid input: raw is not an array', typeof raw);
    return [];
  }
  const now = new Date();

  return raw.map((price) => {
    // Рассчитать время прибытия
    let arrivalDate: string | undefined;
    if (price.departure_at && price.duration) {
      const departTime = new Date(price.departure_at);
      const arrivalTime = new Date(departTime.getTime() + price.duration * 60 * 1000);
      arrivalDate = arrivalTime.toISOString();
    }

    return {
      id: generateFlightId(
        price.origin_code,
        price.destination_code,
        price.departure_at.split('T')[0],
        price.price,
      ),
      origin: price.origin_code,
      originAirport: price.origin_airport,
      destination: price.destination_code,
      destinationAirport: price.destination_airport,
      departDate: price.departure_at,
      returnDate: null,
      price: price.price,
      currency,
      tripClass: 0 as const,
      transfers: price.transfers,
      duration: price.duration,
      arrivalDate,
      actual: true,
      foundAt: now,
      fetchedAt: now,
      bookingUrl: buildBookingUrl(price.link, marker),
      badges: [],
    };
  });
}
