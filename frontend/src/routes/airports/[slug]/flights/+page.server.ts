import { getCityByIataCode } from '$lib/server/cms/city';
import { findGlobal } from '$lib/server/cms/api';
import type { PageServerLoad } from './$types';
import type { EnrichedFlightTicket } from '$lib/server/cms/flights-types';
import type { Airport } from '$lib/server/cms/payload-types';

interface AirportFacts {
	directionsFromAirport: number;
	airlinesToAirport: number;
	directFlightsFromAirport: number;
	directFlightsToAirport: number;
	citiesToAirport: number;
}

interface AirportPageEndpointData {
	airport: Airport | null;
	pageGlobalData: Record<string, unknown> | null;
	flights: {
		nearestDates: EnrichedFlightTicket[];
		cheapest: EnrichedFlightTicket[];
		direct: EnrichedFlightTicket[];
	};
	airlines: Array<{ iataCode: string; name: string | null; slug?: string | null }>;
	facts: AirportFacts;
	directFlightsFromAirport: EnrichedFlightTicket[];
	directFlightsToAirport: EnrichedFlightTicket[];
	userGeo?: {
		success?: boolean;
		origin?: string;
		message?: string;
	};
}

const PAYLOAD_API_URL = process.env.PAYLOAD_API_URL || 'http://localhost:3000/api';

// ============================================
// Loader: Airport Flights Page
// ============================================

export const load: PageServerLoad = async ({ params, locals, fetch }) => {
	const slug = params.slug;
	const locale = locals.userPrefs?.locale || 'ru';
	const currency = locals.userPrefs?.currency || 'RUB';
	const requestedLocale = locale === 'en' ? 'en' : 'ru';
	const requestedCurrency = currency || 'RUB';
	const userGeoIata = locals.userGeo?.iataCode || null;

	const endpointUrl = new URL(`${PAYLOAD_API_URL}/v1/airports/${slug}/page`);
	if (userGeoIata) endpointUrl.searchParams.set('origin', userGeoIata);
	endpointUrl.searchParams.set('locale', requestedLocale);
	endpointUrl.searchParams.set('currency', requestedCurrency);

	const [response, siteGlobals] = await Promise.all([
		fetch(endpointUrl.toString()),
		findGlobal('site-globals', { locale: requestedLocale }).catch(() => null)
	]);

	if (!response.ok) {
		return {
			slug,
			airport: null,
			flights: { nearestDates: [], cheapest: [], direct: [] },
			airlines: [],
			facts: {
				directionsFromAirport: 0,
				airlinesToAirport: 0,
				directFlightsFromAirport: 0,
				directFlightsToAirport: 0,
				citiesToAirport: 0
			},
			directFlightsFromAirport: [],
			directFlightsToAirport: [],
			userGeo: {
				success: false,
				message:
					response.status === 404
						? 'Аэропорт не найден'
						: 'Не удалось загрузить данные страницы аэропорта'
			},
			searchFormData: { from: null, to: null },
			siteGlobals,
			userPrefs: locals.userPrefs,
			pageData: null,
			meta: {
				locale: requestedLocale,
				currency: requestedCurrency,
				origin: userGeoIata,
				cacheStatus: 'static:n/a flights:n/a'
			}
		};
	}

	const endpointPayload = (await response.json()) as {
		success: boolean;
		meta?: {
			locale?: string;
			currency?: string;
			origin?: string | null;
			cacheStatus?: string;
		};
		data?: AirportPageEndpointData;
		error?: { message?: string; statusCode?: number };
	};

	if (!endpointPayload.success || !endpointPayload.data) {
		return {
			slug,
			airport: null,
			flights: { nearestDates: [], cheapest: [], direct: [] },
			airlines: [],
			facts: {
				directionsFromAirport: 0,
				airlinesToAirport: 0,
				directFlightsFromAirport: 0,
				directFlightsToAirport: 0,
				citiesToAirport: 0
			},
			directFlightsFromAirport: [],
			directFlightsToAirport: [],
			userGeo: {
				success: false,
				message: endpointPayload.error?.message || 'Не удалось загрузить данные страницы аэропорта'
			},
			searchFormData: { from: null, to: null },
			siteGlobals,
			userPrefs: locals.userPrefs,
			pageData: null,
			meta: endpointPayload.meta || {
				locale: requestedLocale,
				currency: requestedCurrency,
				origin: userGeoIata,
				cacheStatus: 'static:n/a flights:n/a'
			}
		};
	}

	const payloadData = endpointPayload.data;
	const airportData = payloadData.airport;
	const airportIata = airportData?.iataCode;

	// Получаем название города пользователя из CMS
	let fromCityName = locals.userGeo?.city || null;
	if (!fromCityName && userGeoIata) {
		const cityResponse = await getCityByIataCode(userGeoIata, requestedLocale);
		const fromCity = cityResponse?.docs?.[0];
		if (fromCity) {
			fromCityName = fromCity.name;
		}
	}

	// Формируем данные для SearchForm
	const searchFormData = {
		from: fromCityName && userGeoIata ? { name: fromCityName, iataCode: userGeoIata } : null,
		to: airportData?.name && airportIata ? { name: airportData.name, iataCode: airportIata } : null
	};

	console.log('[AIRPORT_FLIGHTS] Loaded data:', {
		airport: airportData?.name,
		iata: airportIata,
		userGeo: userGeoIata,
		flights: {
			nearestDates: payloadData.flights?.nearestDates?.length || 0,
			cheapest: payloadData.flights?.cheapest?.length || 0,
			direct: payloadData.flights?.direct?.length || 0
		},
		directFrom: payloadData.directFlightsFromAirport?.length || 0,
		directTo: payloadData.directFlightsToAirport?.length || 0,
		airlines: payloadData.airlines?.length || 0,
		facts: payloadData.facts,
		cacheStatus: endpointPayload.meta?.cacheStatus
	});

	const endpointUserGeo = payloadData.userGeo || { success: false, message: 'No origin provided' };
	const userGeo = endpointUserGeo.success
		? {
				success: true as const,
				origin: endpointUserGeo.origin || userGeoIata,
				iataCode: userGeoIata || endpointUserGeo.origin || null,
				city: locals.userGeo?.city || null,
				country: locals.userGeo?.country || null
			}
		: {
				success: false as const,
				message:
					endpointUserGeo.message || 'Не удалось определить ваше местоположение для сбора рейсов'
			};

	return {
		slug,
		airport: airportData,
		flights: payloadData.flights || { nearestDates: [], cheapest: [], direct: [] },
		airlines: payloadData.airlines || [],
		facts: payloadData.facts || {
			directionsFromAirport: 0,
			airlinesToAirport: 0,
			directFlightsFromAirport: 0,
			directFlightsToAirport: 0,
			citiesToAirport: 0
		},
		directFlightsFromAirport: payloadData.directFlightsFromAirport || [],
		directFlightsToAirport: payloadData.directFlightsToAirport || [],
		userGeo,
		pageData: payloadData.pageGlobalData,
		pageGlobalData: payloadData.pageGlobalData,
		searchFormData,
		siteGlobals,
		userPrefs: locals.userPrefs,
		meta: endpointPayload.meta || {
			locale: requestedLocale,
			currency: requestedCurrency,
			origin: userGeoIata,
			cacheStatus: 'static:n/a flights:n/a'
		}
	};
};
