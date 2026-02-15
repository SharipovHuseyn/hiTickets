// cms/src/app/api/v1/flight-aggregations.ts

import type { NormalizedFlight } from '@/integrations/travelpayouts/providers/aviasales/types';
import type { EnrichedFlight } from '@/integrations/travelpayouts/enrichment';

/**
 * Базовая информация об аэропорте с минимальной ценой
 */
export interface AirportWithMinPrice {
	iataCode: string;
	minPrice: number | null;
}

/**
 * Базовая информация о городе с минимальной ценой
 */
export interface CityWithMinPrice {
	iataCode: string;
	minPrice: number;
}

/**
 * Базовая информация о стране с минимальной ценой
 */
export interface CountryWithMinPrice {
	isoCode: string;
	minPrice: number;
}

/**
 * Извлечь уникальные IATA коды авиакомпаний из рейсов
 *
 * @param flights - Массив рейсов (NormalizedFlight или EnrichedFlight)
 * @returns Массив уникальных IATA кодов авиакомпаний
 *
 * @example
 * ```typescript
 * const flights = [...]; // NormalizedFlight[]
 * const airlineCodes = extractUniqueAirlineCodes(flights);
 * // airlineCodes = ['SU', 'S7', 'UT']
 * ```
 */
export function extractUniqueAirlineCodes(
	flights: NormalizedFlight[] | EnrichedFlight[],
): string[] {
	const airlinesSet = new Set<string>();

	for (const flight of flights) {
		let airlineCode: string | undefined;

		// Handle both NormalizedFlight (string) and EnrichedFlight (object with iataCode)
		if (typeof flight.airline === 'string') {
			airlineCode = flight.airline;
		} else if (flight.airline && typeof flight.airline === 'object') {
			airlineCode = (flight.airline as any).iataCode;
		}

		if (airlineCode) {
			airlinesSet.add(airlineCode);
		}
	}

	return Array.from(airlinesSet).sort();
}

/**
 * Агрегировать аэропорты с минимальными ценами
 *
 * Группирует рейсы по аэропорту назначения и находит минимальную цену
 * для каждого аэропорта
 *
 * @param flights - Массив рейсов (NormalizedFlight или EnrichedFlight)
 * @param airportCodes - Опционально: список IATA кодов аэропортов для включения (с null ценой если нет рейсов)
 * @returns Массив аэропортов с минимальными ценами, отсортированный по цене
 *
 * @example
 * ```typescript
 * const flights = [...]; // NormalizedFlight[]
 * const airports = aggregateAirportsWithPrice(flights);
 * // airports = [
 * //   { iataCode: 'SVO', minPrice: 5000 },
 * //   { iataCode: 'DME', minPrice: 5500 }
 * // ]
 *
 * // С предопределенным списком аэропортов:
 * const allAirports = aggregateAirportsWithPrice(flights, ['SVO', 'DME', 'VKO']);
 * // allAirports = [
 * //   { iataCode: 'SVO', minPrice: 5000 },
 * //   { iataCode: 'DME', minPrice: 5500 },
 * //   { iataCode: 'VKO', minPrice: null }  // нет рейсов
 * // ]
 * ```
 */
