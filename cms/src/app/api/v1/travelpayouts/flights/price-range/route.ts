// cms/src/app/api/travelpayouts/flights/price-range/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';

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

  if (!origin || !destination) {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'MISSING_PARAMS', message: '"origin" and "destination" are required' },
      },
      { status: 400 },
    );
  }

  if (!valueMin || !valueMax) {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'MISSING_PRICES', message: '"value_min" and "value_max" are required' },
      },
      { status: 400 },
    );
  }

  const limitParam = searchParams.get('limit');
  const limit = limitParam ? parseInt(limitParam, 10) : 30;
  const valueMinNum = parseInt(valueMin, 10);
  const valueMaxNum = parseInt(valueMax, 10);

  if ([limit, valueMinNum, valueMaxNum].some((n) => Number.isNaN(n))) {
    console.warn('[price-range] Invalid numeric params:', { limitParam, valueMin, valueMax });
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INVALID_NUMBER', message: 'Numeric params must be valid numbers' },
      },
      { status: 400 },
    );
  }

  // 🌟 Используем v3 API: searchByPriceRange
  const params = {
    origin: origin.toUpperCase(),
    destination: destination.toUpperCase(),
    value_min: valueMinNum,
    value_max: valueMaxNum,
    one_way: searchParams.get('one_way') === 'true' ? true : undefined,
    direct: searchParams.get('direct') === 'true' ? true : undefined,
    locale: searchParams.get('locale')?.toLowerCase(),
    currency: searchParams.get('currency') || 'RUB',
    limit,
  };

  try {
    console.log('[price-range] Request params:', params);
    const result = await aviasalesProvider.searchByPriceRange(params);

    if (!result.success) {
      console.error('[price-range] Travelpayouts error:', result.error);
      return NextResponse.json(result, { status: 500 });
    }

    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    });
  } catch (error) {
    console.error('[price-range] Unexpected error:', error);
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
