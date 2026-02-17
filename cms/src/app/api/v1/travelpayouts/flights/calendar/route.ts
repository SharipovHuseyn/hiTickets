// cms/src/app/api/v1/travelpayouts/flights/calendar/route.ts

import { NextRequest } from 'next/server';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import config from '@payload-config';
import {
  errorResponse,
  cachedResponse,
  HTTP_CACHE_TTL,
} from '../../utils';
import { resolveLocale } from '../../../locale-utils';

export const dynamic = 'force-dynamic';

/**
 * GET /api/v1/travelpayouts/flights/calendar
 *
 * Сгруппированные дешевые авиабилеты.
 * Использует /aviasales/v3/grouped_prices
 * Возвращает самые дешевые билеты, найденные пользователями за последние 48 часов.
 *
 * Query params:
 * - origin (required): IATA-код города или аэропорта отправления (2-3 символа)
 * - destination (required): IATA-код города или аэропорта назначения (2-3 символа)
 * - currency: валюта цен (default: rub)
 * - group_by: departure_at | month (default: departure_at)
 * - departure_at: дата вылета в формате YYYY-MM или YYYY-MM-DD
 * - return_at: дата возвращения (пусто для билетов в один конец)
 * - market: маркет источника данных (default: ru)
 * - direct: рейсы без пересадок, true/false (default: false)
 * - min_trip_duration: минимальная длительность путешествия в днях
 * - max_trip_duration: максимальная длительность путешествия в днях
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const origin = searchParams.get('origin');
  const destination = searchParams.get('destination');

  if (!origin || !destination) {
    return errorResponse('MISSING_PARAMS', 'Both "origin" and "destination" are required', 400);
  }

  const minTrip = searchParams.get('min_trip_duration');
  const maxTrip = searchParams.get('max_trip_duration');
  const minTripDuration = minTrip ? parseInt(minTrip, 10) : undefined;
  const maxTripDuration = maxTrip ? parseInt(maxTrip, 10) : undefined;

  if ([minTripDuration, maxTripDuration].some((n) => n !== undefined && Number.isNaN(n))) {
    return errorResponse('INVALID_PARAMS', 'Trip duration parameters must be numbers', 400);
  }

  const marketResult = resolveLocale(searchParams.get('market'), config, 'ru');
  if (marketResult.invalidLocale) {
    return errorResponse(
      'INVALID_PARAMS',
      `Invalid market "${marketResult.invalidLocale}". Allowed: ${marketResult.validLocales.join(', ')}`,
      400,
    );
  }

  const params = {
    origin: origin.toUpperCase(),
    destination: destination.toUpperCase(),
    currency: searchParams.get('currency') || 'rub',
    group_by: (searchParams.get('group_by') as 'departure_at' | 'month') || 'departure_at',
    departure_at: searchParams.get('departure_at') || undefined,
    return_at: searchParams.get('return_at') || undefined,
    market: marketResult.locale,
    direct: searchParams.get('direct') === 'true' || undefined,
    min_trip_duration: minTripDuration,
    max_trip_duration: maxTripDuration,
  };

  console.log(
    `[calendar] ${params.origin} → ${params.destination}, ` +
    `departure: ${params.departure_at || 'any'}, return: ${params.return_at || 'one-way'}`
  );
  const result = await aviasalesProvider.getGroupedPrices(params);

  if (!result.success) {
    console.error('[calendar] Travelpayouts error:', result.error);
    return errorResponse('API_ERROR', result.error?.message || 'Travelpayouts API error', 500);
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

  return cachedResponse(
    { ...result, stats },
    HTTP_CACHE_TTL.GROUPED_V3,
  );
}