export function aggregateAirportsWithPrice(
	flights: NormalizedFlight[] | EnrichedFlight[],
	airportCodes?: string[],
): AirportWithMinPrice[] {
	// Группировать рейсы по аэропорту назначения
	const airportsMap = new Map<string, number>();

	for (const flight of flights) {
		let airportCode: string | undefined;

		// Handle both NormalizedFlight (string) and EnrichedFlight (object with iataCode)
		if (typeof flight.destinationAirport === 'string') {
			airportCode = flight.destinationAirport;
		} else if (flight.destinationAirport && typeof flight.destinationAirport === 'object') {
			airportCode = (flight.destinationAirport as any).iataCode;
		}

		if (!airportCode) continue;

		const existing = airportsMap.get(airportCode);

		if (!existing || flight.price < existing) {
			airportsMap.set(airportCode, flight.price);
		}
	}

	// Если передан список аэропортов, включить все (с null для тех, где нет рейсов)
	if (airportCodes && airportCodes.length > 0) {
		const result: AirportWithMinPrice[] = [];

		for (const code of airportCodes) {
			const flightPrice = airportsMap.get(code);

			result.push({
				iataCode: code,
				minPrice: flightPrice !== undefined ? flightPrice : null,
			});
		}

		// Сортировать: с ценами первыми (по возрастанию), null в конце
		return result.sort((a, b) => {
			if (a.minPrice === null) return 1;
			if (b.minPrice === null) return -1;
			return a.minPrice - b.minPrice;
		});
	}

	// Иначе возвращать только аэропорты с рейсами
	const result: AirportWithMinPrice[] = Array.from(airportsMap.entries())
		.map(([iataCode, minPrice]) => ({
			iataCode,
			minPrice,
		}))
		.sort((a, b) => a.minPrice! - b.minPrice!);

	return result;
}

/**
 * Агрегировать города с минимальными ценами
 *
 * Группирует рейсы по городу назначения и находит минимальную цену
 * для каждого города
 *
 * @param flights - Массив рейсов (NormalizedFlight или EnrichedFlight)
 * @returns Массив городов с минимальными ценами, отсортированный по цене
 *
 * @example
 * ```typescript
 * const flights = [...]; // NormalizedFlight[]
 * const cities = aggregateCitiesWithPrice(flights);
 * // cities = [
 * //   { iataCode: 'LED', minPrice: 3000 },
 * //   { iataCode: 'KZN', minPrice: 4500 }
 * // ]
 * ```
 */
export function aggregateCitiesWithPrice(
	flights: NormalizedFlight[] | EnrichedFlight[],
): CityWithMinPrice[] {
	const citiesMap = new Map<string, number>();

	for (const flight of flights) {
		let destinationCode: string | undefined;

		// Handle both NormalizedFlight (string) and EnrichedFlight (object with iataCode)
		if (typeof flight.destination === 'string') {
			destinationCode = flight.destination;
		} else if (flight.destination && typeof flight.destination === 'object') {
			destinationCode = (flight.destination as any).iataCode;
		}

		if (!destinationCode) continue;

		const existing = citiesMap.get(destinationCode);

		if (!existing || flight.price < existing) {
			citiesMap.set(destinationCode, flight.price);
		}
	}

	const result: CityWithMinPrice[] = Array.from(citiesMap.entries())
		.map(([iataCode, minPrice]) => ({
			iataCode,
			minPrice,
		}))
		.sort((a, b) => a.minPrice - b.minPrice);

	return result;
}

/**
 * Агрегировать страны с минимальными ценами
 *
 * Требует маппинг город → страна для определения страны назначения
 *
 * @param flights - Массив рейсов (NormalizedFlight или EnrichedFlight)
 * @param cityToCountryMap - Map с маппингом IATA код города → ISO код страны
 * @returns Массив стран с минимальными ценами, отсортированный по цене
 *
 * @example
 * ```typescript
 * const flights = [...]; // NormalizedFlight[]
 * const cityCountryMap = new Map([
 *   ['LED', 'RU'],
 *   ['KZN', 'RU'],
 *   ['IST', 'TR']
 * ]);
 *
 * const countries = aggregateCountriesWithPrice(flights, cityCountryMap);
 * // countries = [
 * //   { isoCode: 'RU', minPrice: 3000 },
 * //   { isoCode: 'TR', minPrice: 8500 }
 * // ]
 * ```
 */
