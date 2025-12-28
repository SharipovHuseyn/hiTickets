import type { PageServerLoad } from './$types';
import { getCitiesSlugs } from '$lib/server/cms/cities';

export const load: PageServerLoad = async (event) => {
	const slugs = await getCitiesSlugs(event.locals.locale);
	return {
		slugs
	};
};