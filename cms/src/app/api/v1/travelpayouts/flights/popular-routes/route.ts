// cms/src/app/api/v1/travelpayouts/flights/popular-routes/route.ts

/**
 * Endpoint для получения популярных маршрутов с обогащёнными данными
 * Использует v1/city-directions из Travelpayouts API и обогащает
 * данными о городах из CMS (MongoDB)
 */

import { NextRequest } from 'next/server';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { buildPopularRoutesData, type PopularRoute } from '@/integrations/travelpayouts/enrichment';
import { cacheManager } from '@/integrations/travelpayouts/core/cache-manager';
import { CACHE_TTL } from '@/integrations/travelpayouts/types';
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

/** Ключ кеша для популярных маршрутов */
const CACHE_KEY_PREFIX = 'popular-routes';

/**
 * GET /api/v1/travelpayouts/flights/popular-routes
 *
 * Возвращает список популярных маршрутов из города с обогащёнными данными:
 * - origin: { iataCode, name }
 * - destination: { iataCode, name }
 * - price: number
 * - currency: string
 *
 * Маршруты отсортированы по первой букве названия города назначения (А-Я, A-Z)
 *
 * Query params:
 * - origin: IATA код города отправления (опционально, определяется по гео)
 * - currency: RUB, USD, EUR (default: RUB)
 * - locale: ru, en (default: ru)
 *
 * Кеширование: 24 часа (86400 секунд) с stale-while-revalidate 48 часов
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

  const { origin, isExplicit, geo } = parseOriginFromRequest(searchParams, request.headers);

  console.log(`[popular-routes] Fetching popular routes FROM ${origin} (detected: ${!isExplicit})`);

  // Проверяем L1+L2 кеш
  const cacheKey = `${CACHE_KEY_PREFIX}:${origin}:${currency}:${locale}`;

  try {
    const cached = await cacheManager.get<PopularRoute[]>({
      key: cacheKey,
      ttl: CACHE_TTL['flights.directions.city'],
      staleWhileRevalidate: true,
    });

    if (cached && !cached.isStale) {
      console.log(`[popular-routes] Cache hit for ${cacheKey}`);
      return cachedResponse(
        cached.data,
        HTTP_CACHE_TTL.CITY_DIRECTIONS_V1,
        {
          meta: {
            origin,
            detectedOrigin: !isExplicit,
            locale,
            currency,
            count: cached.data.length,
            fromCache: true,
          },
          geo: { visitorCountry: geo.country },
        },
      );
    }
  } catch (error) {
    console.error('[popular-routes] Cache read error:', error);
  }

  // Получаем направления из Travelpayouts API
  const directionsResult = await aviasalesProvider.getCityDirections({
    origin,
    currency,
    market: locale,
  });

  if (!directionsResult.success || !directionsResult.data) {
    console.error('[popular-routes] Failed to fetch directions:', directionsResult.error);
    return errorResponse('API_ERROR', directionsResult.error?.message || 'No data returned', 500);
  }

  console.log('[popular-routes] Received', Object.keys(directionsResult.data).length, 'directions');

  // Обогащаем данные из CMS
  let popularRoutes: PopularRoute[];
  try {
    const payload = await getPayload({ config });
    // CacheManager уже инициализирован в payload.config.ts onInit hook

    popularRoutes = await buildPopularRoutesData(
      payload,
      directionsResult.data,
      origin,
      currency,
      locale,
    );

    console.log('[popular-routes] Built', popularRoutes.length, 'enriched routes');
  } catch (error) {
    console.error('[popular-routes] Error enriching data:', error);
    return errorResponse('ENRICHMENT_ERROR', 'Failed to enrich routes with city data', 500);
  }

  // Сохраняем в L1+L2 кеш
  try {
    await cacheManager.set(
      {
        key: cacheKey,
        ttl: CACHE_TTL['flights.directions.city'],
        staleWhileRevalidate: true,
      },
      popularRoutes,
    );
  } catch (error) {
    console.error('[popular-routes] Cache write error:', error);
  }

  return cachedResponse(
    popularRoutes,
    HTTP_CACHE_TTL.CITY_DIRECTIONS_V1,
    {
      meta: {
        origin,
        detectedOrigin: !isExplicit,
        locale,
        currency,
        count: popularRoutes.length,
        fromCache: false,
      },
      geo: { visitorCountry: geo.country },
    },
  );
}
