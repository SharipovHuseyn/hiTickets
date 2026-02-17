import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { fetchPopularRoutes } from '$lib/api/popular-routes-client';
import { findGlobal } from '$lib/server/cms/api';
import type { LocaleOption } from '$lib/server/cms/api';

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
			message:
				'Не удалось определить ваше местоположение. Пожалуйста, разрешите геолокацию или попробуйте позже.'
		});
	}

	const origin = userGeo.iataCode;
	const currency = userPrefs?.currency || 'RUB';
	const locale = userPrefs?.locale || 'ru';

	try {
		const result = await fetchPopularRoutes({ origin, currency, locale }, fetch);

		// Загрузить данные страницы flights-routes-page
		let pageData = null;
		try {
			pageData = await findGlobal('flights-routes-page', { locale: locale as LocaleOption });
			console.log('[flights/routes] Flights routes page data loaded');
		} catch (error) {
			console.error('[flights/routes] Error loading page data:', error);
		}

		return {
			popularRoutes: result.data || [],
			meta: {
				origin,
				originName: userGeo.city || origin,
				currency,
				locale,
				count: result.data?.length || 0,
				fromCache: result.meta?.fromCache ?? false
			},
			pageData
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
