import { getAirportBySlug } from '$lib/server/cms/airport';
import { getCityByIataCode } from '$lib/server/cms/city';
import { getFlightDirections } from '$lib/server/cms/flights';
import { findGlobal } from '$lib/server/cms/api';
import type { FlightSearchMode } from '$lib/types';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url, locals }) => {
	const slug = params.slug;
	const airport = await getAirportBySlug(slug);

	if (!airport?.docs?.[0]) {
		return {
			slug,
			airport: null,
			flights: { success: false, data: [] },
			searchFormData: { from: null, to: null }
		};
	}

	const airportData = airport.docs[0];

	// Определяем режим фильтрации
	const mode = (url.searchParams.get('mode') as FlightSearchMode) || 'upcoming';
	const limit = parseInt(url.searchParams.get('limit') || '10');

	// Получаем геолокацию пользователя из locals (установлено в hooks)
	const { currency, locale } = locals.userPrefs;
	console.log('[FLIGHTS] User geolocation from locals:', locals.userGeo);

	// Получаем название города пользователя из CMS, если не указано
	let fromCityName = locals.userGeo.city;
	if (!fromCityName && locals.userGeo) {
		const cityResponse = await getCityByIataCode(locals.userGeo.iataCode);
		const fromCity = cityResponse?.docs?.[0];
		if (fromCity) {
			fromCityName = fromCity.name;
		}
	}

	// Формируем данные для SearchForm
	const searchFormData = {
		from:
			fromCityName && locals.userGeo
				? { name: fromCityName, iataCode: locals.userGeo.iataCode }
				: null,
		to: { name: airportData.name, iataCode: airportData.iataCode }
	};

	// Дата вылета: сегодня
	const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

	// Базовые параметры для всех режимов
	const baseParams = {
		origin: airportData.iataCode,
		destination: locals.userGeo ? locals.userGeo.iataCode : undefined,
		departDate: today,
		mode: 'from' as const,
		currency,
		locale,
		limit
	};

	// Параметры в зависимости от режима
	let requestParams = { ...baseParams };

	switch (mode) {
		case 'upcoming':
			// Ближайшие даты: без дополнительных параметров
			break;

		case 'cheapest':
			// Самые дешевые: сортировка по цене
			requestParams.sorting = 'price';
			break;

		case 'direct':
			// Прямые рейсы: фильтр direct=true
			requestParams.direct = true;
			break;
	}

	console.log('[FLIGHTS] Request params:', requestParams);

	// Загружаем популярные направления из аэропорта
	try {
		const flights = await getFlightDirections(requestParams);

		// Параллельно загружаем прямые рейсы для отдельного раздела
		const directFlightsParams = {
			origin: airportData.iataCode,
			mode: 'from' as const,
			departDate: today,
			direct: true,
			currency,
			locale,
			limit: 30 // Больше лимит для раздела "Прямые рейсы"
		};

		console.log('[FLIGHTS] Direct flights params:', directFlightsParams);
		const directFlightsFrom = await getFlightDirections(directFlightsParams);
		console.log('[FLIGHTS] Loaded direct flights FROM airport:', directFlightsFrom.data[0]);

		// Загружаем рейсы "в аэропорт" на ближайшие даты
		// НЕ передаём origin — чтобы получить рейсы из ЛЮБОГО города в указанный аэропорт
		const incomingDirectFlightsParams = {
			destination: airportData.iataCode,
			mode: 'to' as const,
			departDate: today,
			direct: true,
			currency,
			locale,
			limit: 30 // Больше лимит для раздела "Прямые рейсы"
		};

		console.log('[FLIGHTS] Incoming direct flights params:', incomingDirectFlightsParams);
		const directFlightsTo = await getFlightDirections(incomingDirectFlightsParams);
		console.log('[FLIGHTS] Loaded direct flights TO airport:', directFlightsTo.data?.[0]);
		return {
			slug,
			airport: airportData,
			flights,
			directFlightsFrom,
			directFlightsTo,
			filters: { mode, limit },
			userGeo: locals.userGeo,
			userPrefs: locals.userPrefs,
			searchFormData
		};
	} catch (error) {
		console.error('[FLIGHTS] Error loading flights:', error);
		return {
			slug,
			airport: airportData,
			flights: { success: false, error: { message: 'Не удалось загрузить рейсы' } },
			directFlightsFrom: {
				success: false,
				error: { message: 'Не удалось загрузить прямые рейсы' }
			},
			directFlightsTo: {
				success: false,
				error: { message: 'Не удалось загрузить входящие рейсы' }
			},
			filters: { mode, limit },
			userGeo: locals.userGeo,
			userPrefs: locals.userPrefs,
			searchFormData: {
				from: null,
				to: { name: airportData.name, iataCode: airportData.iataCode }
			},
			pageData: null,
			airlines: undefined
		};
	}

	// Загрузить данные страницы airports-flights-page
	let pageData = null;
	try {
		const validLocale = (locals.userPrefs?.locale || 'ru') as 'ru' | 'en';
		pageData = await findGlobal('airports-flights-page', {
			locale: validLocale
		});
		console.log('[airports/[slug]/flights] Airports flights page data loaded');
	} catch (error) {
		console.error('[airports/[slug]/flights] Error loading page data:', error);
	}

	return {
		slug,
		airport: airportData,
		flights,
		directFlightsFrom,
		directFlightsTo,
		filters: { mode, limit },
		userGeo: locals.userGeo,
		userPrefs: locals.userPrefs,
		searchFormData,
		pageData,
		airlines: undefined
	};
};
