// frontend/src/lib/adapters/country-page-adapters.ts
// Адаптеры для преобразования данных из unified endpoint в формат компонентов
// Используется для Hybrid Enrichment (RAW data → Enriched objects)

import type {
	DirectFlightCountry,
	CountryAirportInfo,
	CountryPageRefs,
	AirlineInfo
} from '$lib/server/cms/country-page-types';
import type { NormalizedDirection, NormalizedFlight } from '$lib/server/cms/flights-types';
import type { Airport } from '$lib/server/cms/payload-types';

/**
 * Преобразует DirectFlightCountry[] в DirectRoute[] для компонента CitiesList
 * Использует _refs для enrichment (Hybrid Enrichment Strategy)
 * 
 * @param directFlights - RAW direct flights from backend
 * @param refs - Reference data for enrichment
 * @returns Array of routes formatted for CitiesList component
 */
export function adaptDirectFlightsToRoutes(
	directFlights: DirectFlightCountry[],
	refs: CountryPageRefs
): Array<{
	airportCode: string;
	airportName: string | null;
	cityName: string | null;
	cityCode: string | null;
	minPrice: number;
}> {
	return directFlights.map((country) => ({
		cityCode: country.iataCode,
		cityName: refs.countries[country.iataCode] || country.iataCode, // 👈 Enrichment через _refs
		airportCode: country.iataCode,
		airportName: null, // Not available in direct flights data
		minPrice: country.minPrice
	}));
}

/**
 * Преобразует DirectFlightCountry[] в NormalizedDirection[] для компонента DirectFlights
 * Создает упрощенные объекты рейсов, представляющие направления в страны
 * Использует _refs для enrichment (Hybrid Enrichment Strategy)
 */
export function adaptDirectFlightsToTickets(
	directFlights: DirectFlightCountry[],
	refs: CountryPageRefs,
	currency: string = 'RUB'
): NormalizedDirection[] {
	const now = new Date().toISOString();
	const today = now.split('T')[0];
	return directFlights.map((country, index) => ({
		id: `direct-flight-${index}-${country.iataCode}`,
		origin: {
			iataCode: 'ORIGIN',
			name: 'Различные города'
		},
		destination: {
			iataCode: country.iataCode,
			name: refs.countries[country.iataCode] || country.iataCode // 👈 Enrichment через _refs
		},
		price: country.minPrice,
		currency: currency,
		airline: undefined,
		transfers: 0,
		departDate: today,
		returnDate: null,
		badges: [],
		expiresAt: now,
		fetchedAt: now
	}));
}

/**
 * Преобразует CountryAirportInfo[] в Airport[] для компонента AirportsList
 * Использует _refs для enrichment (Hybrid Enrichment Strategy)
 * Фильтрует аэропорты без цен (minPrice === null)
 */
export function adaptAirportsWithPrices(
	airports: CountryAirportInfo[],
	refs: CountryPageRefs
): Array<Airport & { minPrice: number }> {
	return airports
		.filter((airport) => airport.minPrice !== null)
		.map((airport) => ({
			id: airport.iataCode,
			name: refs.airports[airport.iataCode] || airport.iataCode, // 👈 Enrichment через _refs
			iataCode: airport.iataCode,
			slug: airport.iataCode.toLowerCase(),
			minPrice: airport.minPrice as number, // Safe after filter
			// Заполняем обязательные поля заглушками
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString()
		})) as Array<Airport & { minPrice: number }>;
}

/**
 * Преобразует RAW NormalizedFlight[] в NormalizedDirection[] для компонентов FlightsTickets
 * Обогащает IATA коды через _refs (Hybrid Enrichment Strategy)
 * 
 * @param flights - RAW flights from backend (IATA codes as strings)
 * @param refs - Reference data for enrichment
 * @returns Enriched flights with nested objects for UI components
 */
export function adaptFlightsToDirections(
	flights: NormalizedFlight[],
	refs: CountryPageRefs
): NormalizedDirection[] {
	return flights.map((flight) => ({
		id: flight.id,
		origin: {
			iataCode: flight.origin,
			name: refs.cities[flight.origin] || flight.origin // 👈 Enrichment через _refs.cities
		},
		destination: {
			iataCode: flight.destination,
			name: refs.cities[flight.destination] || flight.destination // 👈 Enrichment через _refs.cities
		},
		price: flight.price,
		currency: flight.currency,
		airline: flight.airline ? {
			iataCode: flight.airline,
			name: refs.airlines[flight.airline] || flight.airline // 👈 Enrichment через _refs.airlines
		} : undefined,
		transfers: flight.transfers,
		departDate: flight.departDate,
		returnDate: flight.returnDate,
		duration: flight.duration,
		arrivalDate: flight.arrivalDate,
		badges: flight.badges,
		expiresAt: flight.fetchedAt,
		fetchedAt: flight.fetchedAt,
		bookingUrl: flight.bookingUrl
	}));
}

/**
 * Извлекает и обогащает список авиакомпаний из RAW flights
 * Использует _refs для enrichment (Hybrid Enrichment Strategy)
 * 
 * @param flights - RAW flights from backend
 * @param refs - Reference data for enrichment
 * @returns Array of airlines with IATA codes and names
 */
export function extractAirlines(
	flights: NormalizedFlight[],
	refs: CountryPageRefs
): AirlineInfo[] {
	// Extract unique airline codes
	const airlineCodes = new Set<string>();
	for (const flight of flights) {
		if (flight.airline) {
			airlineCodes.add(flight.airline);
		}
	}
	
	// Enrich via _refs
	return Array.from(airlineCodes).map((code) => ({
		iataCode: code,
		name: refs.airlines[code] || code // 👈 Enrichment через _refs.airlines
	}));
}
