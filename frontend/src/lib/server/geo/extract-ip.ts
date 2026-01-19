// frontend/src/lib/server/geo/extract-ip.ts

import type { HeaderGeo } from './types';

/**
 * Извлечь IP адрес клиента из HTTP заголовков
 * 
 * Поддерживает:
 * - Production: x-forwarded-for (Traefik reverse proxy)
 * - Cloudflare: cf-connecting-ip
 * - Local dev: x-real-ip или fallback на localhost
 * 
 * @param headers - HTTP заголовки запроса
 * @returns IP адрес клиента
 */
export function getClientIP(headers: Headers): string {
	// 1. Cloudflare (если используется)
	const cfIP = headers.get('cf-connecting-ip');
	if (cfIP) return cfIP;

	// 2. Traefik / Nginx (production)
	const forwardedFor = headers.get('x-forwarded-for');
	if (forwardedFor) {
		// x-forwarded-for может содержать список: "client, proxy1, proxy2"
		// Берём первый (реальный IP клиента)
		const firstIP = forwardedFor.split(',')[0].trim();
		if (firstIP) return firstIP;
	}

	// 3. Прямое подключение (local dev)
	const realIP = headers.get('x-real-ip');
	if (realIP) return realIP;

	// 4. Fallback для локальной разработки
	return '127.0.0.1';
}

/**
 * Извлечь геоданные из HTTP заголовков
 * 
 * Поддерживаемые заголовки:
 * - Cloudflare: cf-ipcountry, cf-ipcity, cf-region, cf-timezone
 * - Custom: x-geo-country, x-geo-city (если Traefik настроен с GeoIP)
 * 
 * @param headers - HTTP заголовки запроса
 * @returns Данные геолокации из заголовков
 */
export function extractGeoFromHeaders(headers: Headers): HeaderGeo {
	return {
		ip: getClientIP(headers),
		country: headers.get('cf-ipcountry') || headers.get('x-geo-country') || null,
		city: headers.get('cf-ipcity') || headers.get('x-geo-city') || null,
		region: headers.get('cf-region') || headers.get('x-geo-region') || null,
		timezone: headers.get('cf-timezone') || headers.get('x-geo-timezone') || null
	};
}

/**
 * Проверить, является ли IP локальным адресом
 */
export function isLocalIP(ip: string): boolean {
	return (
		ip === '127.0.0.1' ||
		ip === 'localhost' ||
		ip === '::1' ||
		ip === '::ffff:127.0.0.1' ||
		ip.startsWith('192.168.') ||
		ip.startsWith('10.') ||
		ip.startsWith('172.')
	);
}
