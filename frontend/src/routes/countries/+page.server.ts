import type { PageServerLoad } from './$types';
import { getCountriesSlugs } from '$lib/server/cms/countries';

export const load: PageServerLoad = async (event) => {
	const slugs = await getCountriesSlugs(event.locals.locale);
	return {
		slugs
	};
};