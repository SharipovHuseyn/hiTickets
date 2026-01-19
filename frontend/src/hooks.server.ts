import { getUserGeolocation } from '$lib/server/geo';
import type { Handle } from '@sveltejs/kit';

/**
 * SvelteKit server hooks - выполняются для каждого запроса
 * Здесь мы обогащаем event.locals данными геолокации пользователя
 */
export const handle: Handle = async ({ event, resolve }) => {
	// Попытка прочитать из cookie (установленного при предыдущем визите)
	let userGeoCode = event.cookies.get('userGeo');
	let userGeoFull = event.cookies.get('userGeoFull');

	// Если cookie нет - определить геолокацию и установить cookie
	if (!userGeoCode || !userGeoFull) {
		console.log('[HOOKS] No userGeo cookie, determining geolocation...');

		const geo = await getUserGeolocation(event.request);

		// Установить cookie для последующих запросов
		event.cookies.set('userGeo', geo.iataCode, {
			path: '/',
			maxAge: 3600, // 1 час
			httpOnly: false, // Доступно в JavaScript
			sameSite: 'lax',
			secure: process.env.NODE_ENV === 'production'
		});

		// Также сохраняем полную информацию
		const fullGeoData = {
			iataCode: geo.iataCode,
			city: geo.city,
			country: geo.country
		};

		event.cookies.set('userGeoFull', JSON.stringify(fullGeoData), {
			path: '/',
			maxAge: 3600,
			httpOnly: false,
			sameSite: 'lax',
			secure: process.env.NODE_ENV === 'production'
		});

		// Обогащаем event.locals
		event.locals.userGeo = fullGeoData;

		console.log('[HOOKS] Geolocation determined:', {
			...fullGeoData,
			detected: geo.detected,
			method: geo.method
		});
	} else {
		// Используем данные из cookie
		console.log('[HOOKS] Using cached userGeo from cookie:', userGeoCode);

		try {
			event.locals.userGeo = JSON.parse(userGeoFull);
		} catch {
			// Если не удалось распарсить - создаем объект вручную
			event.locals.userGeo = {
				iataCode: userGeoCode,
				city: null,
				country: null
			};
		}
	}

	return resolve(event);
};
