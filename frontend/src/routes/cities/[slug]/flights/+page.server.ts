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

	// console.log('[CITY_PAGE] Fetching from unified endpoint:', url.toString());

	const response = await fetch(url.toString());

	if (!response.ok) {
		if (response.status === 404) {
			throw error(404, 'City not found');
		}
		console.error('[CITY_PAGE] API error:', response.status, response.statusText);
		throw error(500, 'Failed to load city data');
	}

	const data = await response.json();
	const payloadData = data.data;

	if (Array.isArray(payloadData?.calendar?.data)) {
		const cityRefs = payloadData?._refs?.cities ?? {};
		const airportRefs = payloadData?._refs?.airports ?? {};
		const airlineRefs = payloadData?._refs?.airlines ?? {};

		payloadData.calendar.data = payloadData.calendar.data.map(
			(item: {
				origin?: string;
				destination?: string;
				airline?: string;
				originAirport?: string;
				destinationAirport?: string;
			}) => {
				const origin = item?.origin ?? '';
				const destination = item?.destination ?? '';
				const airline = item?.airline ?? '';
				const originAirport = item?.originAirport ?? '';
				const destinationAirport = item?.destinationAirport ?? '';

				return {
					...item,
					originName: origin ? cityRefs[origin] || origin : undefined,
					destinationName: destination ? cityRefs[destination] || destination : undefined,
					airlineName: airline ? airlineRefs[airline] || airline : undefined,
					originAirportName: originAirport
						? airportRefs[originAirport] || originAirport
						: undefined,
					destinationAirportName: destinationAirport
						? airportRefs[destinationAirport] || destinationAirport
						: undefined,
				};
			},
		);
	}

	if (Array.isArray(payloadData?.directFlightsToCity)) {
		const cityRefs = payloadData?._refs?.cities ?? {};

		payloadData.directFlightsToCity = payloadData.directFlightsToCity.map(
			(item: { iataCode?: string; cityName?: string; minPrice?: number }) => {
				const iataCode = item?.iataCode ?? '';
				const cityName = item?.cityName || cityRefs[iataCode] || iataCode;

				return {
					...item,
					cityName,
				};
			},
		);
	}

	if (Array.isArray(payloadData?.airports)) {
		const airportRefs = payloadData?._refs?.airports ?? {};

		payloadData.airports = payloadData.airports.map(
			(item: { iataCode?: string; name?: string; minPrice?: number | null }) => {
				const iataCode = item?.iataCode ?? '';
				const name = item?.name || airportRefs[iataCode] || iataCode;

				return {
					...item,
					name,
				};
			},
		);
	}

	if (Array.isArray(payloadData?.airlines)) {
		const airlineRefs = payloadData?._refs?.airlines ?? {};

		payloadData.airlines = payloadData.airlines.map(
			(item: { iataCode?: string; name?: string }) => {
				const iataCode = item?.iataCode || '';
				const name = item?.name || airlineRefs[iataCode] || iataCode;

				return {
					...item,
					iataCode,
					name,
				};
			},
		);
	}

	console.log('[CITY_PAGE] Data loaded successfully:', {
		city: payloadData?.pageData?.name,
		hasOrigin: payloadData?.userGeo?.success,
		factsCount: Object.keys(payloadData?.pageData?.statistics || {}).length,
		flightsClassified: payloadData?.flights ? Object.keys(payloadData.flights).length : 0,
		calendarDays: payloadData?.calendar?.length || 0
	});

	console.log('[CITY_PAGE] Unified API response structure:', payloadData);
	return payloadData;
};
