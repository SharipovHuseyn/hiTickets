// cms/src/app/api/travelpayouts/flights/city-directions/route.ts

/**
 * Ссылка на документацию Travelpayouts city-directions endpoint: 
 * https://support.travelpayouts.com/hc/en-us/articles/203956163-Aviasales-Data-API#:~:text=The%20popular%20destinations
 */

import { NextRequest, NextResponse } from 'next/server';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { parseGeoHeaders, getCityFromGeo } from '@/integrations/travelpayouts/utils/geo';

export const dynamic = 'force-dynamic';

/**
 * GET /api/travelpayouts/flights/city-directions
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
  const geo = parseGeoHeaders(request.headers);

  const currency = searchParams.get('currency') || 'RUB';
  const market = searchParams.get('market') || 'ru';

  // Определяем origin из параметра или геолокации
  const explicitOrigin = searchParams.get('origin')?.toUpperCase();
  const origin = explicitOrigin || getCityFromGeo(geo);

  console.log(`[city-directions] Fetching popular destinations FROM ${origin} (detected: ${!explicitOrigin})`);

  try {
    const directionsResult = await aviasalesProvider.getCityDirections({
      origin,
      currency,
      market,
    });

    if (!directionsResult.success || !directionsResult.data) {
      console.error('[city-directions] Failed to fetch directions:', directionsResult.error);
      return NextResponse.json(
        {
          success: false,
          error: directionsResult.error || { code: 'NO_DATA', message: 'No data returned' },
        },
        { status: 500 }
      );
    }

    console.log('[city-directions] Received', Object.keys(directionsResult.data).length, 'destinations');

    // Возвращаем данные с кешированием на 24 часа
    return NextResponse.json(
      {
        success: true,
        data: directionsResult.data,
        meta: {
          origin,
          detectedOrigin: !explicitOrigin,
          currency,
          market,
          count: Object.keys(directionsResult.data).length,
        },
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=172800',
        },
      }
    );
  } catch (error) {
    console.error('[city-directions] Error:', error);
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
}
