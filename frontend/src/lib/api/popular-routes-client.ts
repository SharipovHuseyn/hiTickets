// frontend/src/lib/api/popular-routes-client.ts

import type { PopularRoute, PopularRoutesResponse } from '$lib/server/cms/flights-types';
import { createCache } from '$lib/utils/cache.svelte';

/** Базовый URL CMS API */
const CMS_API_URL = import.meta.env.VITE_PAYLOAD_API_URL || 'http://localhost:3000/api';

// Кеш с TTL 1 час (популярные маршруты меняются редко)
const popularRoutesCache = createCache<PopularRoutesResponse>({
	ttl: 60 * 60 * 1000,
	maxSize: 50
});

/**
 * Параметры запроса популярных маршрутов
 */
export interface PopularRoutesParams {
	origin: string;
	currency?: string;
	locale?: string;
}

/**
 * Внутренняя функция получения популярных маршрутов из CMS
 */
async function fetchPopularRoutesInternal(
	params: PopularRoutesParams,
	fetchFn: typeof fetch
): Promise<PopularRoutesResponse> {
	const { origin, currency = 'RUB', locale = 'ru' } = params;

	const searchParams = new URLSearchParams({
		origin,
		currency,
		locale
	});

	const url = `${CMS_API_URL}/v1/travelpayouts/flights/popular-routes?${searchParams.toString()}`;

	console.log('[POPULAR_ROUTES_CLIENT] Fetching:', url);

	const response = await fetchFn(url, {
		headers: {
			Accept: 'application/json'
		}
	});

	if (!response.ok) {
		console.error(`[POPULAR_ROUTES_CLIENT] HTTP error: ${response.status} ${response.statusText}`);
		throw new Error(`Ошибка загрузки маршрутов: ${response.status}`);
	}

	const result: PopularRoutesResponse = await response.json();

	if (!result.success) {
		console.error('[POPULAR_ROUTES_CLIENT] API error:', result.error);
		throw new Error(result.error?.message || 'Ошибка загрузки маршрутов');
	}

	console.log(`[POPULAR_ROUTES_CLIENT] Loaded ${result.data?.length || 0} routes`);

	return result;
}

/**
 * Получает популярные маршруты из CMS с кешем
 *
 * @param params - Параметры запроса (origin, currency, locale)
 * @param fetchFn - Функция fetch (для SSR используется event.fetch)
 * @returns Ответ с популярными маршрутами
 * @throws Error если API недоступен или вернул ошибку
 */
export async function fetchPopularRoutes(
	params: PopularRoutesParams,
	fetchFn: typeof fetch = fetch
): Promise<PopularRoutesResponse> {
	const { origin, currency = 'RUB', locale = 'ru' } = params;

	// Генерируем ключ кеша
	const cacheKey = `${origin}:${currency}:${locale}`;

	// Используем кеш с автоматической загрузкой
	const result = await popularRoutesCache.get(cacheKey, () =>
		fetchPopularRoutesInternal(params, fetchFn)
	);

	if (!result) {
		throw new Error('Failed to load popular routes from cache');
	}

	return result;
}

/**
 * Получает популярные маршруты с обработкой ошибок
 * Возвращает пустой массив при ошибке вместо выброса исключения
 *
 * @param params - Параметры запроса
 * @param fetchFn - Функция fetch
 * @returns Массив популярных маршрутов (пустой при ошибке)
 */
export async function fetchPopularRoutesSafe(
	params: PopularRoutesParams,
	fetchFn: typeof fetch = fetch
): Promise<PopularRoute[]> {
	try {
		const response = await fetchPopularRoutes(params, fetchFn);
		return response.data || [];
	} catch (error) {
		console.error('[POPULAR_ROUTES_CLIENT] Error (safe):', error);
		return [];
	}
}
