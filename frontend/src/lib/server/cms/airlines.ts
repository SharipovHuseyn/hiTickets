import type { LocaleOption } from './api';
import { findInCollection } from './api';
import type { PaginatedDocs } from './custom-types';
import type { Airline } from './payload-types';

async function getAirlinesSlugs(locale?: LocaleOption): Promise<PaginatedDocs<Airline>> {
	return findInCollection('airlines', {
		locale,
		select: {
			name: true,
			slug: true,
			iataCode: true
		},
		pagination: false
	});
}

async function getAirlines(locale?: LocaleOption): Promise<PaginatedDocs<Airline>> {
	return findInCollection('airlines', {
		locale
	});
}

async function getAirlineBySlug(slug: string, locale?: LocaleOption): Promise<Airline | null> {
	return findInCollection('airlines', {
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

export { getAirlinesSlugs, getAirlines, getAirlineBySlug };
