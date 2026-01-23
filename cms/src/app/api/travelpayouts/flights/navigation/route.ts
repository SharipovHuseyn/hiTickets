// cms/src/app/api/travelpayouts/flights/navigation/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { parseGeoHeaders, getCityFromGeo } from '@/integrations/travelpayouts/utils/geo';
import { buildFlightNavigationData } from '@/integrations/travelpayouts/enrichment';
import { getPayload } from 'payload';
import config from '@payload-config';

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
 * - Популярные маршруты (routes)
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
  const geo = parseGeoHeaders(request.headers);

  const currency = searchParams.get('currency') || 'RUB';
  const localeParam = searchParams.get('locale')?.toLowerCase();
  const locale = localeParam === 'en' ? 'en' : 'ru';
  const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : 7;

  // Определяем origin из параметра или геолокации
  const explicitOrigin = searchParams.get('origin')?.toUpperCase();
  const origin = explicitOrigin || getCityFromGeo(geo);

  console.log(`[flights/navigation] Fetching popular directions FROM ${origin} (detected: ${!explicitOrigin})`);

  // Получаем популярные направления из Travelpayouts API
  let directionsResult;
  try {
    directionsResult = await aviasalesProvider.getPricesForDates({
      origin,
      currency,
      market: locale,
      sorting: 'route', // Популярные направления
      unique: true, // Только уникальные направления
      limit: 50, // Получаем больше данных для лучшей выборки
    });

    if (!directionsResult.success || !directionsResult.data) {
      console.error('[flights/navigation] Failed to fetch directions:', directionsResult.error);
      return NextResponse.json(
        {
          success: false,
          error: directionsResult.error || { code: 'NO_DATA', message: 'No data returned' },
        },
        { status: 500 }
      );
    }

    console.log('[flights/navigation] Received', directionsResult.data.length, 'directions from Travelpayouts');
  } catch (error) {
    console.error('[flights/navigation] Error fetching directions:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'API_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error',
        },
      },
      { status: 500 }
    );
  }

  // Обогащаем данные и формируем структуру для навигационного меню
  let navigationData;
  try {
    const payload = await getPayload({ config });
    console.log('[flights/navigation] Building navigation data from', directionsResult.data.length, 'flights');

    navigationData = await buildFlightNavigationData(
      payload,
      directionsResult.data,
      locale,
      limit
    );

    console.log('[flights/navigation] Navigation data built successfully');
  } catch (error) {
    console.error('[flights/navigation] Error building navigation data:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'ENRICHMENT_ERROR',
          message: 'Failed to build navigation data',
        },
      },
      { status: 500 }
    );
  }

  // Возвращаем обогащённые данные с кешированием на 24 часа
  return NextResponse.json(
    {
      success: true,
      data: navigationData,
      meta: {
        origin,
        detectedOrigin: !explicitOrigin,
        locale,
        currency,
        limit,
      },
    },
    {
      headers: {
        // Кеширование на 24 часа (86400 секунд)
        // stale-while-revalidate позволяет возвращать устаревший кеш, пока обновляется в фоне
        'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=172800',
      },
    }
  );
}
