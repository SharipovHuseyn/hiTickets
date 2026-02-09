import { getAirportBySlug } from '$lib/server/cms/airport';
import { getCityByIataCode } from '$lib/server/cms/city';
import { getFlightDirections, getCalendarPrices } from '$lib/server/cms/flights';
import { analyzeFlightData } from '$lib/server/cms/flight-analysis';
import { enrichWithCategories } from '$lib/api/calendar-transform';
import { findGlobal } from '$lib/server/cms/api';
import type { PageServerLoad } from './$types';
import type { NormalizedDirection } from '$lib/server/cms/flights-types';

// ============================================
// Loader: Airport Flights Page
// ============================================

export const load: PageServerLoad = async ({ params, locals }) => {
	const slug = params.slug;
	const airport = await getAirportBySlug(slug);

	if (!airport?.docs?.[0]) {
		return {
			slug,
			airport: null,
			popularFlights: { success: false, data: [] },
			searchFormData: { from: null, to: null }
		};
	}

	const airportData = airport.docs[0];
	const airportIata = airportData.iataCode;

	// ============================================
	// 1. Подготовить параметры запроса
	// ============================================

	const { currency, locale } = locals.userPrefs;
	const validLocale = locale === 'ru' || locale === 'en' ? locale : 'ru';
	const today = new Date().toISOString().split('T')[0];

	// Следующий месяц для агрегации данных за период
	const nextMonth = new Date();
	nextMonth.setMonth(nextMonth.getMonth() + 1);
	const monthStr = nextMonth.toISOString().slice(0, 7); // "2026-03"

	// Получаем название города пользователя из CMS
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
		to: { name: airportData.name, iataCode: airportIata }
	};

	// ============================================
	// 2. Параллельная загрузка всех данных
	// ============================================

	const [
		popularFlightsResult,
		directFlightsFromResult,
		directFlightsToResult,
		calendarResult,
		userToAirportResult,
		pageData
	] = await Promise.all([
		// Popular flights FROM airport (200, non-direct)
		getFlightDirections({
			origin: airportIata,
			limit: 200,
			direct: false,
			currency,
			locale: validLocale,
			departDate: monthStr
		}).catch(() => ({ success: false as const, data: undefined })),

		// Direct flights FROM airport (200, unique destinations)
		getFlightDirections({
			origin: airportIata,
			limit: 200,
			direct: true,
			currency,
			locale: validLocale,
			departDate: monthStr
		}).catch(() => ({ success: false as const, data: undefined })),

		// Direct flights TO airport (200 for full analysis, multiple airlines per route)
		getFlightDirections({
			destination: airportIata,
			limit: 200,
			direct: true,
			currency,
			locale: validLocale,
			departDate: monthStr
		}).catch(() => ({ success: false as const, data: undefined })),

		// Calendar prices: userGeo → airport
		locals.userGeo.iataCode
			? getCalendarPrices({
					origin: locals.userGeo.iataCode,
					destination: airportIata,
					currency,
					locale: validLocale
				}).catch(() => ({ success: false as const, data: undefined }))
			: Promise.resolve({ success: false as const, data: undefined }),

		// User to airport flights (next month for better coverage)
		locals.userGeo.iataCode
			? getFlightDirections({
					origin: locals.userGeo.iataCode,
					destination: airportIata,
					departDate: monthStr,
					currency,
					locale: validLocale,
					limit: 30
				}).catch(() => ({ success: false as const, data: undefined }))
			: Promise.resolve({ success: false as const, data: undefined }),

		// Page global data
		findGlobal('airports-flights-page', {
			locale: validLocale
		}).catch(() => null)
	]);

	// ============================================
	// 3. Анализ данных рейсов
	// ============================================

	const popularFlights = popularFlightsResult.success ? popularFlightsResult.data || [] : [];
	const directFlightsFrom = directFlightsFromResult.success
		? directFlightsFromResult.data || []
		: [];
	const directFlightsTo = directFlightsToResult.success ? directFlightsToResult.data || [] : [];

	// Анализируем популярные рейсы ИЗ аэропорта для статистики
	const outboundAnalysis = analyzeFlightData(popularFlights as NormalizedDirection[], 5);

	// Анализируем входящие рейсы В аэропорт для списка авиакомпаний и городов
	const inboundAnalysis = analyzeFlightData(directFlightsTo as NormalizedDirection[], 5);

	// ============================================
	// 4. Построить факты об аэропорте
	// ============================================

	// Уникальные страны назначения из популярных рейсов
	const uniqueCountries = new Set<string>();
	popularFlights.forEach((flight: NormalizedDirection) => {
		if (flight.destination?.code) {
			uniqueCountries.add(flight.destination.code);
		}
	});

	// Уникальные города из входящих рейсов
	const inboundCities = new Set<string>();
	directFlightsTo.forEach((flight: NormalizedDirection) => {
		if (flight.origin?.code) {
			inboundCities.add(flight.origin.code);
		}
	});

	const airportFlightFacts = {
		uniqueDestinationsCount: uniqueCountries.size,
		airlinesCount: inboundAnalysis.airlines.length,
		directFlightsFromCount: directFlightsFrom.length,
		directFlightsToCount: directFlightsTo.length,
		inboundCitiesCount: inboundCities.size
	};

	// ============================================
	// 5. Трансформировать календарь цен
	// ============================================

	let calendar = null;
	if (calendarResult.success && calendarResult.data && Array.isArray(calendarResult.data) && calendarResult.data.length > 0) {
		const stats = {
			minPrice: 'stats' in calendarResult && calendarResult.stats?.minPrice ? calendarResult.stats.minPrice : null,
			maxPrice: 'stats' in calendarResult && calendarResult.stats?.maxPrice ? calendarResult.stats.maxPrice : null,
			avgPrice: 'stats' in calendarResult && calendarResult.stats?.avgPrice ? calendarResult.stats.avgPrice : null,
			daysWithPrices: calendarResult.data.length,
			groupBy: 'departure_at' as const
		};
		calendar = enrichWithCategories(calendarResult.data, stats);
	}

	// ============================================
	// 6. Вернуть все данные
	// ============================================

	console.log('[AIRPORT_FLIGHTS] Loaded data:', {
		airport: airportData.name,
		iata: airportIata,
		monthStr,
		popularFlights: popularFlights.length,
		directFrom: directFlightsFrom.length,
		directTo: directFlightsTo.length,
		facts: airportFlightFacts,
		apiResults: {
			popularFlightsSuccess: popularFlightsResult.success,
			directFromSuccess: directFlightsFromResult.success,
			directToSuccess: directFlightsToResult.success
		}
	});

	return {
		slug,
		airport: airportData,
		popularFlights: popularFlightsResult,
		directFlightsFrom: directFlightsFromResult,
		directFlightsTo: directFlightsToResult,
		outboundAnalysis,
		inboundAnalysis,
		airportFlightFacts,
		calendar,
		userToAirportFlights: userToAirportResult.success && userToAirportResult.data ? userToAirportResult.data : null,
		pageData,
		userGeo: locals.userGeo,
		userPrefs: locals.userPrefs,
		searchFormData
	};
};
