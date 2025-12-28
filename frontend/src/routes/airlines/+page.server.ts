import type { PageServerLoad } from './$types';
import { getAirlinesSlugs } from '$lib/server/cms/airlines';

export const load: PageServerLoad = async (event) => {
	const slugs = await getAirlinesSlugs(event.locals.locale);
	// console.debug('[LOAD] Airlines slugs:', slugs.docs);
	return {
		slugs
	};
};
