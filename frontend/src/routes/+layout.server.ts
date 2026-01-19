import { getUserGeolocation } from '$lib/server/geo';
import type { LayoutServerLoad } from './$types';

/**
 * Root layout server load - выполняется один раз при загрузке приложения
 * Получает геолокацию пользователя через cookie или определяет заново
 */
export const load: LayoutServerLoad = async ({ request, cookies }) => {
	// Попытка прочитать из cookie (установленного при предыдущем визите)
	let userGeoCode = cookies.get('userGeo');

	// Если cookie нет - определить геолокацию и установить cookie
	if (!userGeoCode) {
		console.log('[+layout.server] No userGeo cookie, determining geolocation...');

		const geo = await getUserGeolocation(request);

		// Установить cookie для последующих запросов
		cookies.set('userGeo', geo.iataCode, {
			path: '/',
			maxAge: 3600, // 1 час
			httpOnly: false, // Доступно в JavaScript
			sameSite: 'lax',
			secure: process.env.NODE_ENV === 'production'
		});

		// Также сохраняем полную информацию
		cookies.set(
			'userGeoFull',
			JSON.stringify({
				iataCode: geo.iataCode,
				city: geo.city,
				country: geo.country
			}),
			{
				path: '/',
				maxAge: 3600,
				httpOnly: false,
				sameSite: 'lax',
				secure: process.env.NODE_ENV === 'production'
			}
		);

		userGeoCode = geo.iataCode;

		console.log('[+layout.server] Geolocation determined:', {
			iataCode: geo.iataCode,
			city: geo.city,
			country: geo.country,
			detected: geo.detected,
			method: geo.method
		});
	} else {
		console.log('[+layout.server] Using cached userGeo from cookie:', userGeoCode);
	}

	// Получить полную информацию из cookie userGeoFull
	const userGeoFullRaw = cookies.get('userGeoFull');
	let userGeoFull = null;

	if (userGeoFullRaw) {
		try {
			userGeoFull = JSON.parse(userGeoFullRaw);
		} catch (e) {
			console.error('[+layout.server] Failed to parse userGeoFull cookie:', e);
		}
	}

	return {
		userGeo: {
			iataCode: userGeoCode,
			city: userGeoFull?.city || null,
			country: userGeoFull?.country || null
		}
	};
};
