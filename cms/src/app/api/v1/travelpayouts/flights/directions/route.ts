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
 *    Использует v3/prices_for_dates
 *
 * Query params:
 * - origin: IATA код (для mode=from, опционально — определяется по гео)
 * - destination: IATA код (для mode=from — направление В, для mode=to — куда)
 * - departDate: дата вылета YYYY-MM-DD (для mode=from)
 * - direct: true/false (только прямые рейсы)
 * - sorting: price/route (сортировка)
 * - mode: from | to (default: from)
 * - currency: RUB, USD, EUR (default: RUB)
 * - locale: ru, en (default: ru)
 * - limit: number (default: 10)
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const geo = parseGeoHeaders(request.headers);

  const mode = searchParams.get('mode') || 'from';
  const currency = searchParams.get('currency') || 'RUB';
  const locale = searchParams.get('locale')?.toLowerCase();
  const limitParam = searchParams.get('limit');
  const limit = limitParam ? parseInt(limitParam, 10) : 10;
  if (Number.isNaN(limit) || limit < 1) {
    console.warn('[directions] Invalid limit param:', limitParam);
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INVALID_LIMIT', message: '"limit" must be a positive number' },
      },
      { status: 400 },
    );
  }
  const destination = searchParams.get('destination')?.toUpperCase();
  const departDate = searchParams.get('departDate') || undefined;
  const direct = searchParams.get('direct') === 'true';

  let result;
  let detectedOrigin = '';
  const explicitOrigin = searchParams.get('origin')?.toUpperCase();

  // 🔍 Определяем тип запроса:
  // 1. Если указаны origin И destination → конкретный маршрут (sorting=price, unique=false)
  // 2. Если только origin → популярные направления ИЗ (sorting=route, unique=true)
  // 3. Если только destination → популярные направления В (sorting=route, unique=true)
  const isSpecificRoute = explicitOrigin && destination;
  const effectiveSorting = isSpecificRoute
    ? (searchParams.get('sorting') as 'price' | 'route' | 'distance_unit_price' | null) || 'price'
    : ('route' as const);
  const effectiveUnique = !isSpecificRoute;

  try {
    if (mode === 'to') {
      // 🌟 Направления В город — используем prices_for_dates только с destination (без origin)
      // API вернёт популярные направления откуда летят В указанный город
      // Это даёт полные данные: duration, airline, flightNumber, arrivalDate и т.д.
      if (!destination) {
        return NextResponse.json(
          {
            success: false,
            error: { code: 'MISSING_DESTINATION', message: '"destination" required for mode=to' },
          },
          { status: 400 },
        );
      }

      detectedOrigin = explicitOrigin || '';

      console.log(`[directions] ${isSpecificRoute ? 'Route' : 'Directions TO'} ${destination}${explicitOrigin ? ` FROM ${explicitOrigin}` : ' from ANY'} depart=${departDate || 'any'} direct=${direct}`);
      result = await aviasalesProvider.getPricesForDates({
        origin: explicitOrigin, // undefined если не указан = ищем из любого города
        destination,
        departure_at: departDate,
        direct: direct || undefined,
        currency,
        market: locale,
        sorting: effectiveSorting,
        unique: effectiveUnique,
        limit,
      });
    } else {
      // 🌟 Направления ИЗ города — v3/prices_for_dates
      const origin = explicitOrigin || getCityFromGeo(geo);
      detectedOrigin = origin;

      console.log(`[directions] ${isSpecificRoute ? 'Route' : 'Directions FROM'} ${origin}${destination ? ` TO ${destination}` : ' to ANY'} depart=${departDate || 'any'} direct=${direct}`);
      result = await aviasalesProvider.getPricesForDates({
        origin,
        destination, // может быть undefined
        departure_at: departDate, // может быть undefined
        direct: direct || undefined,
        currency,
        market: locale,
        sorting: effectiveSorting,
        unique: effectiveUnique,
        limit,
      });
    }
  } catch (error) {
    console.error('[directions] Travelpayouts request failed:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'API_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error',
        },
      },
      { status: 500 },
    );
  }

  if (!result.success) {
    return NextResponse.json(result, { status: 500 });
  }

  // 🌟 Обогатить данные полными названиями из БД
  let enrichedData;
  try {
    console.log('[directions] Enriching data with', result.data?.length || 0, 'flights');
    const payload = await getPayload({ config });
    enrichedData = await enrichFlights(payload, result.data || []);
    console.log('[directions] Enrichment successful');
  } catch (error) {
    console.error('[directions] Enrichment failed:', error);
    // В случае ошибки обогащения, вернуть необогащённые данные
    return NextResponse.json(
      {
        success: true,
        data: result.data,
        error: { code: 'ENRICHMENT_FAILED', message: 'Data enrichment failed, returning raw data' },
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
