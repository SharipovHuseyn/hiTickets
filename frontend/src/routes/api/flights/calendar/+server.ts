import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getCalendarPrices } from '$lib/server/cms/flights';
import { CACHE_TTL, buildCacheControl } from '$lib/api/cache-constants';

const MONTH_FORMAT = /^\d{4}-(0[1-9]|1[0-2])$/;

function formatMonth(year: string | null, monthNumber: string | null): string | undefined {
	if (!year || !monthNumber) {
		return undefined;
	}

	const parsedYear = Number(year);
	const parsedMonthNumber = Number(monthNumber);

	if (
		!Number.isInteger(parsedYear) ||
		!Number.isInteger(parsedMonthNumber) ||
		parsedMonthNumber < 1 ||
		parsedMonthNumber > 12
	) {
		return undefined;
	}

	return `${parsedYear}-${String(parsedMonthNumber).padStart(2, '0')}`;
}

type CalendarPayload = {
	data: unknown[];
	stats?: unknown;
	meta?: unknown;
};

function normalizeCalendarPayload(result: {
	data?: unknown;
	stats?: unknown;
	meta?: unknown;
}): CalendarPayload {
	if (Array.isArray(result.data)) {
		return {
			data: result.data,
			stats: result.stats,
			meta: result.meta
		};
	}

	if (result.data && typeof result.data === 'object') {
		const nested = result.data as Record<string, unknown>;
		if (Array.isArray(nested.data)) {
			return {
				data: nested.data,
				stats: nested.stats,
				meta: nested.meta ?? result.meta
			};
		}
	}

	return {
		data: [],
		stats: result.stats,
		meta: result.meta
	};
}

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
		const formattedMonth = MONTH_FORMAT.test(month || '')
			? month || undefined
			: formatMonth(url.searchParams.get('year'), url.searchParams.get('monthNumber'));
		const departureat = url.searchParams.get('departure_at') || formattedMonth || month;
		const groupBy = (url.searchParams.get('group_by') || 'departure_at') as
			| 'departure_at'
			| 'month';

		const direct = url.searchParams.get('direct') === 'true';
		const currencyParam = url.searchParams.get('currency') || cookies.get('currency') || 'rub';
		const locale = url.searchParams.get('locale') || cookies.get('locale') || 'ru';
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

		const normalized = normalizeCalendarPayload(result);

		// Возвращаем результат с кэшированием
		return json(
			{
				success: true,
				data: normalized.data,
				stats: normalized.stats,
				meta: normalized.meta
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
