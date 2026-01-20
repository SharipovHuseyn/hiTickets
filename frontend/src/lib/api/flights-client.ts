import { createCache } from '$lib/utils/cache.svelte';
import type { ApiResponse } from '$lib/server/cms/flights-types';
import type { NormalizedDirection } from '$lib/server/cms/flights-types';

/**
 * Параметры запроса рейсов
 */
export interface FlightDirectionsParams {
	origin: string;
	mode: 'upcoming' | 'cheapest' | 'direct';
	destination?: string;
	currency?: string;
	locale?: 'ru' | 'en';
	limit?: number;
	departDate?: string;
}

/**
 * Ответ API рейсов
 */
export interface FlightDirectionsResponse {
	flights: ApiResponse<NormalizedDirection[]>;
	mode: string;
	timestamp: number;
}

/**
 * Состояние загрузки
 */
export interface LoadingState {
	loading: boolean;
	error: string | null;
}

// Кеш для данных рейсов (TTL: 5 минут)
const flightsCache = createCache<FlightDirectionsResponse>({
	ttl: 5 * 60 * 1000,
	maxSize: 50
});

/**
 * Генерирует ключ кеша на основе параметров
 */
function getCacheKey(params: FlightDirectionsParams): string {
	const { origin, mode, destination, limit, departDate, currency, locale } = params;
	return `${origin}:${mode}:${destination || 'any'}:${limit || 10}:${departDate || 'today'}:${currency || 'RUB'}:${locale || 'ru'}`;
}

/**
 * Получает данные о рейсах (с кешированием)
 * 
 * @param params Параметры запроса
 * @param forceRefresh Принудительная загрузка без кеша
 * @returns Данные рейсов
 */
export async function fetchFlightDirections(
	params: FlightDirectionsParams,
	forceRefresh = false
): Promise<FlightDirectionsResponse> {
	const cacheKey = getCacheKey(params);

	// Если не force refresh и есть валидный кеш - возвращаем
	if (!forceRefresh) {
		const cached = flightsCache.getSync(cacheKey);
		if (cached) {
			console.log('[CLIENT] Using cached flight data:', cacheKey);
			return cached;
		}
	}

	// Формируем URL с параметрами
	const searchParams = new URLSearchParams({
		origin: params.origin,
		mode: params.mode,
		...(params.destination && { destination: params.destination }),
		...(params.currency && { currency: params.currency }),
		...(params.locale && { locale: params.locale }),
		...(params.limit && { limit: params.limit.toString() }),
		...(params.departDate && { departDate: params.departDate })
	});

	const url = `/api/flights/directions?${searchParams.toString()}`;
	console.log('[CLIENT] Fetching flight directions:', url);

	try {
		const response = await fetch(url);
		
		if (!response.ok) {
			const errorData = await response.json();
			throw new Error(errorData.error?.message || `HTTP ${response.status}`);
		}

		const result = await response.json();
		
		if (!result.success) {
			throw new Error(result.error?.message || 'Failed to load flights');
		}

		const data = result.data as FlightDirectionsResponse;
		
		// Сохраняем в кеш
		flightsCache.set(cacheKey, data);
		
		return data;
	} catch (error) {
		console.error('[CLIENT] Error fetching flight directions:', error);
		throw error;
	}
}

/**
 * Очищает кеш рейсов (полностью или по ключу)
 */
export function clearFlightsCache(origin?: string): void {
	if (origin) {
		// Удаляем все записи для конкретного аэропорта
		const keys = flightsCache.keys().filter(key => key.startsWith(`${origin}:`));
		keys.forEach(key => flightsCache.delete(key));
	} else {
		// Полная очистка
		flightsCache.clear();
	}
}

/**
 * Получает информацию о кеше
 */
export function getFlightsCacheInfo(): { size: number; keys: string[] } {
	return {
		size: flightsCache.size,
		keys: flightsCache.keys()
	};
}
