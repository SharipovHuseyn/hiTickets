import { getAirportBySlug } from '$lib/server/cms/airport';
import { getCityByIataCode } from '$lib/server/cms/city';
import { getFlightDirections } from '$lib/server/cms/flights';
import { getOrComputeFacts } from '$lib/server/cms/airport-facts';
import { findGlobal } from '$lib/server/cms/api';
import type { PageServerLoad } from './$types';
import type { NormalizedDirection } from '$lib/server/cms/flights-types';
import type { AirlineInfo } from '$lib/types';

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
			userGeo: { success: false, message: 'Аэропорт не найден' },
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
	
	// Текущий месяц для запроса всех авиакомпаний
	const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM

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

	// UserGeo для возврата в случае отсутствия геолокации
	const userGeo = locals.userGeo.iataCode
		? { success: true as const, ...locals.userGeo }
		: { success: false as const, message: 'Не удалось определить ваше местоположение для сбора рейсов' };

	// ============================================
	// 2. Параллельная загрузка всех данных
	// ============================================

	const [
		userToAirportFlightsResult,
		directFlightsFromResult,
		directFlightsToResult,
		monthlyFlightsResult,
		pageData
	] = await Promise.all([
		// 1. Flights FROM user TO airport (45 для классификации на 3 категории по 15)
		locals.userGeo.iataCode
			? getFlightDirections({
					origin: locals.userGeo.iataCode,
					destination: airportIata,
					limit: 45,
					currency,
					locale: validLocale,
					departDate: today
				}).catch(() => ({ success: false as const, data: undefined }))
			: Promise.resolve({
					success: false as const,
					data: undefined,
					error: { code: 'NO_GEO', message: 'Геолокация пользователя недоступна' }
				}),

		// 2. Direct flights FROM airport (200, unique destinations, for facts + display)
		getFlightDirections({
			origin: airportIata,
			limit: 200,
			direct: true,
			unique: true,
			currency,
			locale: validLocale,
			departDate: today
		}).catch(() => ({ success: false as const, data: undefined })),

		// 3. Direct flights TO airport (200, unique origins, for facts + display)
		getFlightDirections({
			destination: airportIata,
			limit: 200,
			direct: true,
			unique: true,
			currency,
			locale: validLocale,
			departDate: today
		}).catch(() => ({ success: false as const, data: undefined })),

		// 4. Monthly flights (user → airport) for full airline list
		locals.userGeo.iataCode
			? getFlightDirections({
					origin: locals.userGeo.iataCode,
					destination: airportIata,
					limit: 200,
					currency,
					locale: validLocale,
					departDate: currentMonth
				}).catch(() => ({ success: false as const, data: undefined }))
			: Promise.resolve({ success: false as const, data: undefined }),

		// 5. Page global data
		findGlobal('airports-flights-page', {
			locale: validLocale
		}).catch(() => null)
	]);

	// ============================================
	// 3. Классификация рейсов на 3 категории
	// ============================================

	const userFlights = userToAirportFlightsResult.success
		? (userToAirportFlightsResult.data || [])
		: [];

	// Ближайшие даты (все рейсы, отсортированы по дате, макс 15)
	const nearestDates = userFlights
		.slice()
		.sort((a, b) => new Date(a.departDate).getTime() - new Date(b.departDate).getTime())
		.slice(0, 15);

	// Самые дешевые (отсортированы по цене, макс 15)
	const cheapest = userFlights
		.slice()
		.sort((a, b) => a.price - b.price)
		.slice(0, 15);

	// Прямые рейсы (только transfers === 0, макс 15)
	const direct = userFlights
		.filter((flight) => flight.transfers === 0)
		.slice(0, 15);

	// ============================================
	// 4. Получить или вычислить факты
	// ============================================

	const directFlightsFrom = directFlightsFromResult.success
		? (directFlightsFromResult.data || [])
		: [];
	const directFlightsTo = directFlightsToResult.success
		? (directFlightsToResult.data || [])
		: [];

	const facts = await getOrComputeFacts(airportData, directFlightsFrom, directFlightsTo);

	// ============================================
	// 5. Извлечь авиакомпании
	// ============================================

	const monthlyFlights = monthlyFlightsResult.success
		? (monthlyFlightsResult.data || [])
		: [];

	// Используем месячные данные для полного списка авиакомпаний
	// Если не доступны - используем directFlightsTo как fallback
	const airlineSource = monthlyFlights.length > 0 ? monthlyFlights : directFlightsTo;
	
	const airlineMap = new Map<string, AirlineInfo>();
	airlineSource.forEach((flight: NormalizedDirection) => {
		if (flight.airline?.iataCode && !airlineMap.has(flight.airline.iataCode)) {
			airlineMap.set(flight.airline.iataCode, {
				iataCode: flight.airline.iataCode,
				name: flight.airline.name
			});
		}
	});

	const airlines = Array.from(airlineMap.values()).sort((a, b) =>
		a.iataCode.localeCompare(b.iataCode)
	);

	// ============================================
	// 6. Вернуть все данные
	// ============================================

	console.log('[AIRPORT_FLIGHTS] Loaded data:', {
		airport: airportData.name,
		iata: airportIata,
		userGeo: locals.userGeo.iataCode,
		today,
		flights: {
			nearestDates: nearestDates.length,
			cheapest: cheapest.length,
			direct: direct.length
		},
		directFrom: directFlightsFrom.length,
		directTo: directFlightsTo.length,
		airlines: airlines.length,
		facts
	});

	return {
		slug,
		airport: airportData,
		flights: {
			nearestDates,
			cheapest,
			direct
		},
		airlines,
		facts,
		directFlightsFromAirport: directFlightsFrom,
		directFlightsToAirport: directFlightsTo,
		userGeo,
		pageData,
		searchFormData
	};
};
