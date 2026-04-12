import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getFlightDirections } from '$lib/server/cms/flights';
import type { DirectionsParams } from '$lib/server/cms/flights-types';
import type { FlightSearchMode } from '$lib';
import { CACHE_TTL, buildCacheControl } from '$lib/api/cache-constants';
import type { CmsLocale } from '$lib/server/cms/locale-types';

/**
 * API endpoint для получения данных о рейсах
 * GET /api/flights/directions?origin=LED&mode=cheapest&destination=BUS&limit=10
 */
export const GET: RequestHandler = async ({ url, cookies }) => {
	try {
		// Валидация обязательных параметров
		const origin = url.searchParams.get('origin');
		if (!origin) {
			return json(
				{ success: false, error: { message: 'Missing required parameter: origin' } },
				{ status: 400 }
			);
		}

		// Извлекаем параметры
		const mode = (url.searchParams.get('mode') as FlightSearchMode) || 'upcoming';
		const destination = url.searchParams.get('destination') || undefined;
		const limit = parseInt(url.searchParams.get('limit') || '10');
		const departDate = url.searchParams.get('departDate') || new Date().toISOString().split('T')[0];
		const currency = url.searchParams.get('currency') || cookies.get('currency') || 'RUB';
		const locale = url.searchParams.get('locale') || cookies.get('locale') || 'ru';

		// Базовые параметры
		// CMS endpoint логика:
		// - origin only → направления ИЗ города (sorting=route, unique=true)
		// - origin + destination → конкретный маршрут (sorting=price, unique=false)
		const requestParams: DirectionsParams = {
			origin,
			destination,
			departDate,
			limit,
			currency,
			locale: locale as CmsLocale
		};

		// Параметры в зависимости от режима
		switch (mode) {
			case 'upcoming':
				// Ближайшие даты: без дополнительных параметров
				break;

			case 'cheapest':
				// Самые дешевые: сортировка по цене
				requestParams.sorting = 'price';
				break;

			case 'direct':
				// Только прямые рейсы
				requestParams.direct = true;
				break;

			default:
				return json(
					{ success: false, error: { message: `Invalid mode: ${mode}` } },
					{ status: 400 }
				);
		}

		console.log('[API] Flight directions request:', requestParams);

		// Загружаем данные рейсов
		const flights = await getFlightDirections(requestParams);

		// Возвращаем результат
		return json(
			{
				success: true,
				data: {
					flights,
					mode,
					timestamp: Date.now()
				}
			},
			{
				headers: {
					'Cache-Control': buildCacheControl(CACHE_TTL.DIRECTIONS)
				}
			}
		);
	} catch (error) {
		console.error('[API] Error loading flight directions:', error);
		return json(
			{
				success: false,
				error: {
					message: error instanceof Error ? error.message : 'Unknown error'
				}
			},
			{ status: 500 }
		);
	}
};
