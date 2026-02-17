// cms/src/app/api/v1/travelpayouts/flights/price-range/route.ts

import { NextRequest } from 'next/server';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import config from '@payload-config';
import {
  errorResponse,
  cachedResponse,
  parseCommonFlightParams,
  HTTP_CACHE_TTL,
} from '../../utils';

export const dynamic = 'force-dynamic';

/**
 * GET /api/travelpayouts/flights/price-range
 *
 * 🌟 Поиск по диапазону цен (v3 API)
 *
 * Query params:
 * - origin (required): IATA код
 * - destination (required): IATA код
 * - value_min (required): минимальная цена
 * - value_max (required): максимальная цена
 * - departure_at: YYYY-MM или YYYY-MM-DD
 * - return_at: YYYY-MM или YYYY-MM-DD
 * - currency: RUB, USD, EUR (default: RUB)
 * - locale: ru, en (default: ru)
 * - limit: number (default: 30)
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const origin = searchParams.get('origin');
  const destination = searchParams.get('destination');
  const valueMin = searchParams.get('value_min');
  const valueMax = searchParams.get('value_max');

  const commonParams = parseCommonFlightParams(searchParams, config);
  if ('error' in commonParams) {
    return commonParams.error;
  }
  const { currency, locale, limit } = commonParams;

  if (!origin || !destination) {
    return errorResponse('MISSING_PARAMS', '"origin" and "destination" are required', 400);
  }

  if (!valueMin || !valueMax) {
    return errorResponse('MISSING_PARAMS', '"value_min" and "value_max" are required', 400);
  }

  const valueMinNum = parseInt(valueMin, 10);
  const valueMaxNum = parseInt(valueMax, 10);

  if ([valueMinNum, valueMaxNum].some((n) => Number.isNaN(n))) {
    return errorResponse('INVALID_PARAMS', 'Numeric params must be valid numbers', 400);
  }

  // v3 API: searchByPriceRange
  const params = {
    origin: origin.toUpperCase(),
    destination: destination.toUpperCase(),
    value_min: valueMinNum,
    value_max: valueMaxNum,
    one_way: searchParams.get('one_way') === 'true' ? true : undefined,
    direct: searchParams.get('direct') === 'true' ? true : undefined,
    locale,
    currency,
    limit,
  };

  console.log(`[price-range] ${params.origin} → ${params.destination}, limit: ${params.limit}`);
  const result = await aviasalesProvider.searchByPriceRange(params);

  if (!result.success) {
    console.error('[price-range] Travelpayouts error:', result.error);
    return errorResponse('API_ERROR', result.error?.message || 'Travelpayouts API error', 500);
  }

  return cachedResponse(result.data, HTTP_CACHE_TTL.PRICE_RANGE_V3);
}
