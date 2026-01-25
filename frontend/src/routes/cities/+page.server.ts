import type { PageServerLoad } from './$types';
import { getCitiesSlugs } from '$lib/server/cms/cities';
import type { LocaleOption } from '$lib/server/cms/api';

export const load: PageServerLoad = async (event) => {
	const userLocale = (event.locals.userPrefs.locale as LocaleOption) || 'ru';
	const slugs = await getCitiesSlugs(userLocale);
	return {
		slugs
	};
};
