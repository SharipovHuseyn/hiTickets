import { getUserGeolocation } from '$lib/server/cms/flights';
import type { LayoutServerLoad } from './$types';

/**
 * Root layout server load - выполняется один раз при загрузке приложения
 * Получает геолокацию пользователя и передаёт её всем дочерним страницам
 */
export const load: LayoutServerLoad = async () => {
	// Единственный запрос геолокации для всего приложения
	const userGeo = await getUserGeolocation();
	
	console.log('[+layout.server] User geolocation loaded:', userGeo);
	
	return {
		userGeo
	};
};
