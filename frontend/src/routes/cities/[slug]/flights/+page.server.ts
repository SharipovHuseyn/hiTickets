import { getCityBySlug, getAirportsByCity, getCityByIataCode } from '$lib/server/cms/city';
import { analyzeFlightData } from '$lib/server/cms/flight-analysis';
import { getFlightDirections, getCalendarPrices } from '$lib/server/cms/flights';
import { enrichWithCategories } from '$lib/api/calendar-transform';
import type { CalendarStats } from '$lib/types/tickets-calendar';
import cms from '$lib/server/cms/payload';
import type { PageServerLoad } from './$types';
import type { FlightSearchMode } from '$lib/types';
import { findGlobal } from '$lib/server/cms/api';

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
	// console.log('[FLIGHTS] Loaded city data:', cityData);
	// Получаем все аэропорты города
	const airportsResponse = await getAirportsByCity(cityData.iataCode);
	const cityAirports = airportsResponse?.docs || [];

	// Определяем режим фильтрации
	const mode = (url.searchParams.get('mode') as FlightSearchMode) || 'upcoming';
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

	// Дата вылета: следующий месяц для агрегации данных за период
	const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
	const nextMonth = new Date();
	nextMonth.setMonth(nextMonth.getMonth() + 1);
	const monthStr = nextMonth.toISOString().slice(0, 7); // "2026-03"

	// Базовые параметры для всех режимов
	// CMS endpoint логика:
	// - origin only → направления ИЗ города (sorting=route, unique=true)
	// - destination only → направления В город
	// - origin + destination → конкретный маршрут (sorting=price, unique=false)
	const hasUserGeo = Boolean(locals.userGeo.iataCode);
	const baseParams = {
		// Если есть геолокация пользователя — ищем рейсы ИЗ геолокации В город страницы
		// Иначе — популярные направления ИЗ города страницы
		origin: hasUserGeo ? locals.userGeo.iataCode : cityData.iataCode,
		destination: hasUserGeo ? cityData.iataCode : undefined,
		departDate: monthStr, // Месячный диапазон для лучшей агрегации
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

	console.log('[CITY_FLIGHTS] Request params:', {
		...requestParams,
		monthStr,
		mode,
		cityIata: cityData.iataCode
	});

	// Загружаем популярные направления из города
	let flights, directFlights;

	try {
		flights = await getFlightDirections(requestParams);
		console.log('[CITY_FLIGHTS] Flights loaded:', {
			success: flights.success,
			count: flights.success && flights.data ? flights.data.length : 0
		});
	} catch (error) {
		console.error('[CITY_FLIGHTS] Error loading flights:', error);
		flights = { success: false, error: { message: 'Не удалось загрузить рейсы' } };
	}

	// Загружаем прямые рейсы ИЗ города (независимо от режима)
	try {
		const directParams = {
			origin: cityData.iataCode,
			departDate: monthStr,
			direct: true,
			currency,
			locale: locale as 'ru' | 'en',
			limit: 30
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
		// Направления В город: только destination, без origin
			// При этом sorting='route' и unique=false для получения всех авиакомпаний
			const inboundFlights = await getFlightDirections({
				destination: cityData.iataCode, // только destination → направления В город
				departDate: monthStr, // Используем формат YYYY-MM для агрегации за месяц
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

	// ============================================
	// Загружаем данные календаря цен для SSR
	// ============================================

	let calendarResult = null;
	// Загружаем только если есть геолокация пользователя (origin) и город страницы (destination)
	if (locals.userGeo.iataCode && cityData.iataCode) {
		try {
			calendarResult = await getCalendarPrices({
				origin: locals.userGeo.iataCode,
				destination: cityData.iataCode,
				departure_at: monthStr,
				group_by: 'departure_at',
				currency,
				locale: locale as 'ru' | 'en'
			});
		
		} catch (error) {
			console.error('[FLIGHTS] Error loading calendar prices:', error);
		}
	}

	// ============================================
	// Загружаем глобальные данные CitiesFlightsPage
	// ============================================
	let citiesFlightsPageData = null;
	try {
		citiesFlightsPageData = await cms.findGlobal({
			slug: 'cities-flights-page',
			locale: locale as 'ru' | 'en'
		});
	} catch (error) {
		console.error('[CITY_FLIGHTS] Error loading global page data:', error);
	}

	// ============================================
	// Загружаем билеты из гео пользователя В этот город
	// ============================================
	let userToCityFlights = null;
	if (locals.userGeo.iataCode && cityData.iataCode) {
		try {
			const userToCityResult = await getFlightDirections({
				origin: locals.userGeo.iataCode,
				destination: cityData.iataCode,
				departDate: monthStr,
				direct: false,
				currency,
				locale: locale as 'ru' | 'en',
				limit: 30
			});

			if (userToCityResult.success && userToCityResult.data) {
				userToCityFlights = userToCityResult.data;
			}
		} catch (error) {
			console.error('[CITY_FLIGHTS] Error loading user→city flights:', error);
		}
	}

	// Загрузить данные страницы cities-flights-page
	let pageData = null;
	try {
		const validLocale = (locals.userPrefs?.locale || 'ru') as 'ru' | 'en';
		pageData = await findGlobal('cities-flights-page', {
			locale: validLocale
		});
	} catch (error) {
		console.error('[cities/[slug]/flights] Error loading page data:', error);
	}

	return {
		slug,
		city: cityData,
		cityAirports,
		flights,
		directFlights,
		cityInboundData,
		calendarPrices: calendarResult,
		citiesFlightsPageData,
		userToCityFlights,
		pageData,
		filters: { mode, limit },
		userGeo: locals.userGeo,
		userPrefs: locals.userPrefs,
		searchFormData
	};
};
