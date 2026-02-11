import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import type { CountryPageResponse } from '$lib/server/cms/country-page-types';
import { lexicalConverter } from 'lexical-html-converter';

const PAYLOAD_API_URL = process.env.PAYLOAD_API_URL || 'http://localhost:3000/api';

// ============================================
// Loader: Country Flights Page (Unified Endpoint)
// ============================================

export const load: PageServerLoad = async ({ params, locals, fetch }) => {
	const { slug } = params;
	const userGeo = locals.userGeo?.iataCode || null;
	const locale = locals.userPrefs?.locale || 'ru';
	const currency = locals.userPrefs?.currency || 'RUB';

	// ============================================
	// 1. Fetch data from unified endpoint
	// ============================================

	const url = new URL(`${PAYLOAD_API_URL}/v1/countries/${slug}/page`);
	if (userGeo) url.searchParams.set('origin', userGeo);
	url.searchParams.set('locale', locale);
	url.searchParams.set('currency', currency);

	console.log('[COUNTRY_FLIGHTS] Fetching from unified endpoint:', url.toString());

	const response = await fetch(url.toString());

	if (!response.ok) {
		if (response.status === 404) {
			throw error(404, `Страна "${slug}" не найдена`);
		}
		console.error('[COUNTRY_FLIGHTS] API error:', response.status, response.statusText);
		throw error(500, 'Failed to load country data');
	}

	const apiResponse = await response.json();
	const data = apiResponse.data as CountryPageResponse;

	console.log('[COUNTRY_FLIGHTS] Data loaded successfully:', {
		country: data.pageData?.name,
		hasOrigin: data.userGeo?.success,
		factsCount: Object.keys(data.facts || {}).length,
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

	let countryDescriptionHtml = '';
	if (data.pageData?.about?.description) {
		const result = lexicalConverter.convert({ editorState: data.pageData.about.description });
		countryDescriptionHtml = result.html;
	}

	// ============================================
	// 3. Build search form data
	// ============================================

	const searchFormData = userGeo && data._refs?.airports?.[userGeo]
		? {
				from: { name: data._refs.airports[userGeo], iataCode: userGeo },
				to: { name: data.pageData?.capital?.name || '', iataCode: data.pageData?.capital }
			}
		: null;

	// ============================================
	// 4. Return unified data structure
	// ============================================

	return {
		slug,
		// Core page data
		pageData: data.pageGlobalData,
		
		// Country info
		country: data.pageData,
		countryDescriptionHtml,
		
		// Facts
		facts: data.facts,
		
		// Flights data (personalized from user geo)
		flights: data.flights,
		airlines: data.airlines,
		directFlightsToCountry: data.directFlightsToCountry,
		airports: data.airports,
		
		// Calendar
		calendar: data.calendar || null,
		
		// Referenced data for client-side enrichment
		_refs: data._refs,
		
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