import { getAirlineBySlug } from '$lib/server/cms/airlines';
import type { LocaleOption } from '$lib/server/cms/api';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const airline = await getAirlineBySlug(
		event.params.slug,
		event.locals.userPrefs.locale as LocaleOption
	);
	return {
		airline: airline.docs[0]
	};
};
