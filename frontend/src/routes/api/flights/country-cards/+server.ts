import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { CACHE_TTL, buildCacheControl } from '$lib/api/cache-constants';

/**
 * API endpoint для получения данных карточек стран
 * GET /api/flights/country-cards?origin=MOW&locale=ru
 *
 * Proxy to CMS /api/v1/travelpayouts/country-cards endpoint
 */
export const GET: RequestHandler = async ({ url, cookies, fetch: serverFetch }) => {
	try {
		// Извлекаем параметры
		const origin = url.searchParams.get('origin') || undefined;
		const locale = url.searchParams.get('locale') || cookies.get('locale') || 'ru';
		const currency = url.searchParams.get('currency') || cookies.get('currency') || 'RUB';
		const limit = url.searchParams.get('limit') ? parseInt(url.searchParams.get('limit')!, 10) : 7;

		// Получаем CMS базовый URL из переменных окружения
		const cmsBaseUrl = process.env.CMS_URL || 'http://localhost:3000';

		// Формируем URL к CMS endpoint
		const queryParams = new URLSearchParams({
			locale,
			currency,
			limit: limit.toString()
		});

		if (origin) {
			queryParams.append('origin', origin);
		}

		const cmsUrl = `${cmsBaseUrl}/api/v1/travelpayouts/country-cards?${queryParams}`;

		console.log('[country-cards] Proxying request to CMS:', cmsUrl);

		// Вызываем CMS endpoint
		const response = await serverFetch(cmsUrl);

		if (!response.ok) {
			console.error('[country-cards] CMS returned error:', response.status, response.statusText);
			return json(
				{
					success: false,
					error: {
						message: `CMS API error: ${response.status} ${response.statusText}`
					}
				},
				{ status: response.status }
			);
		}

		const cmsData = await response.json();

		// Возвращаем результат
		return json(
			{
				success: cmsData.success,
				data: cmsData.data,
				meta: cmsData.meta
			},
			{
				headers: {
					'Cache-Control': buildCacheControl(CACHE_TTL.COUNTRY_CARDS)
				}
			}
		);
	} catch (error) {
		console.error('[country-cards] Error:', error);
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
