// frontend/src/lib/server/geo/index.ts

import { getCitiesByCountry, getCityByIataCode } from '$lib/server/cms/city';
import { getCountryByIsoCode } from '$lib/server/cms/countries';
import type { LocaleOption } from '$lib/server/cms/api';
import { DEFAULT_CITY } from './country-mapping';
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
 * 3. Fallback: заголовки + lookup в CMS (cities/countries)
 * 4. Ultimate fallback: полный дефолтный geo-профиль
 *
 * @param request - HTTP запрос (для извлечения headers)
 * @param locale - Локаль пользователя (fallback: ru)
 * @returns Информация о геолокации
 */
export async function getUserGeolocation(request: Request, locale?: string): Promise<GeoInfo> {
	const headers = request.headers;
	const ip = getClientIP(headers);
	const normalizedLocale = normalizeLocale(locale);

	console.log('[GEO] === Geolocation Request ===');
	console.log('[GEO] Client IP:', ip);

	// Для локальных IP использовать fallback сразу
	if (isLocalIP(ip)) {
		console.log('[GEO] Local IP detected, using fallback');
		return await getGeoFromHeaders(headers, normalizedLocale);
	}

	// Попытка определить через Travelpayouts API
	try {
		const geo = await fetchTravelpayoutsGeo(ip, normalizedLocale);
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
	return await getGeoFromHeaders(headers, normalizedLocale);
}

/**
 * Получить геолокацию через Travelpayouts /whereami API
 *
 * Документация: https://support.travelpayouts.com/hc/ru/articles/205895898
 *
 * @param ip - IP адрес для определения геолокации
 * @param locale - Локаль пользователя
 * @returns Геоинформация или null при ошибке
 */
async function fetchTravelpayoutsGeo(ip: string, locale: LocaleOption): Promise<GeoInfo | null> {
	try {
		const resolvedLocale = locale ?? 'ru';
		const url = `${TRAVELPAYOUTS_API_URL}/whereami?ip=${ip}&locale=${resolvedLocale}`;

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
 * 2. cf-ipcountry + поиск города в CMS (cities)
 * 3. Полный дефолтный geo-профиль
 *
 * @param headers - HTTP заголовки
 * @param locale - Локаль пользователя
 * @returns Геоинформация
 */
async function getGeoFromHeaders(headers: Headers, locale: LocaleOption): Promise<GeoInfo> {
	const headerGeo = extractGeoFromHeaders(headers);

	console.log('[GEO] Headers geo:', {
		ip: headerGeo.ip,
		country: headerGeo.country,
		city: headerGeo.city
	});

	// Если есть город из заголовков - используем его
	if (headerGeo.city) {
		// cf-ipcity возвращает название города, нужно преобразовать в IATA
		const cityUpper = headerGeo.city.toUpperCase();
		const iataCode = cityUpper.substring(0, 3);

		let resolvedCountry = headerGeo.country;

		// Если страна отсутствует, пытаемся определить через CMS: city(iata) -> countryCode -> countries(isoCode)
		if (!resolvedCountry) {
			resolvedCountry = await resolveCountryByCityIata(iataCode, locale);
		}

		return {
			iataCode,
			city: headerGeo.city,
			country: resolvedCountry,
			detected: false,
			method: 'headers'
		};
	}

	// Если есть страна - получаем город из CMS коллекции cities
	if (headerGeo.country) {
		const cityByCountry = await resolveCityByCountryCode(headerGeo.country, locale);

		if (cityByCountry) {
			return {
				iataCode: cityByCountry.iataCode,
				city: cityByCountry.city,
				country: headerGeo.country,
				detected: false,
				method: 'headers'
			};
		}

		const defaultGeo = await getDefaultGeoValues(locale);

		return {
			iataCode: defaultGeo.iataCode,
			city: defaultGeo.city,
			country: defaultGeo.country,
			detected: false,
			method: 'headers'
		};
	}

	// Ultimate fallback - полный набор дефолтных geo значений
	const defaultGeo = await getDefaultGeoValues(locale);
	console.log('[GEO] No geo data, using defaults:', defaultGeo);

	return {
		iataCode: defaultGeo.iataCode,
		city: defaultGeo.city,
		country: defaultGeo.country,
		detected: false,
		method: 'default'
	};
}

async function getDefaultGeoValues(
	locale: LocaleOption
): Promise<Pick<GeoInfo, 'iataCode' | 'city' | 'country'>> {
	const hardcodedFallback = {
		iataCode: DEFAULT_CITY,
		city: 'Istanbul',
		country: 'TR'
	} satisfies Pick<GeoInfo, 'iataCode' | 'city' | 'country'>;

	try {
		const cityResult = await getCityByIataCode(DEFAULT_CITY, locale);
		const defaultCity = cityResult.docs[0];

		if (!defaultCity) {
			return hardcodedFallback;
		}

		const countryCode = defaultCity.countryCode || hardcodedFallback.country;
		const countryResult = await getCountryByIsoCode(countryCode, locale);
		const defaultCountry = countryResult.docs[0];

		return {
			iataCode: DEFAULT_CITY,
			city: defaultCity.name || hardcodedFallback.city,
			country: defaultCountry?.isoCode || countryCode
		};
	} catch (error) {
		console.error('[GEO] Failed to resolve default geo values from CMS:', error);
		return hardcodedFallback;
	}
}

async function resolveCityByCountryCode(
	countryCode: string,
	locale: LocaleOption
): Promise<{ iataCode: string; city: string | null } | null> {
	try {
		const cities = await getCitiesByCountry(countryCode.toUpperCase(), locale);
		const city = cities.docs[0];

		if (!city?.iataCode) {
			return null;
		}

		return {
			iataCode: city.iataCode,
			city: city.name || null
		};
	} catch (error) {
		console.error('[GEO] Failed to resolve city by country from CMS:', error);
		return null;
	}
}

async function resolveCountryByCityIata(
	cityIataCode: string,
	locale: LocaleOption
): Promise<string | null> {
	try {
		const cityResult = await getCityByIataCode(cityIataCode, locale);
		const city = cityResult.docs[0];

		if (!city?.countryCode) {
			return null;
		}

		const countryResult = await getCountryByIsoCode(city.countryCode, locale);
		const country = countryResult.docs[0];

		return country?.isoCode || city.countryCode;
	} catch (error) {
		console.error('[GEO] Failed to resolve country by city IATA from CMS:', error);
		return null;
	}
}

function normalizeLocale(locale?: string): LocaleOption {
	const normalizedLocale = locale?.trim();
	return (normalizedLocale || 'ru') as LocaleOption;
}

// Re-export types and utilities
export * from './types';
export * from './country-mapping';
export * from './extract-ip';
