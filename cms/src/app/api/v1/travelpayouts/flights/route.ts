// cms/src/app/api/v1/travelpayouts/flights/route.ts

import { NextRequest } from 'next/server';
import config from '@payload-config';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { parseGeoHeaders } from '@/integrations/travelpayouts/utils/geo';
import {
  errorResponse,
  cachedResponse,
  parseCommonFlightParams,
  HTTP_CACHE_TTL,
} from '../utils';

export const dynamic = 'force-dynamic';

/**
 * GET /api/travelpayouts/flights
 *
 * Query params:
 * - origin (required): IATA код города вылета
 * - destination: IATA код города прилёта
 * - departDate: YYYY-MM-DD или YYYY-MM
 * - returnDate: YYYY-MM-DD или YYYY-MM
 * - currency: RUB, USD, EUR (default: RUB)
 * - locale: ru, en (default: ru)
 * - direct: true/false
 * - oneWay: true/false
 * - sorting: price | route | distance_unit_price (default: price)
 * - limit: number (default: 30, max: 1000)
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  // Валидация origin
  const origin = searchParams.get('origin');
  if (!origin) {
    return errorResponse('MISSING_PARAMS', 'Query parameter "origin" is required', 400);
  }

  // Парсинг общих параметров
  const commonParams = parseCommonFlightParams(searchParams, config);
  if ('error' in commonParams) {
    return commonParams.error;
  }
  const { currency, locale, limit } = commonParams;

  const params = {
    origin: origin.toUpperCase(),
    destination: searchParams.get('destination')?.toUpperCase(),
    departure_at: searchParams.get('departDate') || undefined,
    return_at: searchParams.get('returnDate') || undefined,
    currency,
    market: locale,
    direct: searchParams.get('direct') === 'true' ? true : undefined,
    one_way: searchParams.get('oneWay') === 'true' ? true : undefined,
    sorting: (searchParams.get('sorting') as 'price' | 'route' | 'distance_unit_price') || 'price',
    limit,
  };

  // Геоконтекст для логирования
  const geo = parseGeoHeaders(request.headers);
  console.log(`[flights] Search from ${geo.ip}: ${params.origin} → ${params.destination || 'any'}`);

  // Запрос к v3 API
  const result = await aviasalesProvider.getPricesForDates(params);

  if (!result.success) {
    console.error('[flights] Travelpayouts error:', result.error);
    return errorResponse('API_ERROR', result.error?.message || 'Travelpayouts API error', 500);
  }

  return cachedResponse(result.data, HTTP_CACHE_TTL.PRICES_V3);
}
