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
	return findInCollection('cities', {
		locale,
		where: {
			slug: {
				equals: slug
			}
		},
		limit: 1,
		pagination: false
	});
}

export { getCitiesSlugs, getCities, getCityBySlug };
