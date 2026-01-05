import { getAirportBySlug } from '$lib/server/cms/airport';
import type { PageServerLoad } from './$types';

const CMS_URL = process.env.VITE_CMS_URL || 'http://localhost:3000';

export const load: PageServerLoad = async ({ params, url, fetch }) => {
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
		const apiUrl = new URL(`${CMS_URL}/api/travelpayouts/flights/directions`);
		apiUrl.searchParams.set('origin', airportData.iataCode);
		apiUrl.searchParams.set('mode', 'from');
		apiUrl.searchParams.set('limit', limit.toString());
		if (direct) {
			apiUrl.searchParams.set('direct', 'true');
		}

		const response = await fetch(apiUrl.toString());
		const flights = await response.json();

		console.log('[FLIGHTS DEBUG] Response from API:', JSON.stringify(flights, null, 2));

		return {
			slug,
			airport: airportData,
			flights,
			filters: { sorting, direct, limit }
		};
	} catch (error) {
		console.error('Error loading flights:', error);
		return {
			slug,
			airport: airportData,
			flights: { success: false, error: { message: 'Не удалось загрузить рейсы' } },
			filters: { sorting, direct, limit }
		};
	}
};
