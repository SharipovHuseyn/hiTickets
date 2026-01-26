import type { PageServerLoad } from './$types';
import { getCountriesSlugs } from '$lib/server/cms/countries';
import type { LocaleOption } from '$lib/server/cms/api';

export const load: PageServerLoad = async (event) => {
	const userLocale = (event.locals.userPrefs.locale as LocaleOption) || 'ru';
	const slugs = await getCountriesSlugs(userLocale);
	return {
		slugs
	};
};
