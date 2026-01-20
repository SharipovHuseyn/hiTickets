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

  // 🌟 Используем v3 API: getGroupedPrices
  const params = {
    origin: origin.toUpperCase(),
    destination: destination.toUpperCase(),
    departure_at: searchParams.get('departure_at') || searchParams.get('month') || undefined,
    group_by: (searchParams.get('group_by') as 'departure_at' | 'month') || 'departure_at',
    min_trip_duration: searchParams.get('min_trip_duration')
      ? parseInt(searchParams.get('min_trip_duration')!, 10)
      : undefined,
    max_trip_duration: searchParams.get('max_trip_duration')
      ? parseInt(searchParams.get('max_trip_duration')!, 10)
      : undefined,
    currency: searchParams.get('currency') || 'RUB',
    market: searchParams.get('locale')?.toLowerCase(),
  };

  const result = await aviasalesProvider.getGroupedPrices(params);

  if (!result.success) {
    return NextResponse.json(result, { status: 500 });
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
