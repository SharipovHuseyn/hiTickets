import { createCache } from '$lib/utils/cache.svelte';
import type { ApiResponse, CalendarPrice } from '$lib/server/cms/flights-types';
import type { CmsLocale } from '$lib/server/cms/locale-types';
import type { FilterType } from '$lib/types/tickets-calendar';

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
	locale?: CmsLocale;
}

/**
 * Ответ API календаря (формат совпадает с getCalendarPrices)
 */
export interface CalendarResponse extends ApiResponse<CalendarPrice[]> {
	stats?: {
		minPrice: number | null;
		maxPrice: number | null;
		avgPrice: number | null;
	};
}

// Кеш для данных календаря (TTL: 60 минут - данные обновляются редко)
const calendarCache = createCache<CalendarResponse>({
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
 * Загружает данные календаря цен (с кешированием)
 *
 * @param params Параметры запроса
 * @param forceRefresh Принудительная загрузка без кеша
 * @returns Данные в формате getCalendarPrices
 */
export async function fetchCalendarPrices(
	params: CalendarFetchParams,
	forceRefresh = false
): Promise<CalendarResponse> {
	const month = params.month || getCurrentMonth();
	const cacheKey = getCacheKey({ ...params, month });

	// Проверяем кеш
	if (!forceRefresh) {
		const cached = calendarCache.getSync(cacheKey);
		if (cached) {
			console.log('[CLIENT] ✅ CACHE HIT:', cacheKey);
			console.log('[CLIENT] 📦 Cached data:', {
				success: cached.success,
				dataLength: cached.data,
				stats: cached.stats,
				meta: cached.meta
			});
			return cached;
		} else {
			console.log('[CLIENT] ❌ CACHE MISS:', cacheKey);
		}
	} else {
		console.log('[CLIENT] 🔄 FORCE REFRESH (bypassing cache):', cacheKey);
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
	console.log('[CLIENT] 🌐 Fetching from API:', url);

	try {
		const response = await fetch(url);

		if (!response.ok) {
			const errorData = await response.json();
			console.error('[CLIENT] ❌ API error:', response.status, errorData);
			throw new Error(errorData.error?.message || `HTTP ${response.status}`);
		}

		const result = await response.json();
		console.log('[CLIENT] 📥 Raw API response:', {
			success: result.success,
			dataType: Array.isArray(result.data) ? 'array' : typeof result.data,
			dataLength: result.data,
			stats: result.stats,
			meta: result.meta
		});

		if (!result.success) {
			throw new Error(result.error?.message || 'Failed to load calendar');
		}

		const apiData = result as CalendarResponse;

		// Нормализуем результат: гарантируем что data - это массив
		const normalizedResponse: CalendarResponse = {
			success: apiData.success,
			data: Array.isArray(apiData.data) ? apiData.data : [],
			stats: apiData.stats,
			meta: apiData.meta
		};

		console.log('[CLIENT] 🔧 Normalized response:', {
			success: normalizedResponse.success,
			dataLength: normalizedResponse.data?.length ?? 0,
			stats: normalizedResponse.stats,
			meta: normalizedResponse.meta
		});

		// Сохраняем в кеш
		calendarCache.set(cacheKey, normalizedResponse);
		console.log('[CLIENT] 💾 Saved to cache:', cacheKey);

		return normalizedResponse;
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
