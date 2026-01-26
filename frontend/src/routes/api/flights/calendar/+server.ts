import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getCalendarPrices } from '$lib/server/cms/flights';
import { CACHE_TTL, buildCacheControl } from '$lib/api/cache-constants';

/**
 * BFF API endpoint для получения календаря цен
 * GET /api/flights/calendar?origin=MOW&destination=LED&month=2026-02&direct=true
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

		// Извлекаем параметры
		const month = url.searchParams.get('month'); // YYYY-MM
		const direct = url.searchParams.get('direct') === 'true';
		const currency = url.searchParams.get('currency') || cookies.get('currency') || 'RUB';
		const locale = (url.searchParams.get('locale') || cookies.get('locale') || 'ru') as 'ru' | 'en';

		// Параметры для round-trip
		const minTripDuration = url.searchParams.get('min_trip_duration');
		const maxTripDuration = url.searchParams.get('max_trip_duration');

		// Формируем параметры запроса
		const params = {
			origin: origin.toUpperCase(),
			destination: destination.toUpperCase(),
			departure_at: month,
			group_by: 'departure_at' as const,
			currency,
			locale,
			direct,
			...(minTripDuration && { min_trip_duration: parseInt(minTripDuration, 10) }),
			...(maxTripDuration && { max_trip_duration: parseInt(maxTripDuration, 10) })
		};

		console.log('[API] Calendar request:', params);

		// Загружаем данные календаря
		const result = await getCalendarPrices(params);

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
