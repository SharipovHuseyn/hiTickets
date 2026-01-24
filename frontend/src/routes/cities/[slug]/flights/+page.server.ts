import { getCityBySlug, getAirportsByCity, getCityByIataCode } from '$lib/server/cms/city';
import { getFlightDirections } from '$lib/server/cms/flights';
import type { NormalizedDirection, NormalizedFlight } from '$lib/server/cms/flights-types';
import type { PageServerLoad } from './$types';

// ============================================
// Вспомогательные функции для обработки данных
// ============================================

interface DirectRoute {
	airportCode: string;
	airportName: string | null;
	cityName: string | null;
	minPrice: number;
}

interface AirlineInfo {
	code: string;
	name: string | null;
}

interface AirportPrice {
	airportCode: string;
	airportName: string | null;
	minPrice: number;
}

/**
 * Группирует рейсы по origin аэропортам и находит минимальную цену
 * Используем NormalizedDirection (может не иметь детализации по аэропортам)
 */
function groupDirectRoutesByOriginAirport(flights: NormalizedDirection[]): DirectRoute[] {
	const routesMap = new Map<string, DirectRoute>();

	for (const flight of flights) {
		// Для NormalizedDirection используем только origin (код города/аэропорта)
		const airportCode = flight.origin.code;
		const existing = routesMap.get(airportCode);

		if (!existing || flight.price < existing.minPrice) {
			routesMap.set(airportCode, {
				airportCode,
				airportName: flight.origin.name,
				cityName: flight.origin.name,
				minPrice: flight.price
			});
		}
	}

	return Array.from(routesMap.values()).sort((a, b) => a.minPrice - b.minPrice);
}

/**
 * Извлекает уникальные авиакомпании из рейсов
 */
function extractUniqueAirlines(flights: NormalizedDirection[]): AirlineInfo[] {
	const airlinesMap = new Map<string, AirlineInfo>();

	for (const flight of flights) {
		if (flight.airline) {
			const code = flight.airline.code;
			if (!airlinesMap.has(code)) {
				airlinesMap.set(code, {
					code,
					name: flight.airline.name
				});
			}
		}
	}

	return Array.from(airlinesMap.values()).sort((a, b) => a.code.localeCompare(b.code));
}

/**
 * Находит минимальные цены для каждого destination аэропорта
 */
function getMinPricesByDestinationAirport(flights: NormalizedDirection[]): AirportPrice[] {
	const pricesMap = new Map<string, AirportPrice>();

	for (const flight of flights) {
		// Для NormalizedDirection используем только destination
		const airportCode = flight.destination.code;
		const existing = pricesMap.get(airportCode);

		if (!existing || flight.price < existing.minPrice) {
			pricesMap.set(airportCode, {
				airportCode,
				airportName: flight.destination.name,
				minPrice: flight.price
			});
		}
	}

	return Array.from(pricesMap.values()).sort((a, b) => a.minPrice - b.minPrice);
}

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
	let cityInboundData = {
		directRoutes: [] as DirectRoute[],
		airlines: [] as AirlineInfo[],
		airportPrices: [] as AirportPrice[]
	};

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

			cityInboundData = {
				directRoutes: groupDirectRoutesByOriginAirport(inboundFlights.data),
				airlines: extractUniqueAirlines(inboundFlights.data),
				airportPrices: getMinPricesByDestinationAirport(inboundFlights.data)
			};

			console.log('[FLIGHTS] Processed inbound data:', {
				directRoutes: cityInboundData.directRoutes.length,
				airlines: cityInboundData.airlines.length,
				airportPrices: cityInboundData.airportPrices.length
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
