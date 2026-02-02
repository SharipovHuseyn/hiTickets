import { getUserGeolocation } from '$lib/server/geo';
import { getFlightNavigationData } from '$lib/server/cms/flights';
import { findGlobal } from '$lib/server/cms/api';
import type { LayoutServerLoad } from './$types';

/**
 * Root layout server load - выполняется один раз при загрузке приложения
 * Получает геолокацию пользователя через cookie или определяет заново
 * Загружает данные для навигационного меню FlightsNavigationMenu
 */
export const load: LayoutServerLoad = async ({ request, cookies }) => {
	// Попытка прочитать geo информацию из cookie
	const userGeoRaw = cookies.get('userGeo');
	let userGeo = null;

	if (userGeoRaw) {
		try {
			userGeo = JSON.parse(userGeoRaw);
			console.log('[+layout.server] Using cached userGeo from cookie:', userGeo);
		} catch (e) {
			console.error('[+layout.server] Failed to parse userGeo cookie:', e);
		}
	}

	// Если cookie нет - определить геолокацию и установить cookie
	if (!userGeo) {
		console.log('[+layout.server] No userGeo cookie, determining geolocation...');

		const geo = await getUserGeolocation(request);

		userGeo = {
			iataCode: geo.iataCode,
			city: geo.city,
			country: geo.country
		};

		// Установить cookie для последующих запросов
		cookies.set('userGeo', JSON.stringify(userGeo), {
			path: '/',
			maxAge: 3600, // 1 час
			httpOnly: false, // Доступно в JavaScript
			sameSite: 'lax',
			secure: process.env.NODE_ENV === 'production'
		});

		console.log('[+layout.server] Geolocation determined:', {
			...userGeo,
			detected: geo.detected,
			method: geo.method
		});
	}

	// Загрузить данные для навигационного меню
	let flightNavigation = null;
	try {
		console.log('[+layout.server] Fetching flight navigation data for origin:', userGeo.iataCode);
		const navigationResponse = await getFlightNavigationData({
			origin: userGeo.iataCode,
			locale: 'ru',
			currency: 'RUB',
			limit: 7
		});

		if (navigationResponse.success && navigationResponse.data) {
			flightNavigation = navigationResponse.data;
			console.log('[+layout.server] Flight navigation data loaded:', {
				countries: flightNavigation.countries.length,
				cities: flightNavigation.cities.length,
				airlines: flightNavigation.airlines.length,
				airports: flightNavigation.airports.length,
				routes: flightNavigation.routes.length
			});
		} else {
			console.error('[+layout.server] Failed to load flight navigation:', navigationResponse.error);
		}
	} catch (error) {
		console.error('[+layout.server] Error loading flight navigation:', error);
	}

	// Загрузить page-globals для логотипа, соц.сетей, SEO-суффиксов, footer
	let pageGlobals = null;
	try {
		pageGlobals = await findGlobal('page-globals', {
			locale: 'ru' // Локаль будет позже доступна через locals
		});
		console.log('[+layout.server] Page globals loaded');
	} catch (error) {
		console.error('[+layout.server] Error loading page globals:', error);
	}

	return {
		userGeo: {
			iataCode: userGeo.iataCode,
			city: userGeo.city,
			country: userGeo.country
		},
		flightNavigation,
		pageGlobals
	};
};
