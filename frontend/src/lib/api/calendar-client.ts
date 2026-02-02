import { createCache } from '$lib/utils/cache.svelte';
import type { CalendarPrice } from '$lib/server/cms/flights-types';
import type { DayPrice, FilterType } from '$lib/types/tickets-calendar';
import { transformCalendarPrices, type CalendarStats } from './calendar-transform';

/**
 * Параметры запроса календаря цен
 */
export interface CalendarFetchParams {
	origin: string;
	destination: string;
	/** Month in YYYY-MM format */
	month?: string;
	/** Filter type: one-way, round-trip, direct-only */
	filterType?: FilterType;
	currency?: string;
	locale?: 'ru' | 'en';
}

/**
 * Ответ API календаря
 */
export interface CalendarResponse {
	data: CalendarPrice[];
	stats: CalendarStats;
}

/**
 * Трансформированный ответ для компонента
 */
export interface TransformedCalendarResponse {
	prices: DayPrice[];
	stats: CalendarStats;
	month: string;
}

// Кеш для данных календаря (TTL: 60 минут - данные обновляются редко)
const calendarCache = createCache<TransformedCalendarResponse>({
	ttl: 60 * 60 * 1000,
	maxSize: 100
});

/**
 * Генерирует ключ кеша на основе параметров
 */
function getCacheKey(params: CalendarFetchParams): string {
	const { origin, destination, month, filterType, currency, locale } = params;
	return `${origin}:${destination}:${month || 'current'}:${filterType || 'one-way'}:${currency || 'RUB'}:${locale || 'ru'}`;
}

/**
 * Конвертирует FilterType в параметры API
 */
function getFilterParams(filterType: FilterType): {
	direct?: boolean;
	min_trip_duration?: number;
	max_trip_duration?: number;
} {
	switch (filterType) {
		case 'direct-only':
			return { direct: true };
		case 'round-trip':
			return { min_trip_duration: 1, max_trip_duration: 30 };
		case 'one-way':
		default:
			return {};
	}
}

/**
 * Получает текущий месяц в формате YYYY-MM
 */
function getCurrentMonth(): string {
	const now = new Date();
	const year = now.getFullYear();
	const month = String(now.getMonth() + 1).padStart(2, '0');
	return `${year}-${month}`;
}

/**
 * Загружает данные календаря цен (с кешированием и трансформацией)
 *
 * @param params Параметры запроса
 * @param forceRefresh Принудительная загрузка без кеша
 * @returns Трансформированные данные для компонента TicketsPriceCalendar
 */
export async function fetchCalendarPrices(
	params: CalendarFetchParams,
	forceRefresh = false
): Promise<TransformedCalendarResponse> {
	const month = params.month || getCurrentMonth();
	const cacheKey = getCacheKey({ ...params, month });

	// Проверяем кеш
	if (!forceRefresh) {
		const cached = calendarCache.getSync(cacheKey);
		if (cached) {
			console.log('[CLIENT] Using cached calendar data:', cacheKey);
			return cached;
		}
	}

	// Формируем параметры запроса
	const filterParams = getFilterParams(params.filterType || 'one-way');
	const searchParams = new URLSearchParams({
		origin: params.origin.toUpperCase(),
		destination: params.destination.toUpperCase(),
		month,
		...(params.currency && { currency: params.currency }),
		...(params.locale && { locale: params.locale }),
		...(filterParams.direct !== undefined && { direct: String(filterParams.direct) }),
		...(filterParams.min_trip_duration && {
			min_trip_duration: String(filterParams.min_trip_duration)
		}),
		...(filterParams.max_trip_duration && {
			max_trip_duration: String(filterParams.max_trip_duration)
		})
	});

	const url = `/api/flights/calendar?${searchParams.toString()}`;
	console.log('[CLIENT] Fetching calendar prices:', url);

	try {
		const response = await fetch(url);

		if (!response.ok) {
			const errorData = await response.json();
			throw new Error(errorData.error?.message || `HTTP ${response.status}`);
		}

		const result = await response.json();

		if (!result.success) {
			throw new Error(result.error?.message || 'Failed to load calendar');
		}

		const apiData = result as { success: true; data: CalendarPrice[]; stats: CalendarStats };

		// Проверяем что data - массив
		const calendarData = Array.isArray(apiData.data) ? apiData.data : [];

		// Создаем stats если отсутствует в ответе API
		const stats: CalendarStats = apiData.stats || {
			minPrice: null,
			maxPrice: null,
			avgPrice: null,
			daysWithPrices: calendarData.length,
			groupBy: 'departure_at'
		};

		// Трансформируем данные для компонента
		const prices = transformCalendarPrices(calendarData, stats);

		const transformedData: TransformedCalendarResponse = {
			prices,
			stats,
			month
		};

		// Сохраняем в кеш
		calendarCache.set(cacheKey, transformedData);

		return transformedData;
	} catch (error) {
		console.error('[CLIENT] Error fetching calendar:', error);
		throw error;
	}
}

/**
 * Очищает кеш календаря (полностью или по маршруту)
 */
export function clearCalendarCache(route?: { origin: string; destination: string }): void {
	if (route) {
		// Удаляем все записи для конкретного маршрута
		const prefix = `${route.origin}:${route.destination}:`;
		const keys = calendarCache.keys().filter((key) => key.startsWith(prefix));
		keys.forEach((key) => calendarCache.delete(key));
	} else {
		// Полная очистка
		calendarCache.clear();
	}
}

/**
 * Получает информацию о кеше календаря
 */
export function getCalendarCacheInfo(): { size: number; keys: string[] } {
	return {
		size: calendarCache.size,
		keys: calendarCache.keys()
	};
}
