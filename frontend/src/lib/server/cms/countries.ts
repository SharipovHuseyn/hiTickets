import type { LocaleOption } from './api';
import { findInCollection } from './api';
import type { PaginatedDocs } from './custom-types';
import type { Country } from './payload-types';

async function getCountriesSlugs(locale?: LocaleOption): Promise<PaginatedDocs<Country>> {
	return findInCollection('countries', {
		locale,
		select: {
			name: true,
			slug: true,
			isoCode: true
		},
		pagination: false
	});
}

async function getCountries(locale?: LocaleOption): Promise<PaginatedDocs<Country>> {
	return findInCollection('countries', {
		locale
	});
}

async function getCountryBySlug(
	slug: string,
	locale?: LocaleOption
): Promise<PaginatedDocs<Country>> {
	return findInCollection('countries', {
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

async function getCountryByIsoCode(
	isoCode: string,
	locale?: LocaleOption
): Promise<PaginatedDocs<Country>> {
	return findInCollection('countries', {
		locale,
		where: {
			isoCode: {
				equals: isoCode.toUpperCase()
			}
		},
		limit: 1,
		pagination: false
	});
}

export { getCountriesSlugs, getCountries, getCountryBySlug, getCountryByIsoCode };
