import { getAirlineBySlug } from '$lib/server/cms/airlines';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const airline = await getAirlineBySlug(event.params.slug, event.locale);
	return {
		airline: airline.docs[0]
	};
};
