import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ request, params }) => {
    const slug = params.slug;

    // Здесь можно добавить логику загрузки данных о рейсах для данного аэропорта
	return {
        slug,
    };
};
