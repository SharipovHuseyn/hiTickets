// cms/src/app/api/v1/cities/utils/aggregate-secondary.ts

import type { EnrichedFlight } from '@/integrations/travelpayouts/enrichment'
import type { Airport } from '@/payload-types'
import type { SecondaryData, DirectFlightCity, AirportInfo } from '../types'

/**
 * Aggregate secondary data: codes + prices + names
 * Depends on locale + currency
 * 
 * @param flights - Enriched flights (already have names)
 * @param airports - Airport documents from CMS (for fallback names)
 * @returns Secondary data with cities and airports
 */
export function aggregateSecondary(
	flights: EnrichedFlight[],
	airports: Airport[],
): SecondaryData {
	// Filter direct flights only
	const directFlights = flights.filter((f) => f.transfers === 0)

	// Map: cityCode -> {name, minPrice}
	const citiesMap = new Map<string, { name: string; minPrice: number }>()

	// Map: airportCode -> {name, minPrice}
	const airportsMap = new Map<string, { name: string; minPrice: number }>()

	for (const flight of directFlights) {
		const originCode = flight.origin.code
		const originName = flight.origin.name || originCode
		const price = flight.price

		// Aggregate cities
		const existing = citiesMap.get(originCode)
		if (!existing || price < existing.minPrice) {
			citiesMap.set(originCode, { name: originName, minPrice: price })
		}

		// Aggregate airports (if available)
		if (flight.destinationAirport) {
			const airportCode = flight.destinationAirport.code
			const airportName =
				flight.destinationAirport.name ||
				airports.find((a) => a.iataCode === airportCode)?.name ||
				airportCode

			const existingAirport = airportsMap.get(airportCode)
			if (!existingAirport || price < existingAirport.minPrice) {
				airportsMap.set(airportCode, { name: airportName, minPrice: price })
			}
		}
	}

	// Convert to arrays
	const directFlightsToCity: DirectFlightCity[] = Array.from(citiesMap.entries())
		.map(([code, data]) => ({
			iataCode: code,
			cityName: data.name,
			minPrice: data.minPrice,
		}))
		.sort((a, b) => a.minPrice - b.minPrice) // Sort by price ascending

	const airportsList: AirportInfo[] = Array.from(airportsMap.entries())
		.map(([code, data]) => ({
			iataCode: code,
			name: data.name,
			minPrice: data.minPrice,
		}))
		.sort((a, b) => a.minPrice - b.minPrice) // Sort by price ascending

	return {
		directFlightsToCity,
		airports: airportsList,
	}
}
