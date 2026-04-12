import type { LocaleOption } from './api';
import { findInCollection } from './api';
import type { PaginatedDocs } from './custom-types';
import type { City } from './payload-types';

async function getCitiesSlugs(locale?: LocaleOption): Promise<PaginatedDocs<City>> {
	return findInCollection('cities', {
		locale,
		select: {
			name: true,
			slug: true,
			iataCode: true,
			country: true
		},
		pagination: false
	});
}

async function getCities(locale?: LocaleOption): Promise<PaginatedDocs<City>> {
	return findInCollection('cities', {
		locale
	});
}

async function getCityBySlug(slug: string, locale?: LocaleOption): Promise<City | null> {
	const result = await findInCollection('cities', {
		locale,
		where: {
			slug: {
				equals: slug
			}
		},
		limit: 1,
		pagination: false
	});
	return result.docs[0] ?? null;
}

/**
 * Получить список аэропортов города по IATA коду
 * @param cityCode - IATA код города (например: MOW, NYC)
 * @returns массив аэропортов с IATA-кодом и названием
 */
async function getCityAirports(
	cityCode: string
): Promise<Array<{ iataCode: string; name: string }>> {
	const PAYLOAD_API_URL = process.env.PAYLOAD_API_URL || 'http://localhost:3000/api';
	const url = `${PAYLOAD_API_URL}/cities/${cityCode.toUpperCase()}/airports`;

	try {
		const response = await fetch(url);

		if (!response.ok) {
			console.error(`[CITIES_SERVER] Airports fetch failed: ${response.status}`);
			return [];
		}

		const result: { success: boolean; data?: Array<{ iataCode: string; name: string }> } =
			await response.json();

		return result.success && result.data ? result.data : [];
	} catch (error) {
		console.error(`[CITIES_SERVER] Error fetching airports for ${cityCode}:`, error);
		return [];
	}
}

export { getCitiesSlugs, getCities, getCityBySlug, getCityAirports };
