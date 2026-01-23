// cms/src/app/api/travelpayouts/flights/special-offers/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { parseGeoHeaders, getCityFromGeo } from '@/integrations/travelpayouts/utils/geo';

export const dynamic = 'force-dynamic';

/**
 * GET /api/travelpayouts/flights/special-offers
 *
 * 🌟 Спецпредложения (v3 API)
 *
 * Query params:
 * - origin: IATA код (опционально, по гео)
 * - destination: IATA код (опционально)
 * - locale: ru | en (default: ru)
 * - currency: RUB, USD, EUR (default: RUB)
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const geo = parseGeoHeaders(request.headers);

  const origin = searchParams.get('origin')?.toUpperCase() || getCityFromGeo(geo);

  // 🌟 Используем v3 API: getSpecialOffers
  const params = {
    origin,
    destination: searchParams.get('destination')?.toUpperCase(),
    locale: (searchParams.get('locale') as 'ru' | 'en') || 'ru',
    currency: searchParams.get('currency') || 'RUB',
  };

  try {
    console.log('[special-offers] Request params:', params);
    const result = await aviasalesProvider.getSpecialOffers(params);

    if (!result.success) {
      console.error('[special-offers] Travelpayouts error:', result.error);
      return NextResponse.json(result, { status: 500 });
    }

    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=7200, stale-while-revalidate=14400',
      },
    });
  } catch (error) {
    console.error('[special-offers] Unexpected error:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'UNEXPECTED_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error',
        },
      },
      { status: 500 },
    );
  }
}
