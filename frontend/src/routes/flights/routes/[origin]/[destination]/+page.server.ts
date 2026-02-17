import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { findGlobal } from '$lib/server/cms/api';
import type { LocaleOption } from '$lib/server/cms/api';
import { getFlightNavigationData } from '$lib/server/cms/flights';
import type { NavigationParams } from '$lib/server/cms/flights-types';
import type { RoutePageData, RoutePageMeta } from '$lib/server/cms/route-page-types';

const PAYLOAD_API_URL = process.env.PAYLOAD_API_URL || 'http://localhost:3000/api';

export const load: PageServerLoad = async ({ params, locals, fetch }) => {
	const { origin, destination } = params;
	const locale = locals.userPrefs?.locale ?? 'ru';
	const currency = locals.userPrefs?.currency ?? 'RUB';
	const localeForGlobal = locale as LocaleOption;
	const localeForNavigation = locale as NavigationParams['locale'];

	const endpointUrl = new URL(`${PAYLOAD_API_URL}/v1/routes/flights/page`);
	endpointUrl.searchParams.set('origin', origin.toUpperCase());
	endpointUrl.searchParams.set('destination', destination.toUpperCase());
	endpointUrl.searchParams.set('locale', locale);
	endpointUrl.searchParams.set('currency', currency);

	const [response, siteGlobals, navigationResponse] = await Promise.all([
		fetch(endpointUrl.toString()),
		findGlobal('site-globals', { locale: localeForGlobal }).catch(() => null),
		getFlightNavigationData({
			origin: origin.toUpperCase(),
			currency,
			locale: localeForNavigation,
			limit: 30
		}).catch(() => ({ success: false as const, data: null }))
	]);

	if (!response.ok) {
		if (response.status === 404) {
			throw error(404, 'Route page not found');
		}
		if (response.status === 400) {
			throw error(400, 'Invalid route parameters');
		}
		throw error(500, 'Failed to load route page data');
	}

	const endpointPayload = (await response.json()) as {
		success: boolean;
		meta?: RoutePageMeta;
		data?: RoutePageData;
		error?: { message?: string; statusCode?: number };
	};

	if (!endpointPayload.success || !endpointPayload.data || !endpointPayload.meta) {
		if (endpointPayload.error?.statusCode === 404) {
			throw error(404, endpointPayload.error?.message || 'Route page not found');
		}
		if (endpointPayload.error?.statusCode === 400) {
			throw error(400, endpointPayload.error?.message || 'Invalid route parameters');
		}
		throw error(500, endpointPayload.error?.message || 'Failed to load route page data');
	}

	const flightNavigation = navigationResponse.success ? (navigationResponse.data ?? null) : null;

	return {
		origin: origin.toUpperCase(),
		destination: destination.toUpperCase(),
		pageData: endpointPayload.data.pageData,
		pageGlobalData: endpointPayload.data.pageGlobalData,
		calendar: endpointPayload.data.calendar,
		flights: endpointPayload.data.flights,
		facts: endpointPayload.data.facts,
		airlines: endpointPayload.data.airlines,
		airports: endpointPayload.data.airports,
		popularRoutes: endpointPayload.data.popularRoutes,
		meta: endpointPayload.meta,
		siteGlobals,
		flightNavigation,
		userGeo: locals.userGeo,
		userPrefs: locals.userPrefs
	};
};
