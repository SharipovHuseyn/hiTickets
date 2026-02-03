import type { PageServerLoad } from './$types';
import { getCountryBySlug } from '$lib/server/cms/countries';
import { getCitiesByCountry, getCityByIataCode } from '$lib/server/cms/city';
import { getAirportsByCountry } from '$lib/server/cms/airport';
import { analyzeFlightData } from '$lib/server/cms/flight-analysis';
import { getFlightDirections, getCalendarPrices } from '$lib/server/cms/flights';
import { transformCalendarPrices } from '$lib/api/calendar-transform';
import { error } from '@sveltejs/kit';
import { findGlobal } from '$lib/server/cms/api';
import type { NormalizedDirection } from '$lib/server/cms/flights-types';
import { lexicalConverter } from 'lexical-html-converter';

// ============================================
// Loader: Country Flights Page
// ============================================

export const load: PageServerLoad = async ({ params, locals }) => {
	const { slug } = params;

	// ============================================
	// 1. Загрузить страну и определить столицу
	// ============================================

	const countryResponse = await getCountryBySlug(slug);
	const country = countryResponse?.docs?.[0];

	if (!country) {
		throw error(404, `Страна "${slug}" не найдена`);
	}

	if (!country.isoCode) {
		throw error(500, 'ISO код страны отсутствует');
	}

	// Конвертируем Lexical description в HTML
	let countryDescriptionHtml = '';
	if (country.about?.description) {
		const result = lexicalConverter.convert({ editorState: country.about.description });
		countryDescriptionHtml = result.html;
	}

	// Получаем города страны
	const citiesResponse = await getCitiesByCountry(country.isoCode);
	const countryCities = citiesResponse?.docs || [];

	// Получаем столицу из relationship или первый город
	let capitalCity = null;
	if (typeof country.geography?.capital === 'object' && country.geography.capital !== null) {
		capitalCity = country.geography.capital;
	}
	if (!capitalCity && countryCities.length > 0) {
		capitalCity = countryCities[0];
	}

	if (!capitalCity?.iataCode) {
		throw error(500, 'Не удалось определить столицу страны с IATA кодом');
	}

	const capitalIata = capitalCity.iataCode;

	// ============================================
	// 2. Подготовить параметры запроса
	// ============================================

	const { currency, locale } = locals.userPrefs;
	const validLocale = locale === 'ru' || locale === 'en' ? locale : 'ru';
	const today = new Date().toISOString().split('T')[0];
	const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM

	// Получаем название города пользователя
	let fromCityName = locals.userGeo.city;
	if (!fromCityName && locals.userGeo.iataCode) {
		const cityResponse = await getCityByIataCode(locals.userGeo.iataCode);
		if (cityResponse?.docs?.[0]) {
			fromCityName = cityResponse.docs[0].name;
		}
	}

	const searchFormData = {
		from: fromCityName && locals.userGeo.iataCode
			? { name: fromCityName, iataCode: locals.userGeo.iataCode }
			: null,
		to: { name: capitalCity.name, iataCode: capitalIata }
	};

	// ============================================
	// 3. Параллельная загрузка рейсов и данных
	// ============================================

	const [
		directFlightsFromResult,
		directFlightsToResult,
		calendarResult,
		airportsResult,
		pageData
	] = await Promise.all([
		// Прямые рейсы ИЗ столицы (200)
		getFlightDirections({
			origin: capitalIata,
			limit: 200,
			direct: true,
			currency,
			locale: validLocale,
			departDate: today
		}).catch(() => ({ success: false as const, data: undefined })),

		// Прямые рейсы В столицу (200)
		getFlightDirections({
			destination: capitalIata,
			limit: 200,
			direct: true,
			currency,
			locale: validLocale,
			departDate: today
		}).catch(() => ({ success: false as const, data: undefined })),

		// Календарь цен: userGeo → столица
		locals.userGeo.iataCode
			? getCalendarPrices({
					origin: locals.userGeo.iataCode,
					destination: capitalIata,
					departure_at: currentMonth,
					group_by: 'departure_at',
					currency,
					locale: validLocale
				}).catch(() => ({ success: false as const, data: undefined }))
			: Promise.resolve({ success: false as const, data: undefined }),

		// Аэропорты страны
		getAirportsByCountry(country.isoCode).catch(() => ({ docs: [] })),

		// Глобальные данные страницы
		findGlobal('countries-flights-page', { locale: validLocale }).catch(() => null)
	]);


	// ============================================
	// 4. Извлечь данные из результатов
	// ============================================

	const directFlightsFrom = directFlightsFromResult.success
		? (directFlightsFromResult.data as NormalizedDirection[]) || []
		: [];

	const directFlightsTo = directFlightsToResult.success
		? (directFlightsToResult.data as NormalizedDirection[]) || []
		: [];

	const countryAirports = airportsResult?.docs || [];

	console.log('[COUNTRY_FLIGHTS] Data loaded:', {
		country: country.name,
		capital: capitalCity.name,
		directFlightsFrom: directFlightsFrom.length,
		directFlightsTo: directFlightsTo.length,
		totalFlights: directFlightsFrom.length + directFlightsTo.length,
		airports: countryAirports.length,
		cities: countryCities.length,
		calendarDays: calendarResult.success && Array.isArray(calendarResult.data) 
			? calendarResult.data.length 
			: 0
	});

	// ============================================
	// 5. Общий анализ всех рейсов
	// ============================================

	// Объединяем все рейсы для общей статистики
	const allFlights = [...directFlightsFrom, ...directFlightsTo];
	const flightAnalysis = analyzeFlightData(allFlights, 10);

	// ============================================
	// 6. Построить факты о стране
	// ============================================

	// Уникальные направления ИЗ столицы
	const uniqueDestinations = new Set<string>();
	directFlightsFrom.forEach((flight) => {
		if (flight.destination?.code) {
			uniqueDestinations.add(flight.destination.code);
		}
	});

	// Уникальные города летающие В столицу
	const inboundCities = new Set<string>();
	directFlightsTo.forEach((flight) => {
		if (flight.origin?.code) {
			inboundCities.add(flight.origin.code);
		}
	});

	const countryFlightFacts = {
		destinationsCount: uniqueDestinations.size,
		airlinesCount: flightAnalysis.airlines.length,
		directFlightsFromCount: directFlightsFrom.length,
		directFlightsToCount: directFlightsTo.length,
		inboundCitiesCount: inboundCities.size,
		totalDirectFlights: directFlightsFrom.length + directFlightsTo.length,
		airportsCount: countryAirports.length
	};

	// ============================================
	// 7. Трансформировать календарь
	// ============================================

	let calendar = null;
	if (calendarResult.success && calendarResult.data) {
		// Извлекаем вложенное поле data.data (API возвращает { success, data, meta, stats })
		const apiResponse = calendarResult.data as any;
		const calendarData = apiResponse.data;

		if (Array.isArray(calendarData) && calendarData.length > 0) {
			// Используем stats из API response
			const apiStats = apiResponse.stats || {};
			const stats = {
				minPrice: apiStats.minPrice ?? null,
				maxPrice: apiStats.maxPrice ?? null,
				avgPrice: apiStats.avgPrice ?? null,
				daysWithPrices: calendarData.length,
				groupBy: 'departure_at' as const
			};
			const prices = transformCalendarPrices(calendarData, stats);
			
			console.log('[COUNTRY_FLIGHTS] Calendar transform result:', {
				pricesType: typeof prices,
				isArray: Array.isArray(prices),
				length: Array.isArray(prices) ? prices.length : 'N/A',
				sample: Array.isArray(prices) ? prices[0] : prices
			});
			
			calendar = {
				prices,
				stats,
				month: currentMonth
			};
		}
	}

	// ============================================
	// 8. Вернуть данные
	// ============================================

	return {
		slug,
		country,
		countryDescriptionHtml,
		countryCities,
		capitalCity,
		countryAirports,
		calendarResult,
		// Рейсы как Result для совместимости с компонентами
		directFlightsFrom: directFlightsFromResult,
		directFlightsTo: directFlightsToResult,
		// Общий анализ всех рейсов
		flightAnalysis,
		countryFlightFacts,
		calendar,
		pageData,
		userGeo: locals.userGeo,
		userPrefs: locals.userPrefs,
		searchFormData
	};
};