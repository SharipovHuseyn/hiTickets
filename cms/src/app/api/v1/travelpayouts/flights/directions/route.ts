// cms/src/app/api/v1/travelpayouts/flights/directions/route.ts

import { NextRequest } from 'next/server';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { enrichFlights } from '@/integrations/travelpayouts/enrichment';
import { getPayload } from 'payload';
import config from '@payload-config';
import {
  errorResponse,
  cachedResponse,
  parseOriginFromRequest,
  parseCommonFlightParams,
  HTTP_CACHE_TTL,
} from '../../utils';

export const dynamic = 'force-dynamic';

/**
 * GET /api/v1/travelpayouts/flights/directions
 *
 * Популярные направления полётов.
 *
 * Логика определяется комбинацией параметров:
 * - origin only → популярные направления ИЗ города (sorting=route, unique=true)
 * - destination only → популярные направления В город (sorting=route, unique=true)
 * - origin + destination → конкретный маршрут (sorting=price, unique=false)
 *
 * Query params:
 * - origin: IATA код города отправления (опционально — определяется по гео)
 * - destination: IATA код города назначения
 * - departDate: дата вылета YYYY-MM-DD или YYYY-MM
 * - direct: true/false (только прямые рейсы)
 * - sorting: price/route/distance_unit_price (для конкретного маршрута)
 * - currency: RUB, USD, EUR (default: RUB)
 * - locale: ru, en (default: ru)
 * - limit: number (default: 30, max: 1000)
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  // Парсинг общих параметров
  const commonParams = parseCommonFlightParams(searchParams, config);
  if ('error' in commonParams) {
    return commonParams.error;
  }
  const { currency, locale, limit } = commonParams;

  // Парсинг origin (explicit или из geo)
  const { origin: geoOrigin, isExplicit: isOriginExplicit, geo } = parseOriginFromRequest(
    searchParams,
    request.headers,
  );

  // Парсинг остальных параметров
  const destination = searchParams.get('destination')?.toUpperCase();
  const departDate = searchParams.get('departDate') || undefined;
  const direct = searchParams.get('direct') === 'true' || undefined;

  // Определяем origin: используем geo только если destination не указан
  // Если указан только destination — ищем направления В город из любого origin
  const origin = destination && !isOriginExplicit ? undefined : geoOrigin;

  // Валидация: нужен хотя бы один из origin/destination
  if (!origin && !destination) {
    return errorResponse(
      'MISSING_PARAMS',
      'At least one of "origin" or "destination" is required',
      400,
    );
  }

  // Определяем тип запроса для sorting/unique:
  // - Конкретный маршрут (origin + destination) → sorting по запросу, unique=false (если не задано явно)
  // - Популярные направления (только один параметр) → sorting=route, unique=true (если не задано явно)
  const isSpecificRoute = Boolean(origin && destination);
  const sorting = isSpecificRoute
    ? (searchParams.get('sorting') as 'price' | 'route' | 'distance_unit_price') || 'price'
    : 'route';
  
  // Поддержка явного параметра unique из query string
  const explicitUnique = searchParams.get('unique');
  const unique = explicitUnique !== null 
    ? explicitUnique === 'true' 
    : !isSpecificRoute;

  console.log(
    `[directions] ${isSpecificRoute ? 'Route' : 'Directions'} ${origin || 'ANY'} → ${destination || 'ANY'} depart=${departDate || 'any'} direct=${direct || false} unique=${unique}`,
  );

  // Запрос к API
  const result = await aviasalesProvider.getPricesForDates({
    origin,
    destination,
    departure_at: departDate,
    direct,
    currency,
    market: locale,
    sorting,
    unique,
    limit,
  });

  if (!result.success) {
    console.error('[directions] API error:', result.error);
    return errorResponse('API_ERROR', result.error?.message || 'Travelpayouts API error', 500);
  }

  // Обогатить данные названиями из БД
  let enrichedData;
  try {
    const payload = await getPayload({ config });
    enrichedData = await enrichFlights(payload, result.data || []);
  } catch (error) {
    console.error('[directions] Enrichment failed:', error);
    // При ошибке обогащения возвращаем сырые данные
    return cachedResponse(
      result.data,
      HTTP_CACHE_TTL.PRICES_V3,
      {
        warning: { code: 'ENRICHMENT_FAILED', message: 'Returning raw data' },
        geo: {
          detected: !isOriginExplicit && Boolean(origin),
          origin: origin || null,
          visitorCountry: geo.country,
        },
      },
    );
  }

  return cachedResponse(
    enrichedData,
    HTTP_CACHE_TTL.PRICES_V3,
    {
      geo: {
        detected: !isOriginExplicit && Boolean(origin),
        origin: origin || null,
        visitorCountry: geo.country,
      },
    },
  );
}
