import { findInCollection, type LocaleOption } from './api';
import type { PaginatedDocs } from './custom-types';
import type { Airport } from './payload-types';

async function getAirportsSlugs(locale?: LocaleOption): Promise<PaginatedDocs<Airport>> {
	return findInCollection('airports', {
		locale,
		select: {
			name: true,
			slug: true
		},
		pagination: false
	});
}

async function getAirports(locale?: LocaleOption): Promise<PaginatedDocs<Airport>> {
	return findInCollection('airports', {
		locale
	});
}

async function getAirportBySlug(
	slug: string,
	locale?: LocaleOption
): Promise<PaginatedDocs<Airport>> {
	return findInCollection('airports', {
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

export { getAirportsSlugs, getAirports, getAirportBySlug };
