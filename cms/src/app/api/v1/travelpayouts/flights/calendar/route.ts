// cms/src/app/api/travelpayouts/flights/calendar/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';

export const dynamic = 'force-dynamic';

/**
 * GET /api/travelpayouts/flights/calendar
 *
 * Календарь минимальных цен.
 * 🌟 Использует v3/grouped_prices (предпочтительно)
 *
 * Query params:
 * - origin (required): IATA код
 * - destination (required): IATA код
 * - departure_at: YYYY-MM (месяц для поиска)
 * - group_by: departure_at | month (default: departure_at)
 * - trip_duration: число дней (для RT билетов)
 * - currency: RUB, USD, EUR (default: RUB)
 * - locale: ru, en (default: ru)
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const origin = searchParams.get('origin');
  const destination = searchParams.get('destination');

  if (!origin || !destination) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'MISSING_PARAMS',
          message: 'Both "origin" and "destination" are required',
        },
      },
      { status: 400 },
    );
  }

  const minTrip = searchParams.get('min_trip_duration');
  const maxTrip = searchParams.get('max_trip_duration');
  const minTripDuration = minTrip ? parseInt(minTrip, 10) : undefined;
  const maxTripDuration = maxTrip ? parseInt(maxTrip, 10) : undefined;

  if ([minTripDuration, maxTripDuration].some((n) => n !== undefined && Number.isNaN(n))) {
    console.warn('[calendar] Invalid trip duration params:', { minTrip, maxTrip });
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INVALID_DURATION',
          message: 'Trip duration parameters must be numbers',
        },
      },
      { status: 400 },
    );
  }

  // 🌟 Используем v3 API: getGroupedPrices
  const params = {
    origin: origin.toUpperCase(),
    destination: destination.toUpperCase(),
    departure_at: searchParams.get('departure_at') || searchParams.get('month') || undefined,
    group_by: (searchParams.get('group_by') as 'departure_at' | 'month') || 'departure_at',
    min_trip_duration: minTripDuration,
    max_trip_duration: maxTripDuration,
    currency: searchParams.get('currency') || 'RUB',
    market: searchParams.get('locale')?.toLowerCase(),
    direct: searchParams.get('direct') === 'true',
  };

  let result;
  try {
    console.log('[calendar] Request params:', params);
    result = await aviasalesProvider.getGroupedPrices(params);

    if (!result.success) {
      console.error('[calendar] Travelpayouts error:', result.error);
      return NextResponse.json(result, { status: 500 });
    }
  } catch (error) {
    console.error('[calendar] Unexpected error:', error);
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

  // Добавить агрегированную статистику
  const prices = result.data || [];
  const stats = {
    minPrice: prices.length > 0 ? Math.min(...prices.map((p) => p.price)) : null,
    maxPrice: prices.length > 0 ? Math.max(...prices.map((p) => p.price)) : null,
    avgPrice:
      prices.length > 0
        ? Math.round(prices.reduce((sum, p) => sum + p.price, 0) / prices.length)
        : null,
    daysWithPrices: prices.length,
    groupBy: params.group_by,
  };

  return NextResponse.json(
    {
      ...result,
      stats,
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=21600, stale-while-revalidate=43200',
      },
    },
  );
}
