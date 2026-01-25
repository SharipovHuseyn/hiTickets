// cms/src/app/api/v1/travelpayouts/flights/popular-routes/route.ts

/**
 * Endpoint для получения популярных маршрутов с обогащёнными данными
 * Использует v1/city-directions из Travelpayouts API и обогащает
 * данными о городах из CMS (MongoDB)
 *
 * Кеширование: L1 (memory) + L2 (MongoDB TravelpayoutsCache) + HTTP headers
 */

import { NextRequest, NextResponse } from 'next/server';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { parseGeoHeaders, getCityFromGeo } from '@/integrations/travelpayouts/utils/geo';
import { buildPopularRoutesData, type PopularRoute } from '@/integrations/travelpayouts/enrichment';
import { cacheManager } from '@/integrations/travelpayouts/core/cache-manager';
import { CACHE_TTL } from '@/integrations/travelpayouts/types';
import { getPayload } from 'payload';
import config from '@payload-config';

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
  const geo = parseGeoHeaders(request.headers);

  const currency = searchParams.get('currency') || 'RUB';
  const localeParam = searchParams.get('locale')?.toLowerCase();
  const locale = localeParam === 'en' ? 'en' : 'ru';

  // Определяем origin из параметра или геолокации
  const explicitOrigin = searchParams.get('origin')?.toUpperCase();
  const origin = explicitOrigin || getCityFromGeo(geo);

  console.log(`[popular-routes] Fetching popular routes FROM ${origin} (detected: ${!explicitOrigin})`);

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
      return NextResponse.json(
        {
          success: true,
          data: cached.data,
          meta: {
            origin,
            detectedOrigin: !explicitOrigin,
            locale,
            currency,
            count: cached.data.length,
            fromCache: true,
          },
        },
        {
          headers: {
            'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=172800',
          },
        }
      );
    }
  } catch (error) {
    console.error('[popular-routes] Cache read error:', error);
    // Продолжаем без кеша
  }

  // Получаем направления из Travelpayouts API
  let directionsResult;
  try {
    directionsResult = await aviasalesProvider.getCityDirections({
      origin,
      currency,
      market: locale,
    });

    if (!directionsResult.success || !directionsResult.data) {
      console.error('[popular-routes] Failed to fetch directions:', directionsResult.error);
      return NextResponse.json(
        {
          success: false,
          error: directionsResult.error || { code: 'NO_DATA', message: 'No directions data returned' },
        },
        { status: 500 }
      );
    }

    console.log('[popular-routes] Received', Object.keys(directionsResult.data).length, 'directions from Travelpayouts');
  } catch (error) {
    console.error('[popular-routes] Error fetching directions:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'API_ERROR',
          message: error instanceof Error ? error.message : 'Failed to fetch directions',
        },
      },
      { status: 500 }
    );
  }

  // Обогащаем данные из CMS
  let popularRoutes: PopularRoute[];
  try {
    const payload = await getPayload({ config });
    
    // Инициализируем cacheManager с payload (если ещё не инициализирован)
    await cacheManager.init(payload);

    popularRoutes = await buildPopularRoutesData(
      payload,
      directionsResult.data,
      origin,
      currency,
      locale
    );

    console.log('[popular-routes] Built', popularRoutes.length, 'enriched routes');
  } catch (error) {
    console.error('[popular-routes] Error enriching data:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'ENRICHMENT_ERROR',
          message: 'Failed to enrich routes with city data',
        },
      },
      { status: 500 }
    );
  }

  // Сохраняем в L1+L2 кеш
  try {
    await cacheManager.set(
      {
        key: cacheKey,
        ttl: CACHE_TTL['flights.directions.city'],
        staleWhileRevalidate: true,
      },
      popularRoutes
    );
    console.log(`[popular-routes] Cached ${popularRoutes.length} routes`);
  } catch (error) {
    console.error('[popular-routes] Cache write error:', error);
    // Продолжаем без записи в кеш
  }

  // Возвращаем обогащённые данные
  return NextResponse.json(
    {
      success: true,
      data: popularRoutes,
      meta: {
        origin,
        detectedOrigin: !explicitOrigin,
        locale,
        currency,
        count: popularRoutes.length,
        fromCache: false,
      },
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=172800',
      },
    }
  );
}
