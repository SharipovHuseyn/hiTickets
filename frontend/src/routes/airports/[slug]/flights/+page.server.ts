import { getAirportBySlug } from '$lib/server/cms/airport';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const slug = params.slug;
	const airport = await getAirportBySlug(slug);
	// console.debug('Airport data loaded for slug:', slug, airport);
	// Здесь можно добавить логику загрузки данных о рейсах для данного аэропорта
	return {
		slug,
		airport: airport?.docs?.[0]
	};
};
