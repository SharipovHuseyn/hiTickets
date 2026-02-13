// cms/src/app/api/v1/cities/utils/aggregate-secondary.ts

import type { NormalizedFlight } from '@/integrations/travelpayouts/providers/aviasales/types';
import type { Airport } from '@/payload-types';
import type { SecondaryData, DirectFlightCity, AirportWithPrice } from '../types';

/**
 * Aggregate secondary data: IATA codes + prices (RAW - without enrichment)
 * Depends on locale + currency
 * 
 * @param flights - Raw flights with IATA codes
 * @param cityAirports - Airport documents from CMS (to include airports without flights)
 * @returns Secondary data with cities and airports (only codes + prices)
 */
export function aggregateSecondary(
	flights: NormalizedFlight[],
	cityAirports: Airport[],
): SecondaryData {
	// Filter direct flights only
	const directFlights = flights.filter((f) => f.transfers === 0);

	// Map: cityCode -> minPrice
	const citiesMap = new Map<string, number>();

	// Map: airportCode -> minPrice
	const airportsMap = new Map<string, number>();

	for (const flight of directFlights) {
		const originCode = flight.origin;
		const price = flight.price;

		// Aggregate cities
		const existing = citiesMap.get(originCode);
		if (!existing || price < existing) {
			citiesMap.set(originCode, price);
		}

		// Aggregate destination airports (if available)
		if (flight.destinationAirport) {
			const airportCode = flight.destinationAirport;
			const existingAirport = airportsMap.get(airportCode);
			if (!existingAirport || price < existingAirport) {
				airportsMap.set(airportCode, price);
			}
		}
	}

	// Convert cities to arrays
	const directFlightsToCity: DirectFlightCity[] = Array.from(citiesMap.entries())
		.map(([code, minPrice]) => ({
			iataCode: code,
			minPrice,
		}))
		.sort((a, b) => a.minPrice - b.minPrice); // Sort by price ascending

	// Convert airports to arrays, include city airports without flights
	const airportsList: AirportWithPrice[] = cityAirports.map((airport) => {
		const minPrice = airportsMap.get(airport.iataCode) || null;
		return {
			iataCode: airport.iataCode,
			minPrice,
		};
	}).sort((a, b) => {
		// Sort by price ascending (nulls last)
		if (a.minPrice === null) return 1;
		if (b.minPrice === null) return -1;
		return a.minPrice - b.minPrice;
	});

	return {
		directFlightsToCity,
		airports: airportsList,
	};
}

