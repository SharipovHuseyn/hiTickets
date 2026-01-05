// cms/src/app/api/travelpayouts/flights/directions/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { parseGeoHeaders, getCityFromGeo } from '@/integrations/travelpayouts/utils/geo';
import { enrichFlights } from '@/integrations/travelpayouts/enrichment';
import { getPayload } from 'payload';
import config from '@payload-config';

export const dynamic = 'force-dynamic';

/**
 * GET /api/travelpayouts/flights/directions
 *
 * Популярные направления.
 *
 * Два режима:
 * 1. mode=from (default): направления ИЗ города origin
 *    Использует v3/prices_for_dates с sorting=route, unique=true
 *
 * 2. mode=to: направления В город destination
 *    Использует v3/get_popular_directions
 *
 * Query params:
 * - origin: IATA код (для mode=from, опционально — определяется по гео)
 * - destination: IATA код (для mode=to)
 * - mode: from | to (default: from)
 * - currency: RUB, USD, EUR (default: RUB)
 * - limit: number (default: 10)
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const geo = parseGeoHeaders(request.headers);

  const mode = searchParams.get('mode') || 'from';
  const currency = searchParams.get('currency') || 'RUB';
  const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : 10;

  let result;
  let detectedOrigin = '';

  if (mode === 'to') {
    // 🌟 Направления В город — v3/get_popular_directions
    const destination = searchParams.get('destination')?.toUpperCase();
    if (!destination) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'MISSING_DESTINATION', message: '"destination" required for mode=to' },
        },
        { status: 400 },
      );
    }

    console.log(`[directions] Directions TO ${destination} from ${geo.ip}`);
    result = await aviasalesProvider.getPopularDirectionsTo({ destination, currency, limit });
  } else {
    // 🌟 Направления ИЗ города — v3/prices_for_dates с sorting=route
    const origin = searchParams.get('origin')?.toUpperCase() || getCityFromGeo(geo);
    detectedOrigin = origin;

    console.log(`[directions] Directions FROM ${origin} from ${geo.ip}`);
    result = await aviasalesProvider.getPricesForDates({
      origin,
      currency,
      sorting: 'route',
      unique: true,
      limit,
    });
  }

  if (!result.success) {
    return NextResponse.json(result, { status: 500 });
  }

  // 🌟 Обогатить данные полными названиями из БД
  const payload = await getPayload({ config });
  const enrichedData = await enrichFlights(payload, result.data);

  // Добавить метаданные о геолокации в ответ
  return NextResponse.json(
    {
      success: true,
      data: enrichedData,
      geo: {
        detected: !searchParams.get('origin') && mode === 'from',
        origin: detectedOrigin,
        visitorCountry: geo.country,
      },
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200',
      },
    },
  );
}
