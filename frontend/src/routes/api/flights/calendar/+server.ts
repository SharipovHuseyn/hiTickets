import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getCalendarPrices } from '$lib/server/cms/flights';
import { CACHE_TTL, buildCacheControl } from '$lib/api/cache-constants';

/**
 * BFF API endpoint для получения календаря цен
 * Преобразует параметры frontend→CMS (month→departure_at, locale→market)
 * GET /api/flights/calendar?origin=MOW&destination=LED&month=2026-02&direct=true
 * 
 * Поддерживаемые параметры:
 * - origin, destination (required)
 * - month или departure_at: YYYY-MM или YYYY-MM-DD
 * - currency: default 'rub'
 * - locale или market: default 'ru'
 * - group_by: 'departure_at' (default) или 'month'
 * - direct: true/false
 * - return_at: дата возвращения (опционально)
 * - min_trip_duration, max_trip_duration: опционально
 */
export const GET: RequestHandler = async ({ url, cookies }) => {
	try {
		// Валидация обязательных параметров
		const origin = url.searchParams.get('origin');
		const destination = url.searchParams.get('destination');

		if (!origin || !destination) {
			return json(
				{
					success: false,
					error: { message: 'Missing required parameters: origin and destination' }
				},
				{ status: 400 }
			);
		}

		// Извлекаем параметры с обратной совместимостью
		// month → departure_at, locale → market для CMS API
		const month = url.searchParams.get('month'); // YYYY-MM или YYYY-MM-DD
		const departureat = url.searchParams.get('departure_at') || month;
		const groupBy = (url.searchParams.get('group_by') || 'departure_at') as 'departure_at' | 'month';
		
		const direct = url.searchParams.get('direct') === 'true';
		const currencyParam = url.searchParams.get('currency') || cookies.get('currency') || 'rub';
		const locale = (url.searchParams.get('locale') || cookies.get('locale') || 'ru') as 'ru' | 'en';
		const market = url.searchParams.get('market') || locale; // market параметр для CMS

		// Параметры для round-trip
		const minTripDuration = url.searchParams.get('min_trip_duration');
		const maxTripDuration = url.searchParams.get('max_trip_duration');
		const returnAt = url.searchParams.get('return_at');

		// Формируем параметры запроса для CMS (соответствуют Travelpayouts API)
		const params = {
			origin: origin.toUpperCase(),
			destination: destination.toUpperCase(),
			departure_at: departureat || undefined,
			return_at: returnAt || undefined,
			group_by: groupBy,
			currency: currencyParam.toLowerCase(),
			market,
			direct: direct || undefined,
			...(minTripDuration && { min_trip_duration: parseInt(minTripDuration, 10) }),
			...(maxTripDuration && { max_trip_duration: parseInt(maxTripDuration, 10) })
		};

		console.log('[API] Calendar request:', params);

		// Загружаем данные календаря
		const result = await getCalendarPrices(params);
		console.log('[API] Calendar result:', { success: result.success, dataLength: result });
		if (!result.success) {
			return json(
				{
					success: false,
					error: result.error || { message: 'Failed to fetch calendar data' }
				},
				{ status: 500 }
			);
		}

		// Возвращаем результат с кэшированием
		return json(
			{
				success: true,
				data: result.data,
				stats: result.stats
			},
			{
				headers: {
					'Cache-Control': buildCacheControl(CACHE_TTL.CALENDAR)
				}
			}
		);
	} catch (error) {
		console.error('[API] Error loading calendar:', error);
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
