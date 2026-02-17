// cms/src/app/api/v1/travelpayouts/flights/special-offers/route.ts

import { NextRequest } from 'next/server';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import config from '@payload-config';
import {
  errorResponse,
  cachedResponse,
  parseOriginFromRequest,
  HTTP_CACHE_TTL,
} from '../../utils';
import { resolveLocale } from '../../../locale-utils';

export const dynamic = 'force-dynamic';

/**
 * GET /api/v1/travelpayouts/flights/special-offers
 *
 * Спецпредложения (v3 API)
 *
 * Query params:
 * - origin: IATA код (опционально, по гео)
 * - destination: IATA код (опционально)
 * - locale: ru | en (default: ru)
 * - currency: RUB, USD, EUR (default: RUB)
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const { origin, geo } = parseOriginFromRequest(searchParams, request.headers);

  const localeResult = resolveLocale(searchParams.get('locale'), config, 'ru');
  if (localeResult.invalidLocale) {
    return errorResponse(
      'INVALID_PARAMS',
      `Invalid locale "${localeResult.invalidLocale}". Allowed: ${localeResult.validLocales.join(', ')}`,
      400,
    );
  }
  const params = {
    origin,
    destination: searchParams.get('destination')?.toUpperCase(),
    locale: localeResult.locale,
    currency: searchParams.get('currency') || 'RUB',
  };

  console.log('[special-offers] Request params:', params);
  const result = await aviasalesProvider.getSpecialOffers(params);

  if (!result.success) {
    console.error('[special-offers] Travelpayouts error:', result.error);
    return errorResponse('API_ERROR', result.error?.message || 'Travelpayouts API error', 500);
  }

  return cachedResponse(
    result.data,
    HTTP_CACHE_TTL.SPECIAL_OFFERS_V3,
    {
      geo: {
        origin,
        visitorCountry: geo.country,
      },
    },
  );
}
