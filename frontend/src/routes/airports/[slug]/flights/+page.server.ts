import { getAirportBySlug } from '$lib/server/cms/airport';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ request, params }) => {
    const slug = params.slug;
    const airport = await getAirportBySlug(slug);
    // Здесь можно добавить логику загрузки данных о рейсах для данного аэропорта
	return {
        slug,
        airport
    };
};
