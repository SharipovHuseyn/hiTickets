import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { fetchPopularRoutes } from '$lib/api/popular-routes-client';

/**
 * Загрузка популярных маршрутов для страницы /flights/routes
 *
 * Получает список маршрутов из CMS endpoint /api/v1/travelpayouts/flights/popular-routes
 * Маршруты обогащены названиями городов и отсортированы по первой букве destination
 *
 * @throws {Error} 400 - если отсутствует геолокация пользователя (iataCode)
 * @throws {Error} 502 - если CMS API недоступен или вернул ошибку
 */
export const load: PageServerLoad = async (event) => {
	const { locals, fetch } = event;
	const { userGeo, userPrefs } = locals;

	// Проверяем наличие геолокации
	if (!userGeo?.iataCode) {
		console.error('[routes/+page.server] Missing userGeo.iataCode');
		throw error(400, {
			message: 'Не удалось определить ваше местоположение. Пожалуйста, разрешите геолокацию или попробуйте позже.'
		});
	}

	const origin = userGeo.iataCode;
	const currency = userPrefs?.currency || 'RUB';
	const locale = userPrefs?.locale || 'ru';

	console.log(`[routes/+page.server] Loading popular routes from ${origin}, currency: ${currency}, locale: ${locale}`);

	try {
		const result = await fetchPopularRoutes(
			{ origin, currency, locale },
			fetch
		);
        console.log('[routes/+page.server] Popular routes result:', result);
		console.log(`[routes/+page.server] Loaded ${result.data?.length || 0} popular routes`);

		return {
			popularRoutes: result.data || [],
			meta: {
				origin,
				originName: userGeo.city || origin,
				currency,
				locale,
				count: result.data?.length || 0,
				fromCache: result.meta?.fromCache ?? false
			}
		};
	} catch (err) {
		// Пробрасываем SvelteKit ошибки
		if (err && typeof err === 'object' && 'status' in err) {
			throw err;
		}

		console.error('[routes/+page.server] Error:', err);
		throw error(502, {
			message: err instanceof Error ? err.message : 'Произошла ошибка при загрузке маршрутов'
		});
	}
};
