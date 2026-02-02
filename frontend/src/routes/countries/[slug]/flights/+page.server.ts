import type { PageServerLoad } from './$types';
import { getCountryBySlug } from '$lib/server/cms/countries';
import { getCitiesByCountry, getCityByIataCode } from '$lib/server/cms/city';
import { analyzeFlightData } from '$lib/server/cms/flight-analysis';
import { getFlightDirections, getCalendarPrices } from '$lib/server/cms/flights';
import { transformCalendarPrices } from '$lib/api/calendar-transform';
import cms from '$lib/server/cms/payload';
import { error } from '@sveltejs/kit';
import type { FlightSearchMode } from '$lib/types';
import { findGlobal } from '$lib/server/cms/api';

export const load: PageServerLoad = async ({ params, url, locals }) => {
	const { slug } = params;

	// Получаем данные страны из CMS
	const countryResponse = await getCountryBySlug(slug);
	const countryData = countryResponse?.docs?.[0];

	if (!countryData) {
		throw error(404, `Страна "${slug}" не найдена`);
	}

	// Проверяем наличие IATA кода
	if (!countryData.isoCode) {
		throw error(500, 'IATA код страны отсутствует');
	}

	// Получаем города страны
	const citiesResponse = await getCitiesByCountry(countryData.isoCode);
	const countryCities = citiesResponse?.docs || [];

	// Получаем столицу страны из relationship (geography.capital теперь City object)
	let capitalCity = null;
	if (typeof countryData.geography?.capital === 'object' && countryData.geography.capital !== null) {
		capitalCity = countryData.geography.capital;
	}

	// Если столицы нет в relationship, используем первый город из списка
	if (!capitalCity && countryCities.length > 0) {
		capitalCity = countryCities[0];
	}

	// Главный город для SearchForm (используем столицу если есть, иначе первый город)
	const mainCity = capitalCity || countryCities[0];

	// Параметры из URL
	const mode = (url.searchParams.get('mode') as FlightSearchMode) || 'upcoming';
	const limit = 10;

	// Получаем геолокацию пользователя из locals (установлено в hooks)
	const { currency, locale } = locals.userPrefs;
	const validLocale = locale === 'ru' || locale === 'en' ? locale : 'ru'; // Type-safe locale
	console.log('[FLIGHTS] User geolocation from locals:', locals.userGeo.iataCode);

	// Получаем название города пользователя из CMS, если не указано
	let fromCityName = locals.userGeo.city;
	if (!fromCityName && locals.userGeo.iataCode) {
		const cityResponse = await getCityByIataCode(locals.userGeo.iataCode);
		const city = cityResponse?.docs?.[0];
		if (city) {
			fromCityName = city.name;
		}
	}

	// Формируем данные для SearchForm
	const searchFormData = {
		from:
			fromCityName && locals.userGeo.iataCode
				? { name: fromCityName, iataCode: locals.userGeo.iataCode }
				: null,
		to: mainCity ? { name: mainCity.name, iataCode: mainCity.iataCode } : null
	};

	// Текущая дата для запроса билетов
	const today = new Date().toISOString().split('T')[0];

	// Базовые параметры для всех режимов
	const baseParams = {
		origin: countryData.isoCode, // IATA код страны (например, RU, US)
		destination: locals.userGeo.iataCode || undefined,
		departDate: today,
		mode: 'from' as const,
		currency,
		validLocale,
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

	console.log('[FLIGHTS] Country request params:', requestParams);

	// Загружаем популярные направления из страны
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
			origin: countryData.isoCode,
			destination: locals.userGeo.iataCode || undefined,
			departDate: today,
			mode: 'from' as const,
			direct: true,
			currency,
			validLocale,
			limit: 10
		};
		directFlights = await getFlightDirections(directParams);
	} catch (error) {
		console.error('[FLIGHTS] Error loading direct flights:', error);
		directFlights = { success: false, error: { message: 'Не удалось загрузить прямые рейсы' } };
	}

	// ============================================================
	// Phase 2: Дополнительные данные для страницы страны
	// ============================================================

	// 1. Календарь цен: userGeo → capital
	let calendar = null;
	if (capitalCity && locals.userGeo.iataCode) {
		try {
			const calendarResponse = await getCalendarPrices({
				origin: locals.userGeo.iataCode,
				destination: capitalCity.iataCode,
				currency,
				locale: validLocale
			});

			if (calendarResponse.success && calendarResponse.data) {
				const stats = {
					minPrice: calendarResponse.stats?.minPrice ?? null,
					maxPrice: calendarResponse.stats?.maxPrice ?? null,
					avgPrice: calendarResponse.stats?.avgPrice ?? null,
					daysWithPrices: calendarResponse.data.length,
					groupBy: 'departure_at' as const
				};
				calendar = transformCalendarPrices(calendarResponse.data, stats);
			}
		} catch (error) {
			console.error('[FLIGHTS] Error loading calendar prices:', error);
		}
	}

	// 2. Билеты userGeo → capital (ближайшие 7 дней)
	let userToCapitalFlights = null;
	if (capitalCity && locals.userGeo.iataCode) {
		try {
			const nextWeek = new Date();
			nextWeek.setDate(nextWeek.getDate() + 7);
			const departDate = nextWeek.toISOString().split('T')[0];

			const flightsResponse = await getFlightDirections({
				origin: locals.userGeo.iataCode,
				destination: capitalCity.iataCode,
				departDate,
				mode: 'to',
				currency,
				validLocale,
				limit: 10
			});

			if (flightsResponse.success) {
				userToCapitalFlights = flightsResponse.data;
			}
		} catch (error) {
			console.error('[FLIGHTS] Error loading user-to-capital flights:', error);
		}
	}

	// 3. Агрегированные данные: все направления → capital (inbound)
	let inboundAnalysis = null;
	if (capitalCity) {
		try {
			const inboundResponse = await getFlightDirections({
				destination: capitalCity.iataCode,
				mode: 'to',
				currency,
				validLocale,
				limit: 100 // Больше данных для агрегации
			});

			if (inboundResponse.success && inboundResponse.data) {
				inboundAnalysis = analyzeFlightData(inboundResponse.data);
			}
		} catch (error) {
			console.error('[FLIGHTS] Error loading inbound analysis:', error);
		}
	}

	// 4. Глобальные данные страницы из CMS
	let countriesFlightsPageData = null;
	try {
		const globalResponse = await cms.findGlobal({
			slug: 'countries-flights-page'
		});

		if (globalResponse) {
			countriesFlightsPageData = globalResponse;
		}
	} catch (error) {
		console.error('[FLIGHTS] Error loading countries flights page data:', error);
	}

	// Загрузить данные страницы countries-flights-page
	let pageData = null;
	try {
		const validLocale = (locals.userPrefs?.locale || 'ru') as 'ru' | 'en';
		pageData = await findGlobal('countries-flights-page', {
			locale: validLocale
		});
		console.log('[countries/[slug]/flights] Countries flights page data loaded');
	} catch (error) {
		console.error('[countries/[slug]/flights] Error loading page data:', error);
	}

	return {
		slug,
		country: countryData,
		countryCities,
		capitalCity,
		flights,
		directFlights,
		calendar,
		userToCapitalFlights,
		inboundAnalysis,
		countriesFlightsPageData,
		pageData,
		filters: { mode, limit },
		userGeo: locals.userGeo,
		userPrefs: locals.userPrefs,
		searchFormData
	};
};