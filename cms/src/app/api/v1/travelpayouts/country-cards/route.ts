// cms/src/app/api/v1/travelpayouts/country-cards/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { parseGeoHeaders, getCityFromGeo } from '@/integrations/travelpayouts/utils/geo';
import { getPayload } from 'payload';
import config from '@payload-config';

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
  const geo = parseGeoHeaders(request.headers);

  const currency = searchParams.get('currency') || 'RUB';
  const localeParam = searchParams.get('locale')?.toLowerCase();
  const locale = localeParam === 'en' ? 'en' : 'ru';
  const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : 7;

  // Определяем origin из параметра или геолокации
  const explicitOrigin = searchParams.get('origin')?.toUpperCase();
  const origin = explicitOrigin || getCityFromGeo(geo);

  console.log(`[country-cards] Fetching top ${limit} directions FROM ${origin}`);

  // Получаем популярные направления используя v1/city-directions
  let directionsResult;
  try {
    directionsResult = await aviasalesProvider.getCityDirections({
      origin,
      currency,
      market: locale,
    });

    if (!directionsResult.success || !directionsResult.data) {
      console.error('[country-cards] Failed to fetch directions:', directionsResult.error);
      return NextResponse.json(
        {
          success: false,
          error: directionsResult.error || { code: 'NO_DATA', message: 'No data returned' },
        },
        { status: 500 }
      );
    }

    console.log('[country-cards] Received', Object.keys(directionsResult.data).length, 'directions from Travelpayouts');
  } catch (error) {
    console.error('[country-cards] Error fetching directions:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'API_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error',
        },
      },
      { status: 500 }
    );
  }

  try {
    const payload = await getPayload({ config });

    // Получаем направления, отсортированные по цене (берём запасом, чтобы найти страны с изображениями)
    const directionEntries = Object.entries(directionsResult.data).sort(
      (a, b) => (a[1].price || Infinity) - (b[1].price || Infinity),
    );

    // Берём первые 100 направлений, чтобы не тянуть слишком много, но иметь запас для фильтрации по изображениям
    const destinationCodes = directionEntries.slice(0, 100).map(([code]) => code);
    console.log('[country-cards] Top destination codes:', destinationCodes);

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

    console.log('[country-cards] Unique countries:', countryIsoCodes, countriesMap);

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
      depth: 1, // Загружаем изображения из media
    });

    console.log('[country-cards] Loaded countries:', countriesData.docs.length);

    // Формируем результат
    const countryCards = countriesData.docs
      .map((country) => ({
        name: country.name,
        isoCode: country.isoCode,
        image: country.media?.image
          ? typeof country.media.image === 'string'
            ? country.media.image
            : (country.media.image as { url?: string }).url || null
          : null,
        price: countryPrices.get(country.isoCode) ?? null,
      }))
      .sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity))
      .slice(0, limit); // Первые N стран, изображение может отсутствовать

    console.log('[country-cards] Country cards:', countryCards);

    // Возвращаем результат с кешированием на 24 часа
    return NextResponse.json(
      {
        success: true,
        data: countryCards,
        meta: {
          origin,
          locale,
          limit,
          count: countryCards.length,
        },
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=172800',
        },
      }
    );
  } catch (error) {
    console.error('[country-cards] Error processing country cards:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'PROCESSING_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error',
        },
      },
      { status: 500 }
    );
  }
}
