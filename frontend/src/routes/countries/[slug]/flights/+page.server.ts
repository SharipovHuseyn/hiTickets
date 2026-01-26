import type { PageServerLoad } from './$types';
import { getCountryBySlug } from '$lib/server/cms/countries';
import { getCitiesByCountry, getCityByIataCode } from '$lib/server/cms/city';
import { getFlightDirections } from '$lib/server/cms/flights';
import { error } from '@sveltejs/kit';
import type { FlightSearchMode } from '$lib/types';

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

	// Находим главный город страны (первый в списке считаем главным)
	const mainCity = countryCities[0];

	// Параметры из URL
	const mode = (url.searchParams.get('mode') as FlightSearchMode) || 'upcoming';
	const limit = 10;

	// Получаем геолокацию пользователя из locals (установлено в hooks)
	const { currency, locale } = locals.userPrefs;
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
		country: countryData,
		countryCities,
		flights,
		directFlights,
		filters: { mode, limit },
		userGeo: locals.userGeo,
		userPrefs: locals.userPrefs,
		searchFormData
	};
};
