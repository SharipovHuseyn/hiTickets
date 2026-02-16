import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { findGlobal } from '$lib/server/cms/api';
import { getFlightNavigationData } from '$lib/server/cms/flights';
import type { CityPageResponse } from '$lib/server/cms/city-page-types';
import { lexicalBlockToHtml } from '$lib/utils/lexical-converter';
import type { LexicalBlock } from '$lib/utils/lexical-types';

const PAYLOAD_API_URL = process.env.PAYLOAD_API_URL || 'http://localhost:3000/api';

export const load: PageServerLoad = async ({ params, locals, fetch }) => {
	const { slug } = params;
	const userGeo = locals.userGeo?.iataCode || null;
	const locale = locals.userPrefs?.locale || 'ru';
	const currency = locals.userPrefs?.currency || 'RUB';
	const requestedLocale = locale === 'en' ? 'en' : 'ru';
	const requestedCurrency = currency || 'RUB';

	// Build URL with query params
	const url = new URL(`${PAYLOAD_API_URL}/v1/cities/${slug}/page`);
	if (userGeo) url.searchParams.set('origin', userGeo);
	url.searchParams.set('locale', requestedLocale);
	url.searchParams.set('currency', requestedCurrency);

	// console.log('[CITY_PAGE] Fetching from unified endpoint:', url.toString());

	const [response, siteGlobals, navigationResponse] = await Promise.all([
		fetch(url.toString()),
		findGlobal('site-globals', { locale: requestedLocale }).catch(() => null),
		getFlightNavigationData({
			origin: userGeo || undefined,
			currency: requestedCurrency,
			locale: requestedLocale,
			limit: 30,
		}).catch(() => ({ success: false as const, data: null })),
	]);

	if (!response.ok) {
		if (response.status === 404) {
			throw error(404, 'City not found');
		}
		console.error('[CITY_PAGE] API error:', response.status, response.statusText);
		throw error(500, 'Failed to load city data');
	}

	const endpointPayload = (await response.json()) as {
		success: boolean;
		data: CityPageResponse;
		error?: { message?: string; statusCode?: number };
	};

	if (!endpointPayload.success) {
		if (endpointPayload.error?.statusCode === 404) {
			throw error(404, endpointPayload.error?.message || 'City not found');
		}
		throw error(500, endpointPayload.error?.message || 'Failed to load city data');
	}

	const payloadData = endpointPayload.data;
	const descriptionHtml = await lexicalBlockToHtml(
		(payloadData?.pageData?.about?.description ?? null) as LexicalBlock | null,
	);
	const pageDataWithHtml = {
		...payloadData?.pageData,
		...(payloadData?.pageData?.about && {
			about: {
				...payloadData.pageData.about,
				descriptionHtml,
			},
		}),
	};

	console.log('[CITY_PAGE] Data loaded successfully:', {
		city: payloadData?.pageData?.name,
		hasOrigin: Boolean(locals.userGeo?.iataCode || payloadData?.meta?.origin),
		factsCount: Object.keys(payloadData?.pageData?.statistics || {}).length,
		flightsCount: payloadData?.flights?.length || 0,
		calendarDays: payloadData?.calendar?.data?.length || 0,
		cacheStatus: payloadData?.meta?.cacheStatus,
	});

	const flightNavigation = navigationResponse.success ? (navigationResponse.data ?? null) : null;

	return {
		slug,
		pageData: pageDataWithHtml,
		pageGlobalData: payloadData?.pageGlobalData,
		directFlightsToCity: payloadData?.directFlightsToCity || [],
		airports: payloadData?.airports || [],
		flights: payloadData?.flights || [],
		aggregatedFlightsByDayOfWeek: [],
		airlines: payloadData?.airlines || [],
		calendar: payloadData?.calendar || null,
		userGeo: {
			...locals.userGeo,
		},
		userPrefs: locals.userPrefs,
		meta: payloadData?.meta,
		flightNavigation,
		siteGlobals,
	};
};
