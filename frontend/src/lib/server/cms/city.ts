import { findInCollection, type LocaleOption } from './api';
import type { PaginatedDocs } from './custom-types';
import type { City, Airport } from '@ramis/payload-types';

/**
 * Получить все города (с пагинацией)
 */
async function getCities(locale?: LocaleOption): Promise<PaginatedDocs<City>> {
	return findInCollection('cities', {
		locale
	});
}

/**
 * Получить slugs городов (для static paths)
 */
async function getCitiesSlugs(locale?: LocaleOption): Promise<PaginatedDocs<City>> {
	return findInCollection('cities', {
		locale,
		select: {
			name: true,
			slug: true
		},
		pagination: false
	});
}

/**
 * Получить город по slug с depth=1 (связанные данные)
 */
async function getCityBySlug(slug: string, locale?: LocaleOption): Promise<PaginatedDocs<City>> {
	return findInCollection('cities', {
		locale,
		depth: 1,
		where: {
			slug: {
				equals: slug
			}
		},
		limit: 1,
		pagination: false
	});
}

/**
 * Получить все аэропорты города по IATA коду города
 */
async function getAirportsByCity(
	cityIataCode: string,
	locale?: LocaleOption
): Promise<PaginatedDocs<Airport>> {
	return findInCollection('airports', {
		locale,
		depth: 1,
		where: {
			cityCode: {
				equals: cityIataCode
			}
		},
		pagination: false
	});
}

/**
 * Получить все города страны по ISO коду страны
 */
async function getCitiesByCountry(
	countryCode: string,
	locale?: LocaleOption
): Promise<PaginatedDocs<City>> {
	return findInCollection('cities', {
		locale,
		where: {
			countryCode: {
				equals: countryCode
			}
		},
		limit: 100,
		pagination: false
	});
}

/**
 * Получить город по IATA коду
 */
async function getCityByIataCode(
	iataCode: string,
	locale?: LocaleOption
): Promise<PaginatedDocs<City>> {
	return findInCollection('cities', {
		locale,
		where: {
			iataCode: {
				equals: iataCode
			}
		},
		limit: 1,
		pagination: false
	});
}

export {
	getCities,
	getCitiesSlugs,
	getCityBySlug,
	getAirportsByCity,
	getCitiesByCountry,
	getCityByIataCode
};
