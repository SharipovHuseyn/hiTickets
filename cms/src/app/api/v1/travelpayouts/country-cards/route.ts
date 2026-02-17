// cms/src/app/api/v1/travelpayouts/country-cards/route.ts

import { NextRequest } from 'next/server';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { getPayload } from 'payload';
import config from '@payload-config';
import {
  errorResponse,
  cachedResponse,
  parseOriginFromRequest,
  HTTP_CACHE_TTL,
} from '../utils';
import { resolveLocale } from '../../locale-utils';

export const dynamic = 'force-dynamic';

/**
 * GET /api/v1/travelpayouts/country-cards
 *
 * Получить данные о странах для отображения карточек популярных направлений.
 * Алгоритм:
 * 1. Получить top 7 city-directions от origin, отсортированные по цене
 * 2. Извлечь коды destination (города)
 * 3. Для каждого города получить связанную страну из CMS
 * 4. Вернуть массив с {name, isoCode, image} для каждой уникальной страны
 *
 * Кеширование: 24 часа (86400 секунд)
 *
 * Query params:
 * - origin: IATA код города отправления (опционально, определяется по гео)
 * - locale: ru, en (default: ru)
 * - limit: количество top направлений для анализа (default: 7)
 * - currency: RUB, USD, EUR (default: RUB)
 *
 * Response:
 * {
 *   success: true,
 *   data: [
 *     { name: "Таиланд", isoCode: "TH", image: "url-to-image" },
 *     ...
 *   ]
 * }
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const currency = searchParams.get('currency') || 'RUB';
  const localeResult = resolveLocale(searchParams.get('locale'), config, 'ru');
  if (localeResult.invalidLocale) {
    return errorResponse(
      'INVALID_PARAMS',
      `Invalid locale "${localeResult.invalidLocale}". Allowed: ${localeResult.validLocales.join(', ')}`,
      400,
    );
  }
  const locale = localeResult.locale;
  const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : 7;

  const { origin, geo } = parseOriginFromRequest(searchParams, request.headers);

  console.log(`[country-cards] Fetching top ${limit} directions FROM ${origin}`);

  // Получаем популярные направления используя v1/city-directions
  const directionsResult = await aviasalesProvider.getCityDirections({
    origin,
    currency,
    market: locale,
  });

  if (!directionsResult.success || !directionsResult.data) {
    console.error('[country-cards] Failed to fetch directions:', directionsResult.error);
    return errorResponse('API_ERROR', directionsResult.error?.message || 'No data returned', 500);
  }

  console.log('[country-cards] Received', Object.keys(directionsResult.data).length, 'directions');

  try {
    const payload = await getPayload({ config });

    // Получаем направления, отсортированные по цене (берём запасом, чтобы найти страны с изображениями)
    const directionEntries = Object.entries(directionsResult.data).sort(
      (a, b) => (a[1].price || Infinity) - (b[1].price || Infinity),
    );

    // Берём первые 100 направлений, чтобы не тянуть слишком много, но иметь запас для фильтрации по изображениям
    const destinationCodes = directionEntries.slice(0, 100).map(([code]) => code);
    console.log('[country-cards] Processing', destinationCodes.length, 'destination codes');

    // Получаем города с связанными странами
    const citiesData = await payload.find({
      collection: 'cities',
      where: {
        iataCode: { in: destinationCodes },
      },
      limit: destinationCodes.length,
      locale,
      depth: 2, // Загружаем связанные country
    });

    console.log('[country-cards] Loaded cities:', citiesData.docs.length);

    // Собираем уникальные страны и их ISO коды, и мапу город -> страна
    const countriesMap = new Map<string, string>(); // isoCode -> name
    const countryIsoCodes: string[] = [];
    const cityToCountry = new Map<string, string>();

    citiesData.docs.forEach((city) => {
      if (city.iataCode && city.country && typeof city.country === 'object' && 'isoCode' in city.country) {
        const countryData = city.country as { isoCode: string; name: string };
        cityToCountry.set(city.iataCode, countryData.isoCode);

        if (countryData.isoCode && !countriesMap.has(countryData.isoCode)) {
          countriesMap.set(countryData.isoCode, countryData.name);
          countryIsoCodes.push(countryData.isoCode);
        }
      }
    });

    console.log('[country-cards] Found', countryIsoCodes.length, 'unique countries');

    // Минимальная цена по стране из направлений
    const countryPrices = new Map<string, number>();
    directionEntries.forEach(([destinationCode, direction]) => {
      const countryIso = cityToCountry.get(destinationCode);
      if (!countryIso) return;
      if (typeof direction.price !== 'number') return;

      const current = countryPrices.get(countryIso);
      if (current === undefined || direction.price < current) {
        countryPrices.set(countryIso, direction.price);
      }
    });

    // Получаем полные данные стран с изображениями
    const countriesData = await payload.find({
      collection: 'countries',
      where: {
        isoCode: { in: countryIsoCodes },
      },
      limit: countryIsoCodes.length,
      locale,
      depth: 1, // Загружаем изображения из about.image
    });

    console.log('[country-cards] Loaded countries:', countriesData.docs.length);

    // Формируем результат
    const countryCards = countriesData.docs
      .map((country) => ({
        name: country.name,
        isoCode: country.isoCode,
        image: country.about?.image
          ? typeof country.about.image === 'string'
            ? country.about.image
            : (country.about.image as { url?: string }).url || null
          : null,
        price: countryPrices.get(country.isoCode) ?? null,
      }))
      .sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity))
      .slice(0, limit); // Первые N стран, изображение может отсутствовать

    console.log('[country-cards] Returning', countryCards.length, 'country cards');

    return cachedResponse(
      countryCards,
      HTTP_CACHE_TTL.CITY_DIRECTIONS_V1,
      {
        meta: {
          origin,
          locale,
          limit,
          count: countryCards.length,
        },
        geo: { visitorCountry: geo.country },
      },
    );
  } catch (error) {
    console.error('[country-cards] Error processing country cards:', error);
    return errorResponse(
      'INTERNAL_ERROR',
      error instanceof Error ? error.message : 'Unknown error',
      500,
    );
  }
}
