import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import type { CountryPageResponse } from '$lib/server/cms/country-page-types';
import { lexicalBlockToHtml } from '$lib/utils/lexical-converter';
import type { LexicalBlock } from '$lib/utils/lexical-types';
import { aggregateFlightsByWeekdays } from '$lib/server/cms/aggregate-flights-by-weekdays';

const PAYLOAD_API_URL = process.env.PAYLOAD_API_URL || 'http://localhost:3000/api';

// ============================================
// Loader: Country Flights Page (Unified Endpoint)
// ============================================

export const load: PageServerLoad = async ({ params, locals, fetch }) => {
	const { slug } = params;
	const userGeo = locals.userGeo?.iataCode || null;
	const locale = locals.userPrefs?.locale || 'ru';
	const currency = locals.userPrefs?.currency || 'RUB';
	const requestedLocale = locale === 'en' ? 'en' : 'ru';
	const requestedCurrency = currency || 'RUB';

	// ============================================
	// 1. Fetch data from unified endpoint
	// ============================================

	const url = new URL(`${PAYLOAD_API_URL}/v1/countries/${slug}/page`);
	if (userGeo) url.searchParams.set('origin', userGeo);
	url.searchParams.set('locale', requestedLocale);
	url.searchParams.set('currency', requestedCurrency);

	console.log('[COUNTRY_FLIGHTS] Fetching from unified endpoint:', url.toString());

	const response = await fetch(url.toString());

	if (!response.ok) {
		if (response.status === 404) {
			throw error(404, `Страна "${slug}" не найдена`);
		}
		console.error('[COUNTRY_FLIGHTS] API error:', response.status, response.statusText);
		throw error(500, 'Failed to load country data');
	}

	const endpointPayload = (await response.json()) as {
		success: boolean;
		data: CountryPageResponse;
		error?: { message?: string; statusCode?: number };
	};

	if (!endpointPayload.success) {
		if (endpointPayload.error?.statusCode === 404) {
			throw error(404, endpointPayload.error?.message || `Страна "${slug}" не найдена`);
		}
		throw error(500, endpointPayload.error?.message || 'Failed to load country data');
	}

	const data = endpointPayload.data;

	console.log('[COUNTRY_FLIGHTS] Data loaded successfully:', {
		country: data.pageData?.name,
		hasOrigin: data.userGeo?.success,
		factsCount: Object.keys(data.pageData?.statistics || {}).length,
		flightsCount: data.flights?.length || 0,
		airlinesCount: data.airlines?.length || 0,
		directFlightsToCountryCount: data.directFlightsToCountry?.length || 0,
		airportsCount: data.airports?.length || 0,
		calendarDays: data.calendar?.data?.length || 0,
		cacheStatus: data.meta?.cacheStatus
	});

	// ============================================
	// 2. Convert Lexical description to HTML
	// ============================================

	const countryDescriptionHtml = await lexicalBlockToHtml(data?.pageData?.about?.description);
	const pageDataWithHtml = {
		...data.pageData,
		...(data.pageData.about && {
			about: {
				...data.pageData.about,
				descriptionHtml: countryDescriptionHtml,
			},
		})
	};
	const aggregatedFlightsByDayOfWeek = aggregateFlightsByWeekdays(data.flights || []);

	// ============================================
	// 4. Build search form data
	// ============================================

	const capital = data.pageData?.geography?.capital;
	const capitalIataCode =
		typeof capital === 'object' && capital !== null
			? capital.iataCode || ''
			: typeof capital === 'string'
				? capital
				: '';
	const capitalName = typeof capital === 'object' && capital !== null ? capital.name || '' : '';

	const searchFormData = userGeo
		? {
				from: {
					name: locals.userGeo?.city || userGeo,
					iataCode: userGeo
				},
				to: {
					name: capitalName,
					iataCode: capitalIataCode
				}
			}
		: null;

	// ============================================
	// 5. Return unified data structure
	// ============================================

	return {
		slug,
		// Core page data
		pageData: pageDataWithHtml,
		pageGlobalData: data.pageGlobalData,

		// Flights data
		flights: data.flights || [],
		aggregatedFlightsByDayOfWeek,
		airlines: data.airlines || [],
		directFlightsToCountry: data.directFlightsToCountry,
		airports: data.airports,

		// Calendar
		calendar: data.calendar || null,

		// User context
		userGeo: {
			...locals.userGeo,
			...data.userGeo
		},
		userPrefs: locals.userPrefs,
		searchFormData,

		// Meta
		meta: data.meta
	};
};
