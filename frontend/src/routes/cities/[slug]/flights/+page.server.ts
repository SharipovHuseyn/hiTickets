import { getCityBySlug, getAirportsByCity, getCityByIataCode } from '$lib/server/cms/city';
import { analyzeFlightData } from '$lib/server/cms/flight-analysis';
import { getFlightDirections } from '$lib/server/cms/flights';
import type { PageServerLoad } from './$types';

// ============================================
// Загрузчик страницы
// ============================================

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
	console.log('[FLIGHTS] Loaded city data:', cityData);
	// Получаем все аэропорты города
	const airportsResponse = await getAirportsByCity(cityData.iataCode);
	const cityAirports = airportsResponse?.docs || [];

	// Определяем режим фильтрации
	const mode = url.searchParams.get('mode') || 'upcoming';
	const limit = parseInt(url.searchParams.get('limit') || '10');

	// Получаем геолокацию пользователя из locals (установлено в hooks)
	const { currency, locale } = locals.userPrefs;
	console.log('[FLIGHTS] User geolocation from locals:', locals.userGeo.iataCode);

	// Получаем название города пользователя из CMS, если не указано
	let fromCityName = locals.userGeo.city;
	if (!fromCityName && locals.userGeo.iataCode) {
		const cityResponse = await getCityByIataCode(locals.userGeo.iataCode);
		const fromCity = cityResponse?.docs?.[0];
		if (fromCity) {
			fromCityName = fromCity.name;
		}
	}

	// Формируем данные для SearchForm
	const searchFormData = {
		from:
			fromCityName && locals.userGeo.iataCode
				? { name: fromCityName, iataCode: locals.userGeo.iataCode }
				: null,
		to: { name: cityData.name, iataCode: cityData.iataCode }
	};

	// Дата вылета: сегодня + текущий месяц для поиска
	const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
	const currentMonth = new Date().toISOString().substring(0, 7); // YYYY-MM

	// Базовые параметры для всех режимов
	const baseParams = {
		origin: cityData.iataCode, // IATA код города (например, MOW)
		destination: locals.userGeo.iataCode || undefined,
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
			destination: locals.userGeo.iataCode || undefined,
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

	// ============================================
	// Получаем данные о направлениях В город
	// ============================================
	let cityInboundData = analyzeFlightData([]);

	try {
		const inboundFlights = await getFlightDirections({
			mode: 'to',
			destination: cityData.iataCode,
			departDate: currentMonth, // Используем формат YYYY-MM для поиска в текущем месяце
			direct: true,
			sorting: 'price',
			limit: 200,
			currency,
			locale: locale as 'ru' | 'en'
		});

		if (inboundFlights.success && inboundFlights.data) {
			console.log('[FLIGHTS] Inbound flights loaded:', inboundFlights.data.length);

			// Single-pass aggregation (5x faster than separate iterations)
			cityInboundData = analyzeFlightData(inboundFlights.data);

			console.log('[FLIGHTS] Processed inbound data:', {
				directRoutes: cityInboundData.directRoutes.length,
				airlines: cityInboundData.airlines.length,
				airportPrices: cityInboundData.airportPrices.length,
				topAirlines: cityInboundData.topAirlines.length,
				shortestRoute: cityInboundData.shortestRoute ? 'found' : 'not found'
			});
		}
	} catch (error) {
		console.error('[FLIGHTS] Error loading inbound flights:', error);
	}

	return {
		slug,
		city: cityData,
		cityAirports,
		flights,
		directFlights,
		cityInboundData,
		filters: { mode, limit },
		userGeo: locals.userGeo,
		userPrefs: locals.userPrefs,
		searchFormData
	};
};
