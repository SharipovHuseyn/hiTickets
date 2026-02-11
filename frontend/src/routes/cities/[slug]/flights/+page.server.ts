import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';

const PAYLOAD_API_URL = process.env.PAYLOAD_API_URL || 'http://localhost:3000/api';

export const load: PageServerLoad = async ({ params, locals, fetch }) => {
	const { slug } = params;
	const userGeo = locals.userGeo?.iataCode || null;
	const locale = locals.userPrefs?.locale || 'ru';
	const currency = locals.userPrefs?.currency || 'RUB';

	// Build URL with query params
	const url = new URL(`${PAYLOAD_API_URL}/v1/cities/${slug}/page`);
	if (userGeo) url.searchParams.set('origin', userGeo);
	url.searchParams.set('locale', locale);
	url.searchParams.set('currency', currency);

	// console.log('[CITY_FLIGHTS] Fetching from unified endpoint:', url.toString());

	const response = await fetch(url.toString());

	if (!response.ok) {
		if (response.status === 404) {
			throw error(404, 'City not found');
		}
		console.error('[CITY_FLIGHTS] API error:', response.status, response.statusText);
		throw error(500, 'Failed to load city data');
	}

	const data = await response.json();

	console.log('[CITY_FLIGHTS] Data loaded successfully:', {
		city: data.data?.pageData?.name,
		hasOrigin: data.data?.userGeo?.success,
		factsCount: Object.keys(data.data?.facts || {}).length,
		flightsClassified: data.data?.flights ? Object.keys(data.data.flights).length : 0,
		calendarDays: data.data?.calendar?.length || 0
	});

	// API wraps response in {success: true, data: {...}}

	console.log('[CITY_FLIGHTS] Unified API response structure:', data.data.calendar.data.length);
	return data.data;
};
