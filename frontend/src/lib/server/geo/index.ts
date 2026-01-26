// frontend/src/lib/server/geo/index.ts

import { getCityFromCountry, DEFAULT_CITY } from './country-mapping';
import { getClientIP, extractGeoFromHeaders, isLocalIP } from './extract-ip';
import type { GeoInfo, TravelpayoutsWhereAmI } from './types';

/**
 * Базовый URL Travelpayouts API
 */
const TRAVELPAYOUTS_API_URL = 'http://api.travelpayouts.com';

/**
 * Определить геолокацию пользователя
 *
 * Алгоритм:
 * 1. Извлечь IP из заголовков
 * 2. Попытка вызова Travelpayouts /whereami?ip={ip}
 * 3. Fallback: заголовки (cf-ipcountry) + маппинг страна→город
 * 4. Ultimate fallback: дефолтный город (MOW)
 *
 * @param request - HTTP запрос (для извлечения headers)
 * @returns Информация о геолокации
 */
export async function getUserGeolocation(request: Request): Promise<GeoInfo> {
	const headers = request.headers;
	const ip = getClientIP(headers);

	console.log('[GEO] === Geolocation Request ===');
	console.log('[GEO] Client IP:', ip);

	// Для локальных IP использовать fallback сразу
	if (isLocalIP(ip)) {
		console.log('[GEO] Local IP detected, using fallback');
		return getGeoFromHeaders(headers);
	}

	// Попытка определить через Travelpayouts API
	try {
		const geo = await fetchTravelpayoutsGeo(ip);
		if (geo) {
			console.log('[GEO] Travelpayouts success:', {
				iata: geo.iataCode,
				city: geo.city,
				country: geo.country
			});
			return geo;
		}
	} catch (error) {
		console.error('[GEO] Travelpayouts error:', error);
	}

	// Fallback на заголовки
	console.log('[GEO] Falling back to headers');
	return getGeoFromHeaders(headers);
}

/**
 * Получить геолокацию через Travelpayouts /whereami API
 *
 * Документация: https://support.travelpayouts.com/hc/ru/articles/205895898
 *
 * @param ip - IP адрес для определения геолокации
 * @returns Геоинформация или null при ошибке
 */
async function fetchTravelpayoutsGeo(ip: string): Promise<GeoInfo | null> {
	try {
		const url = `${TRAVELPAYOUTS_API_URL}/whereami?ip=${ip}&locale=ru`;

		console.log('[GEO] Fetching Travelpayouts:', url);

		const response = await fetch(url, {
			headers: {
				Accept: 'application/json'
			},
			// Таймаут 5 секунд
			signal: AbortSignal.timeout(5000)
		});

		if (!response.ok) {
			console.error('[GEO] Travelpayouts HTTP error:', response.status, response.statusText);
			return null;
		}

		const data: TravelpayoutsWhereAmI = await response.json();

		// Валидация ответа - проверяем только обязательное поле iata
		if (!data.iata) {
			console.error('[GEO] Invalid Travelpayouts response:', data);
			return null;
		}

		// Нормализация IATA кода (должен быть 3 символа)
		const iataCode = data.iata.length === 3 ? data.iata : data.iata.substring(0, 3);

		return {
			iataCode,
			city: data.name || null,
			country: data.country_code || null,
			detected: true,
			method: 'travelpayouts'
		};
	} catch (error) {
		// Логируем ошибку но не пробрасываем - используем fallback
		console.error(
			'[GEO] Travelpayouts fetch failed:',
			error instanceof Error ? error.message : error
		);
		return null;
	}
}

/**
 * Определить геолокацию из HTTP заголовков (fallback)
 *
 * Использует:
 * 1. cf-ipcity (Cloudflare) - если доступен
 * 2. cf-ipcountry + маппинг страна→город
 * 3. Дефолтный город (MOW)
 *
 * @param headers - HTTP заголовки
 * @returns Геоинформация
 */
function getGeoFromHeaders(headers: Headers): GeoInfo {
	const headerGeo = extractGeoFromHeaders(headers);

	console.log('[GEO] Headers geo:', {
		ip: headerGeo.ip,
		country: headerGeo.country,
		city: headerGeo.city
	});

	// Если есть город из заголовков - используем его
	if (headerGeo.city) {
		// cf-ipcity возвращает название города, нужно преобразовать в IATA
		// Пока используем как есть (можно добавить маппинг город→IATA)
		const cityUpper = headerGeo.city.toUpperCase();

		return {
			iataCode: cityUpper.substring(0, 3), // Первые 3 буквы как приближение
			city: headerGeo.city,
			country: headerGeo.country,
			detected: false,
			method: 'headers'
		};
	}

	// Если есть страна - используем маппинг
	if (headerGeo.country) {
		const iataCode = getCityFromCountry(headerGeo.country);

		return {
			iataCode,
			city: null,
			country: headerGeo.country,
			detected: false,
			method: 'headers'
		};
	}

	// Ultimate fallback - дефолтный город
	console.log('[GEO] No geo data, using default:', DEFAULT_CITY);

	return {
		iataCode: DEFAULT_CITY,
		city: null,
		country: null,
		detected: false,
		method: 'default'
	};
}

// Re-export types and utilities
export * from './types';
export * from './country-mapping';
export * from './extract-ip';
