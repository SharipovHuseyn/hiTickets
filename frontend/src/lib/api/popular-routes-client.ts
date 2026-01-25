// frontend/src/lib/api/popular-routes-client.ts

import type { PopularRoute, PopularRoutesResponse } from '$lib/server/cms/flights-types';

/** Базовый URL CMS API */
const CMS_API_URL = import.meta.env.VITE_PAYLOAD_API_URL || 'http://localhost:3000/api';

/**
 * Параметры запроса популярных маршрутов
 */
export interface PopularRoutesParams {
	origin: string;
	currency?: string;
	locale?: string;
}

/**
 * Получает популярные маршруты из CMS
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
