// cms/src/integrations/travelpayouts/providers/aviasales/endpoints.ts

/**
 * Эндпоинты Travelpayouts Data API
 * Документация: https://support.travelpayouts.com/hc/ru/articles/203956163
 *
 * ⚠️ Приоритет: API v3 → v2 → v1
 * ⚠️ API v1 — DEPRECATED, использовать v3 эквиваленты
 */
export const AVIASALES_ENDPOINTS = {
  // ============================================
  // API v3 — ПРЕДПОЧТИТЕЛЬНЫЕ (используйте их!)
  // ============================================

  /**
   * Цены для конкретных дат (ОСНОВНОЙ)
   * Заменяет: v1/cheap, v1/direct, v1/city-directions, v2/latest
   */
  PRICES_FOR_DATES: '/aviasales/v3/prices_for_dates',

  /**
   * Сгруппированные цены (календарь/месяцы)
   * Заменяет: v1/calendar, v1/monthly
   */
  GROUPED_PRICES: '/aviasales/v3/grouped_prices',

  /**
   * Последние цены v3 (аналог v2/latest с расширением)
   */
  GET_LATEST_PRICES: '/aviasales/v3/get_latest_prices',

  /**
   * Спецпредложения (заменяет v2/special-offers)
   */
  GET_SPECIAL_OFFERS: '/aviasales/v3/get_special_offers',

  /**
   * Популярные направления В город (откуда летят)
   */
  GET_POPULAR_DIRECTIONS: '/aviasales/v3/get_popular_directions',

  /**
   * Поиск по диапазону цен
   */
  SEARCH_BY_PRICE_RANGE: '/aviasales/v3/search_by_price_range',

  // ============================================
  // API v2 — Совместимость (не deprecated)
  // ============================================

  /** Календарь цен на месяц */
  MONTH_MATRIX: '/v2/prices/month-matrix',

  /** Цены на ближайшие города */
  NEAREST_PLACES_MATRIX: '/v2/prices/nearest-places-matrix',

  /** Недельная матрица цен */
  WEEK_MATRIX: '/v2/prices/week-matrix',


  // ============================================
  // API v1 — Методы допустимые к использованию
  // ============================================

  /**
   * Получение популярных направлений по iata code города
   */
  CITY_DIRECTIONS: '/v1/city-directions',


  // ============================================
  // API v1 — DEPRECATED (не использовать в новом коде)
  // ============================================

  /**
   * @deprecated Использовать PRICES_FOR_DATES с direct=false, sorting=price
   */
  CHEAP_PRICES: '/v1/prices/cheap',

  /**
   * @deprecated Использовать PRICES_FOR_DATES с direct=true
   */
  DIRECT_PRICES: '/v1/prices/direct',

  /**
   * @deprecated Использовать GROUPED_PRICES с group_by=departure_at
   */
  CALENDAR_PRICES: '/v1/prices/calendar',

  /**
   * @deprecated Использовать GROUPED_PRICES с group_by=month (без departure_at)
   */
  MONTHLY_PRICES: '/v1/prices/monthly',

  /**
   * ❌ ПРЕКРАЩЁН с 14.03.2022 — не использовать!
   */
  // AIRLINE_DIRECTIONS: '/v1/airline-directions', // Не существует

  // ============================================
  // Утилиты
  // ============================================

  /** Определение местоположения пользователя по IP */
  WHEREAMI: '/whereami',
} as const;

export type AviasalesEndpoint =
  typeof AVIASALES_ENDPOINTS[keyof typeof AVIASALES_ENDPOINTS];

/**
 * Дефолтные значения согласно документации
 */
export const DEFAULTS = {
  CURRENCY: 'RUB',
  LIMIT: 30,
  MAX_LIMIT: 1000,
  PAGE: 1,
  SORTING: 'price' as const,
  TRIP_CLASS: 0 as const, // Эконом
  SHOW_TO_AFFILIATES: true,
  FLEXIBILITY: 0,
} as const;

/**
 * Mapping trip_class для понятных названий
 */
export const TRIP_CLASS_MAP = {
  0: 'economy',
  1: 'business',
  2: 'first',
} as const;

/**
 * Обратный mapping для запросов
 */
export const TRIP_CLASS_VALUE = {
  economy: 0,
  business: 1,
  first: 2,
} as const;

/**
 * Генерация deeplink на Aviasales с affiliate маркером
 *
 * @param origin - IATA код города вылета
 * @param destination - IATA код города прилёта
 * @param departDate - Дата вылета YYYY-MM-DD
 * @param returnDate - Дата возврата YYYY-MM-DD (опционально)
 * @param marker - Affiliate маркер
 * @returns URL для редиректа на Aviasales
 */
export function buildSearchUrl(
  origin: string,
  destination: string,
  departDate: string,
  returnDate?: string | null,
  marker?: string,
): string {
  // Формат даты для URL: DDMM (без года)
  const formatUrlDate = (date: string): string => {
    const [, month, day] = date.split('-');
    return `${day}${month}`;
  };

  const departFormatted = formatUrlDate(departDate);
  const returnFormatted = returnDate ? formatUrlDate(returnDate) : '';

  // Формат: /search/MOW2506LON0107
  // origin + departDate + destination + returnDate (если есть)
  const path = `/search/${origin}${departFormatted}${destination}${returnFormatted}1`;

  const url = new URL(path, 'https://www.aviasales.ru');

  if (marker) {
    url.searchParams.set('marker', marker);
  }

  return url.toString();
}

/**
 * Генерация URL для результата поиска (если есть link из API)
 */
export function buildBookingUrl(link: string, marker?: string): string {
  const baseUrl = 'https://www.aviasales.ru';
  const url = new URL(link, baseUrl);

  if (marker) {
    url.searchParams.set('marker', marker);
  }

  return url.toString();
}
