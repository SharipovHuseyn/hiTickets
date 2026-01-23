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
 * TTL конфигурация по типам данных
 */
export const CACHE_TTL = {
  // Aviasales v3
  'flights.prices.v3.dates': 60 * 60,           // 1 час - основной v3
  'flights.prices.v3.grouped': 60 * 60 * 6,     // 6 часов - календари
  'flights.prices.v3.latest': 60 * 60,          // 1 час
  'flights.prices.v3.special': 60 * 60 * 12,    // 12 часов - спецпредложения
  'flights.prices.v3.range': 60 * 60 * 2,       // 2 часа - по диапазону
  'flights.directions.v3.popular': 60 * 60 * 12, // 12 часов
  
  // Aviasales v2 (legacy)
  'flights.prices.latest': 60 * 60,           // 1 час
  'flights.prices.calendar': 60 * 60 * 6,     // 6 часов
  'flights.prices.cheap': 60 * 60 * 2,        // 2 часа
  'flights.prices.nearest': 60 * 60 * 2,      // 2 часа
  
  // Aviasales v1
  'flights.directions.popular': 60 * 60 * 12, // 12 часов
  'flights.directions.city': 60 * 60 * 24,    // 24 часа
  'flights.geo': 60 * 60 * 24,                // 24 часа (geolocation)
  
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
