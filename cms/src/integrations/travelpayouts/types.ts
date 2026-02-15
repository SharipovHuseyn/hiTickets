// cms/src/integrations/travelpayouts/types.ts

/**
 * Конфигурация провайдера API
 */
export interface ProviderConfig {
  name: string;
  baseUrl: string;
  token: string;
  marker?: string;
  timeout?: number;   // мс, default 10000
  retries?: number;   // default 3
}

/**
 * Опции кеширования запроса
 */
export interface CacheOptions {
  key: string;
  ttl: number;                    // секунды
  staleWhileRevalidate?: boolean; // использовать устаревшие данные при ошибке
  disableL2?: boolean;            // отключить L2 (MongoDB) кеш (для page endpoints)
}

/**
 * Обёртка ответа с метаданными кеша
 */
export interface CachedResponse<T> {
  data: T;
  fromCache: boolean;
  cachedAt?: Date;
  expiresAt?: Date;
  isStale?: boolean;
}

/**
 * Статус rate limiter
 */
export interface RateLimitStatus {
  remaining: number;
  total: number;
  resetAt: Date;
  isLimited: boolean;
}

/**
 * Унифицированный API ответ
 */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
  meta?: ResponseMeta;
}

export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}

export interface ResponseMeta {
  requestId: string;
  duration: number;      // мс
  fromCache: boolean;
  provider: string;
}

/**
 * TTL конфигурация по типам данных (в секундах)
 * Основано на документации Travelpayouts API:
 * - v3/prices_for_dates, grouped_prices: данные 48 часов → кеш 24 часа
 * - v3/get_special_offers, search_by_price_range, get_popular_directions: 7 дней
 * - v1/city-directions, v1/prices/*: 7 дней
 */
export const CACHE_TTL = {
  // Aviasales v3 - данные 48 часов, кешируем 24 часа
  'flights.prices.v3.dates': 60 * 60 * 24,      // 24 часа (данные актуальны 48ч)
  'flights.prices.v3.grouped': 60 * 60 * 24,    // 24 часа (данные актуальны 48ч)
  'flights.prices.v3.latest': 60 * 60 * 24,     // 24 часа

  // Aviasales v3 - данные 7 дней
  'flights.prices.v3.special': 60 * 60 * 24 * 7,    // 7 дней
  'flights.prices.v3.range': 60 * 60 * 24 * 7,      // 7 дней
  'flights.directions.v3.popular': 60 * 60 * 24 * 7, // 7 дней

  // Aviasales v2 (legacy) - данные 7 дней
  'flights.prices.latest': 60 * 60 * 24 * 7,  // 7 дней
  'flights.prices.calendar': 60 * 60 * 24 * 7, // 7 дней
  'flights.prices.cheap': 60 * 60 * 24 * 7,   // 7 дней
  'flights.prices.nearest': 60 * 60 * 24 * 7, // 7 дней (±7 дней матрица)

  // Aviasales v1 - данные 7 дней
  'flights.directions.popular': 60 * 60 * 24 * 7, // 7 дней
  'flights.directions.city': 60 * 60 * 24 * 7,    // 7 дней
  'flights.geo': 60 * 60 * 24,                    // 24 часа (geolocation)

  // Railways (Tutu)
  'railways.directions.popular': 60 * 60 * 12, // 12 часов
  'railways.schedule': 60 * 30,                // 30 мин
  'railways.prices': 60 * 60,                  // 1 час
} as const;

export type CacheTTLKey = keyof typeof CACHE_TTL;

/**
 * Информация о геолокации посетителя
 */
export interface VisitorGeo {
  ip: string;
  country?: string;      // ISO код (RU, KZ, BY)
  city?: string;         // IATA код ближайшего аэропорта
  region?: string;
  timezone?: string;
}
