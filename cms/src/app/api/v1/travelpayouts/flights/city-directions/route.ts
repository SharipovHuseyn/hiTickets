// cms/src/app/api/v1/travelpayouts/flights/city-directions/route.ts

/**
 * Ссылка на документацию Travelpayouts city-directions endpoint:
 * https://support.travelpayouts.com/hc/en-us/articles/203956163-Aviasales-Data-API#:~:text=The%20popular%20destinations
 */

import { NextRequest } from 'next/server';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import config from '@payload-config';
import {
  errorResponse,
  cachedResponse,
  parseOriginFromRequest,
  HTTP_CACHE_TTL,
} from '../../utils';
import { resolveLocale } from '../../../locale-utils';

export const dynamic = 'force-dynamic';

/**
 * GET /api/v1/travelpayouts/flights/city-directions
 *
 * Популярные направления из города (v1/city-directions endpoint)
 * Возвращает объект с ключами по IATA кодам destination городов
 *
 * Query params:
 * - origin: IATA код города отправления (опционально, определяется по гео)
 * - currency: RUB, USD, EUR (default: RUB)
 * - market: ru, en (default: ru)
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const currency = searchParams.get('currency') || 'RUB';
  const marketResult = resolveLocale(searchParams.get('market'), config, 'ru');
  if (marketResult.invalidLocale) {
    return errorResponse(
      'INVALID_PARAMS',
      `Invalid market "${marketResult.invalidLocale}". Allowed: ${marketResult.validLocales.join(', ')}`,
      400,
    );
  }
  const market = marketResult.locale;

  const { origin, isExplicit, geo } = parseOriginFromRequest(searchParams, request.headers);

  console.log(`[city-directions] Fetching popular destinations FROM ${origin} (detected: ${!isExplicit})`);

  const result = await aviasalesProvider.getCityDirections({
    origin,
    currency,
    market,
  });

  if (!result.success || !result.data) {
    console.error('[city-directions] Failed to fetch directions:', result.error);
    return errorResponse('API_ERROR', result.error?.message || 'No data returned', 500);
  }

  console.log('[city-directions] Received', Object.keys(result.data).length, 'destinations');

  return cachedResponse(
    result.data,
    HTTP_CACHE_TTL.CITY_DIRECTIONS_V1,
    {
      meta: {
        origin,
        detectedOrigin: !isExplicit,
        currency,
        market,
        count: Object.keys(result.data).length,
      },
      geo: {
        visitorCountry: geo.country,
      },
    },
  );
}
