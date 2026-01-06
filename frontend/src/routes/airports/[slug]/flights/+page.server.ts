import { getAirportBySlug } from '$lib/server/cms/airport';
import { getFlightDirections } from '$lib/server/cms/flights';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url }) => {
	const slug = params.slug;
	const airport = await getAirportBySlug(slug);

	if (!airport?.docs?.[0]) {
		return {
			slug,
			airport: null,
			flights: { success: false, data: [] }
		};
	}

	const airportData = airport.docs[0];

	// Параметры фильтрации из URL
	const sorting = url.searchParams.get('sorting') || 'price';
	const direct = url.searchParams.get('direct') === 'true';
	const limit = parseInt(url.searchParams.get('limit') || '10');

	// Загружаем популярные направления из аэропорта
	try {
		const flights = await getFlightDirections({
			origin: airportData.iataCode,
			mode: 'from',
			limit,
			direct: direct || undefined
		});

		return {
			slug,
			airport: airportData,
			flights,
			filters: { sorting, direct, limit }
		};
	} catch (error) {
		console.error('[FLIGHTS] Error loading flights:', error);
		return {
			slug,
			airport: airportData,
			flights: { success: false, error: { message: 'Не удалось загрузить рейсы' } },
			filters: { sorting, direct, limit }
		};
	}
};
