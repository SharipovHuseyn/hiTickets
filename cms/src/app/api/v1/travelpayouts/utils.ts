// cms/src/app/api/v1/travelpayouts/utils.ts

import { NextResponse } from 'next/server';
import type { VisitorGeo } from '@/integrations/travelpayouts/types';
import { parseGeoHeaders, getCityFromGeo } from '@/integrations/travelpayouts/utils/geo';
import { resolveLocale } from '../locale-utils';

/**
 * Стандартные коды ошибок API
 */
export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'MISSING_PARAMS'
  | 'INVALID_PARAMS'
  | 'API_ERROR'
  | 'ENRICHMENT_ERROR'
  | 'INTERNAL_ERROR';

/**
 * Стандартизированный ответ с ошибкой
 */
export function errorResponse(
  code: ErrorCode,
  message: string,
  status: number = 500,
): NextResponse {
  return NextResponse.json(
    {
      success: false,
      error: { code, message },
    },
    { status },
  );
}

/**
 * Стандартизированный успешный ответ с Cache-Control
 * @param data - данные для ответа
 * @param ttlSeconds - время жизни кеша (s-maxage)
 * @param meta - дополнительные метаданные (geo, origin и т.д.)
 */
export function cachedResponse<T>(
  data: T,
  ttlSeconds: number,
  meta?: Record<string, unknown>,
): NextResponse {
  const swrSeconds = ttlSeconds * 2; // stale-while-revalidate = 2x TTL

  return NextResponse.json(
    {
      success: true,
      data,
      ...meta,
    },
    {
      headers: {
        'Cache-Control': `public, s-maxage=${ttlSeconds}, stale-while-revalidate=${swrSeconds}`,
      },
    },
  );
}

/**
 * Результат парсинга origin из запроса
 */
export interface OriginResult {
  origin: string;
  isExplicit: boolean;
  geo: VisitorGeo;
}

/**
 * Извлечь origin из запроса (explicit или из geo)
 * @param searchParams - параметры запроса
 * @param headers - HTTP заголовки
 * @returns origin IATA код и метаданные
 */
export function parseOriginFromRequest(
  searchParams: URLSearchParams,
  headers: Headers,
): OriginResult {
  const geo = parseGeoHeaders(headers);
  const explicitOrigin = searchParams.get('origin')?.toUpperCase();

  return {
    origin: explicitOrigin || getCityFromGeo(geo),
    isExplicit: Boolean(explicitOrigin),
    geo,
  };
}

/**
 * Парсинг общих параметров запроса для flights endpoints
 */
export interface CommonFlightParams {
  currency: string;
  locale: string;
  limit: number;
}

export function parseCommonFlightParams(
  searchParams: URLSearchParams,
  payloadConfig?: any,
): CommonFlightParams | { error: NextResponse } {
  const currency = searchParams.get('currency') || 'RUB';
  const localeResult = resolveLocale(searchParams.get('locale'), payloadConfig, 'ru');
  const { locale, validLocales, invalidLocale } = localeResult;
  const limitParam = searchParams.get('limit');
  const limit = limitParam ? parseInt(limitParam, 10) : 30;

  if (invalidLocale) {
    return {
      error: errorResponse(
        'INVALID_PARAMS',
        `Invalid locale "${invalidLocale}". Allowed: ${validLocales.join(', ')}`,
        400,
      ),
    };
  }

  if (Number.isNaN(limit) || limit < 1 || limit > 1000) {
    return {
      error: errorResponse(
        'INVALID_PARAMS',
        '"limit" must be a positive number between 1 and 1000',
        400,
      ),
    };
  }

  return { currency, locale, limit };
}

/**
 * TTL константы для Cache-Control (в секундах)
 * Основано на документации Travelpayouts API
 */
export const HTTP_CACHE_TTL = {
  // v3 API - данные 48 часов, кешируем 24 часа
  PRICES_V3: 86400,           // 24 часа
  GROUPED_V3: 86400,          // 24 часа

  // v3 API - данные 7 дней
  SPECIAL_OFFERS_V3: 604800,  // 7 дней
  PRICE_RANGE_V3: 604800,     // 7 дней
  POPULAR_DIRECTIONS_V3: 604800, // 7 дней

  // v1 API - данные 7 дней
  CITY_DIRECTIONS_V1: 604800, // 7 дней

  // City page endpoint
  CITY_PAGE: 86400,           // 24 часа
  
  // Route page endpoint
  ROUTE_PAGE: 86400,          // 24 часа
} as const;
