import { getFlightNavigationData } from '$lib/server/cms/flights';
import { findGlobal, type LocaleOption } from '$lib/server/cms/api';
import type { LayoutServerLoad } from './$types';

/**
 * Root layout server load - выполняется один раз при загрузке приложения
 * Получает геолокацию пользователя через cookie или определяет заново
 * Загружает данные для блока навигации FlightsNavigationBlock
 */
export const load: LayoutServerLoad = async ({ locals }) => {
	const userGeo = locals.userGeo;
	const userLocale = (locals.userPrefs.locale as LocaleOption) || 'ru';
	const userCurrency = locals.userPrefs.currency || 'RUB';

	// Загрузить данные для навигационного меню
	let flightNavigation = null;
	if (userGeo?.iataCode) {
		try {
			console.log('[+layout.server] Fetching flight navigation data for origin:', userGeo.iataCode);
			const navigationResponse = await getFlightNavigationData({
				origin: userGeo.iataCode,
				locale: userLocale,
				currency: userCurrency,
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
	} else {
		console.warn('[+layout.server] Missing userGeo.iataCode; skipping flight navigation fetch');
	}

	// Загрузить site-globals для логотипа, соц.сетей, SEO-суффиксов, footer
	let siteGlobals = null;
	try {
		siteGlobals = await findGlobal('site-globals', {
			locale: userLocale
		});
		console.log('[+layout.server] Site globals loaded');
	} catch (error) {
		console.error('[+layout.server] Error loading site globals:', error);
	}
	// console.log('[+layout.server] Site globals data:', siteGlobals);
	return {
		userGeo,
		userPrefs: locals.userPrefs,
		flightNavigation,
		siteGlobals
	};
};
