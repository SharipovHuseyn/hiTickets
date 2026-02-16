import { getUserGeolocation } from '$lib/server/geo';
import type { Handle } from '@sveltejs/kit';
import type { UserGeo } from './lib/types';

/**
 * SvelteKit server hooks - выполняются для каждого запроса
 * Здесь мы обогащаем event.locals данными геолокации пользователя
 */
export const handle: Handle = async ({ event, resolve }) => {
	// Предпочтения пользователя (валюта/язык)
	const currencyCookie = event.cookies.get('currency') || 'RUB';
	const localeCookie = event.cookies.get('locale') || 'ru';
	if (!event.cookies.get('currency')) {
		event.cookies.set('currency', currencyCookie, {
			path: '/',
			maxAge: 60 * 60 * 24 * 365, // 1 год
			httpOnly: false,
			sameSite: 'lax',
			secure: process.env.NODE_ENV === 'production'
		});
	}
	if (!event.cookies.get('locale')) {
		event.cookies.set('locale', localeCookie, {
			path: '/',
			maxAge: 60 * 60 * 24 * 365, // 1 год
			httpOnly: false,
			sameSite: 'lax',
			secure: process.env.NODE_ENV === 'production'
		});
	}

	event.locals.userPrefs = {
		currency: currencyCookie,
		locale: localeCookie
	};

	// Попытка прочитать geo информацию из cookie
	const userGeoRaw = event.cookies.get('userGeo');
	let userGeo: UserGeo | null = null;

	if (userGeoRaw) {
		try {
			userGeo = JSON.parse(userGeoRaw);
			console.log('[HOOKS] Using cached userGeo from cookie:', userGeo);
		} catch (e) {
			console.error('[HOOKS] Failed to parse userGeo cookie:', e);
		}
	}

	// Если cookie нет - определить геолокацию и установить cookie
	if (!userGeo) {
		console.log('[HOOKS] No userGeo cookie, determining geolocation...');

		const geo = await getUserGeolocation(event.request, event.locals.userPrefs.locale || 'ru');

		userGeo = {
			iataCode: geo.iataCode,
			city: geo.city,
			country: geo.country
		};

		// Установить cookie для последующих запросов
		event.cookies.set('userGeo', JSON.stringify(userGeo), {
			path: '/',
			maxAge: 3600, // 1 час
			httpOnly: false, // Доступно в JavaScript
			sameSite: 'lax',
			secure: process.env.NODE_ENV === 'production'
		});

		console.log('[HOOKS] Geolocation determined:', {
			...userGeo,
			detected: geo.detected,
			method: geo.method
		});
	}

	// Обогащаем event.locals
	event.locals.userGeo = {
		iataCode: userGeo.iataCode,
		city: userGeo.city,
		country: userGeo.country
	};

	return resolve(event);
};
