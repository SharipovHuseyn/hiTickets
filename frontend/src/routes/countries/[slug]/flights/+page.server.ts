import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import type { CountryPageResponse } from '$lib/server/cms/country-page-types';
import { lexicalConverter } from 'lexical-html-converter';
import { 
	adaptFlightsToDirections, 
	extractAirlines 
} from '$lib/adapters/country-page-adapters';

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

	const data = await response.json() as CountryPageResponse;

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
	// 3. Enrich RAW data via _refs (Hybrid Enrichment)
	// ============================================

	// Backend returns RAW flights (IATA codes as strings)
	// Frontend needs enriched objects for UI components
	const enrichedFlights = data.flights?.length 
		? adaptFlightsToDirections(data.flights, data._refs)
		: [];
	
	// Extract and enrich airlines from flights (backend returns empty array)
	const enrichedAirlines = data.flights?.length 
		? extractAirlines(data.flights, data._refs)
		: [];

	console.log('[COUNTRY_FLIGHTS] Enrichment applied:', {
		rawFlightsCount: data.flights?.length || 0,
		enrichedFlightsCount: enrichedFlights.length,
		enrichedAirlinesCount: enrichedAirlines.length
	});

	// ============================================
	// 4. Build search form data
	// ============================================

	const searchFormData = userGeo && data._refs?.cities?.[userGeo]
		? {
				from: { name: data._refs.cities[userGeo], iataCode: userGeo },
				to: { name: data.pageData?.capital?.name || '', iataCode: data.pageData?.capital }
			}
		: null;

	// ============================================
	// 5. Return unified data structure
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
		
		// Flights data (enriched via _refs for UI components)
		flights: enrichedFlights,
		airlines: enrichedAirlines,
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