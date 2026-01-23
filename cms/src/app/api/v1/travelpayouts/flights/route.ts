// cms/src/app/api/travelpayouts/flights/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { parseGeoHeaders } from '@/integrations/travelpayouts/utils/geo';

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

  // Валидация
  const origin = searchParams.get('origin');
  if (!origin) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'MISSING_ORIGIN',
          message: 'Query parameter "origin" is required',
        },
      },
      { status: 400 },
    );
  }

  // Собрать параметры для v3 API
  const limitParam = searchParams.get('limit');
  const limit = limitParam ? parseInt(limitParam, 10) : 30;
  if (Number.isNaN(limit) || limit < 1) {
    console.warn('[flights] Invalid limit param:', limitParam);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INVALID_LIMIT',
          message: 'Query parameter "limit" must be a positive number',
        },
      },
      { status: 400 },
    );
  }

  const params = {
    origin: origin.toUpperCase(),
    destination: searchParams.get('destination')?.toUpperCase(),
    departure_at: searchParams.get('departDate') || undefined,
    return_at: searchParams.get('returnDate') || undefined,
    currency: searchParams.get('currency') || 'RUB',
    market: searchParams.get('locale')?.toLowerCase(),
    direct: searchParams.get('direct') === 'true' ? true : undefined,
    one_way: searchParams.get('oneWay') === 'true' ? true : undefined,
    sorting: (searchParams.get('sorting') as 'price' | 'route' | 'distance_unit_price') || 'price',
    limit,
  };

  // Геоконтекст для логирования
  const geo = parseGeoHeaders(request.headers);
  console.log(
    `[flights] Search from ${geo.ip}: ${params.origin} → ${params.destination || 'any'}`,
  );

  // 🌟 Всегда используем v3 API: getPricesForDates
  try {
    console.log('[flights] Request params:', params);
    const result = await aviasalesProvider.getPricesForDates(params);

    if (!result.success) {
      console.error('[flights] Travelpayouts error:', result.error);
      return NextResponse.json(result, { status: 500 });
    }

    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    });
  } catch (error) {
    console.error('[flights] Unexpected error:', error);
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
