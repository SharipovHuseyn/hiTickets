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
    limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : 30,
  };

  // Геоконтекст для логирования
  const geo = parseGeoHeaders(request.headers);
  console.log(
    `[flights] Search from ${geo.ip}: ${params.origin} → ${params.destination || 'any'}`,
  );

  // 🌟 Всегда используем v3 API: getPricesForDates
  const result = await aviasalesProvider.getPricesForDates(params);

  if (!result.success) {
    return NextResponse.json(result, { status: 500 });
  }

  return NextResponse.json(result, {
    headers: {
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    },
  });
}