export function aggregateCountriesWithPrice(
	flights: NormalizedFlight[] | EnrichedFlight[],
	cityToCountryMap: Map<string, string>,
): CountryWithMinPrice[] {
	const countriesMap = new Map<string, number>();

	for (const flight of flights) {
		let destinationCode: string | undefined;

		// Handle both NormalizedFlight (string) and EnrichedFlight (object with iataCode)
		if (typeof flight.destination === 'string') {
			destinationCode = flight.destination;
		} else if (flight.destination && typeof flight.destination === 'object') {
			destinationCode = (flight.destination as any).iataCode;
		}

		if (!destinationCode) continue;

		// Определить страну через маппинг
		const countryCode = cityToCountryMap.get(destinationCode);

		if (!countryCode) continue;

		const existing = countriesMap.get(countryCode);

		if (!existing || flight.price < existing) {
			countriesMap.set(countryCode, flight.price);
		}
	}

	const result: CountryWithMinPrice[] = Array.from(countriesMap.entries())
		.map(([isoCode, minPrice]) => ({
			isoCode,
			minPrice,
		}))
		.sort((a, b) => a.minPrice - b.minPrice);

	return result;
}

/**
 * Групповая агрегация нескольких типов данных (оптимизация)
 *
 * Вместо 3 проходов по массиву flights (cities, airports, airlines),
 * делает один проход и агрегирует все сразу
 *
 * @param flights - Массив рейсов
 * @param cityToCountryMap - Опционально: маппинг для агрегации стран
 * @returns Объект с агрегированными данными
 *
 * @example
 * ```typescript
 * const { cities, airports, airlines } = aggregateFlightData(flights);
 * ```
 */
export function aggregateFlightData(
	flights: NormalizedFlight[] | EnrichedFlight[],
	cityToCountryMap?: Map<string, string>,
): {
	cities: CityWithMinPrice[];
	airports: AirportWithMinPrice[];
	airlines: string[];
	countries?: CountryWithMinPrice[];
} {
	const citiesMap = new Map<string, number>();
	const airportsMap = new Map<string, number>();
	const airlinesSet = new Set<string>();
	const countriesMap = new Map<string, number>();

	for (const flight of flights) {
		// Extract destination city
		let destinationCode: string | undefined;
		if (typeof flight.destination === 'string') {
			destinationCode = flight.destination;
		} else if (flight.destination && typeof flight.destination === 'object') {
			destinationCode = (flight.destination as any).iataCode;
		}

		if (destinationCode) {
			const existing = citiesMap.get(destinationCode);
			if (!existing || flight.price < existing) {
				citiesMap.set(destinationCode, flight.price);
			}

			// Aggregate countries if map provided
			if (cityToCountryMap) {
				const countryCode = cityToCountryMap.get(destinationCode);
				if (countryCode) {
					const existingCountry = countriesMap.get(countryCode);
					if (!existingCountry || flight.price < existingCountry) {
						countriesMap.set(countryCode, flight.price);
					}
				}
			}
		}

		// Extract destination airport
		let airportCode: string | undefined;
		if (typeof flight.destinationAirport === 'string') {
			airportCode = flight.destinationAirport;
		} else if (flight.destinationAirport && typeof flight.destinationAirport === 'object') {
			airportCode = (flight.destinationAirport as any).iataCode;
		}

		if (airportCode) {
			const existing = airportsMap.get(airportCode);
			if (!existing || flight.price < existing) {
				airportsMap.set(airportCode, flight.price);
			}
		}

		// Extract airline
		let airlineCode: string | undefined;
		if (typeof flight.airline === 'string') {
			airlineCode = flight.airline;
		} else if (flight.airline && typeof flight.airline === 'object') {
			airlineCode = (flight.airline as any).iataCode;
		}

		if (airlineCode) {
			airlinesSet.add(airlineCode);
		}
	}

	const result: ReturnType<typeof aggregateFlightData> = {
		cities: Array.from(citiesMap.entries())
			.map(([iataCode, minPrice]) => ({ iataCode, minPrice }))
			.sort((a, b) => a.minPrice - b.minPrice),
		airports: Array.from(airportsMap.entries())
			.map(([iataCode, minPrice]) => ({ iataCode, minPrice }))
			.sort((a, b) => a.minPrice! - b.minPrice!),
		airlines: Array.from(airlinesSet).sort(),
	};

	if (cityToCountryMap) {
		result.countries = Array.from(countriesMap.entries())
			.map(([isoCode, minPrice]) => ({ isoCode, minPrice }))
			.sort((a, b) => a.minPrice - b.minPrice);
	}

	return result;
}
