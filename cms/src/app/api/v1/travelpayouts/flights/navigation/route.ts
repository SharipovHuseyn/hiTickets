// cms/src/app/api/v1/travelpayouts/flights/navigation/route.ts

import { NextRequest } from 'next/server';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { buildFlightNavigationData } from '@/integrations/travelpayouts/enrichment';
import { getPayload } from 'payload';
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
 * GET /api/travelpayouts/flights/navigation
 *
 * Получить данные для навигационного меню FlightsNavigationMenu.
 * Возвращает популярные направления, обогащённые данными из CMS:
 * - Страны (countries)
 * - Города (cities)
 * - Авиакомпании (airlines)
 * - Аэропорты (airports)
 * - Популярные маршруты (routes) с destination и origin
 *
 * Использует v1/city-directions endpoint из Travelpayouts API
 *
 * Кеширование: 24 часа (86400 секунд)
 *
 * Query params:
 * - origin: IATA код города отправления (опционально, определяется по гео)
 * - currency: RUB, USD, EUR (default: RUB)
 * - locale: ru, en (default: ru)
 * - limit: количество элементов в каждой категории (default: 7)
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const currency = searchParams.get('currency') || 'RUB';
  const localeResult = resolveLocale(searchParams.get('locale'), config, 'ru');
  if (localeResult.invalidLocale) {
    return errorResponse(
      'INVALID_PARAMS',
      `Invalid locale "${localeResult.invalidLocale}". Allowed: ${localeResult.validLocales.join(', ')}`,
      400,
    );
  }
  const locale = localeResult.locale;
  const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : 7;

  const { origin, isExplicit, geo } = parseOriginFromRequest(searchParams, request.headers);

  console.log(`[navigation] Fetching popular directions FROM ${origin} (detected: ${!isExplicit})`);

  // Получаем популярные направления используя v1/city-directions
  const directionsResult = await aviasalesProvider.getCityDirections({
    origin,
    currency,
    market: locale,
  });

  if (!directionsResult.success || !directionsResult.data) {
    console.error('[navigation] Failed to fetch directions:', directionsResult.error);
    return errorResponse('API_ERROR', directionsResult.error?.message || 'No data returned', 500);
  }

  console.log('[navigation] Received', Object.keys(directionsResult.data).length, 'directions');

  // Обогащаем данные и формируем структуру для навигационного меню
  let navigationData;
  try {
    const payload = await getPayload({ config });
    navigationData = await buildFlightNavigationData(
      payload,
      directionsResult.data,
      origin,
      locale,
      limit,
      currency,
    );
  } catch (error) {
    console.error('[navigation] Error building navigation data:', error);
    return errorResponse('ENRICHMENT_ERROR', 'Failed to build navigation data', 500);
  }

  return cachedResponse(
    navigationData,
    HTTP_CACHE_TTL.CITY_DIRECTIONS_V1,
    {
      meta: {
        origin,
        detectedOrigin: !isExplicit,
        locale,
        currency,
        limit,
      },
      geo: {
        visitorCountry: geo.country,
      },
    },
  );
}
