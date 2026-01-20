import { getCityBySlug, getAirportsByCity, getCityByIataCode } from '$lib/server/cms/city';
import { getFlightDirections } from '$lib/server/cms/flights';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url, locals }) => {
	const slug = params.slug;
	const city = await getCityBySlug(slug);

	if (!city?.docs?.[0]) {
		return {
			slug,
			city: null,
			cityAirports: [],
			flights: { success: false, data: [] },
			searchFormData: { from: null, to: null }
		};
	}

	const cityData = city.docs[0];

	// Получаем все аэропорты города
	const airportsResponse = await getAirportsByCity(cityData.iataCode);
	const cityAirports = airportsResponse?.docs || [];

	// Определяем режим фильтрации
	const mode = url.searchParams.get('mode') || 'upcoming';
	const limit = parseInt(url.searchParams.get('limit') || '10');

	// Получаем геолокацию пользователя из locals (установлено в hooks)
	const userGeo = locals.userGeo.iataCode;
	const userGeoCity = locals.userGeo.city;
	const { currency, locale } = locals.userPrefs;
	console.log('[FLIGHTS] User geolocation from locals:', userGeo);

	// Получаем название города пользователя из CMS, если не указано
	let fromCityName = userGeoCity;
	if (!fromCityName && userGeo) {
		const cityResponse = await getCityByIataCode(userGeo);
		const fromCity = cityResponse?.docs?.[0];
		if (fromCity) {
			fromCityName = fromCity.name;
		}
	}

	// Формируем данные для SearchForm
	const searchFormData = {
		from: fromCityName && userGeo ? { name: fromCityName, iataCode: userGeo } : null,
		to: { name: cityData.name, iataCode: cityData.iataCode }
	};

	// Дата вылета: сегодня
	const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

	// Базовые параметры для всех режимов
	const baseParams = {
		origin: cityData.iataCode, // IATA код города (например, MOW)
		destination: userGeo || undefined,
		departDate: today,
		mode: 'from' as const,
		currency,
		locale,
		limit
	};

	// Параметры в зависимости от режима
	const requestParams: Record<string, unknown> = { ...baseParams };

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

	// Загружаем популярные направления из города
	let flights, directFlights;
	
	try {
		flights = await getFlightDirections(requestParams);
	} catch (error) {
		console.error('[FLIGHTS] Error loading flights:', error);
		flights = { success: false, error: { message: 'Не удалось загрузить рейсы' } };
	}

	// Загружаем прямые рейсы (независимо от режима)
	try {
		const directParams: Record<string, unknown> = {
			origin: cityData.iataCode,
			destination: userGeo || undefined,
			departDate: today,
			mode: 'from' as const,
			direct: true,
			currency,
			locale,
			limit: 10
		};
		directFlights = await getFlightDirections(directParams);
	} catch (error) {
		console.error('[FLIGHTS] Error loading direct flights:', error);
		directFlights = { success: false, error: { message: 'Не удалось загрузить прямые рейсы' } };
	}

	return {
		slug,
		city: cityData,
		cityAirports,
		flights,
		directFlights,
		filters: { mode, limit },
		userGeo,
		userPrefs: locals.userPrefs,
		searchFormData
	};
};
