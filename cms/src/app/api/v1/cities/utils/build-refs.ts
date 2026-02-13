// cms/src/app/api/v1/cities/utils/build-refs.ts

import type { Payload } from 'payload';
import type { NormalizedFlight } from '@/integrations/travelpayouts/providers/aviasales/types';
import type { RefsData, DirectFlightCity, AirportWithPrice, AirlineData } from '../types';

/**
 * Построение справочных данных (_refs) для client-side enrichment
 * 
 * Извлекает уникальные IATA коды из всех источников данных и выполняет
 * bulk загрузку названий из CMS на текущем locale.
 * 
 * @param payload - Payload CMS instance
 * @param flights - Массив рейсов (может быть null если origin не указан)
 * @param directFlights - Прямые рейсы в город
 * @param airports - Аэропорты города
 * @param airlines - Авиакомпании
 * @param locale - Язык для названий
 * @returns Объект с тремя справочниками: cities, airports, airlines
 */
export async function buildRefs(
	payload: Payload,
	flights: NormalizedFlight[] | null,
	directFlights: DirectFlightCity[],
	airports: AirportWithPrice[],
	airlines: AirlineData[],
	locale: string,
): Promise<RefsData> {
	// ============================================
	// 1. Извлечение уникальных IATA кодов
	// ============================================
	
	const cityCodes = new Set<string>();
	const airportCodes = new Set<string>();
	const airlineCodes = new Set<string>();

	// Из flights (если есть)
	if (flights) {
		flights.forEach((flight) => {
			cityCodes.add(flight.origin);
			cityCodes.add(flight.destination);
			
			if (flight.originAirport) airportCodes.add(flight.originAirport);
			if (flight.destinationAirport) airportCodes.add(flight.destinationAirport);
			
			if (flight.airline) airlineCodes.add(flight.airline);
		});
	}

	// Из directFlights
	directFlights.forEach((city) => {
		cityCodes.add(city.iataCode);
	});

	// Из airports
	airports.forEach((airport) => {
		airportCodes.add(airport.iataCode);
	});

	// Из airlines
	airlines.forEach((airline) => {
		airlineCodes.add(airline.iataCode);
	});

	console.log(`[build-refs] Extracting refs: ${cityCodes.size} cities, ${airportCodes.size} airports, ${airlineCodes.size} airlines (locale=${locale})`);

	// ============================================
	// 2. Bulk загрузка из CMS (паттерн WHERE IN)
	// ============================================
	
	const refs: RefsData = {
		cities: {},
		airports: {},
		airlines: {},
	};

	// Загрузка городов
	if (cityCodes.size > 0) {
		const citiesResult = await payload.find({
			collection: 'cities',
			where: { iataCode: { in: Array.from(cityCodes) } },
			limit: cityCodes.size,
			locale: locale as 'ru' | 'en',
		});

		citiesResult.docs.forEach((city) => {
			if (city.iataCode && city.name) {
				refs.cities[city.iataCode] = city.name;
			}
		});

		console.log(`[build-refs] Loaded ${citiesResult.docs.length}/${cityCodes.size} cities`);
	}

	// Загрузка аэропортов
	if (airportCodes.size > 0) {
		const airportsResult = await payload.find({
			collection: 'airports',
			where: { iataCode: { in: Array.from(airportCodes) } },
			limit: airportCodes.size,
			locale: locale as 'ru' | 'en',
		});

		airportsResult.docs.forEach((airport) => {
			if (airport.iataCode && airport.name) {
				refs.airports[airport.iataCode] = airport.name;
			}
		});

		console.log(`[build-refs] Loaded ${airportsResult.docs.length}/${airportCodes.size} airports`);
	}

	// Загрузка авиакомпаний
	if (airlineCodes.size > 0) {
		const airlinesResult = await payload.find({
			collection: 'airlines',
			where: { iataCode: { in: Array.from(airlineCodes) } },
			limit: airlineCodes.size,
			locale: locale as 'ru' | 'en',
		});

		airlinesResult.docs.forEach((airline) => {
			if (airline.iataCode && airline.name) {
				refs.airlines[airline.iataCode] = airline.name;
			}
		});

		console.log(`[build-refs] Loaded ${airlinesResult.docs.length}/${airlineCodes.size} airlines`);
	}

	return refs;
}
