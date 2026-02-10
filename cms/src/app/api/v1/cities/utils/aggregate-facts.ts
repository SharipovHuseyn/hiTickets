// cms/src/app/api/v1/cities/utils/aggregate-facts.ts

import type { NormalizedFlight } from '@/integrations/travelpayouts/providers/aviasales/types'
import type { CityFacts } from '../types'

/**
 * Aggregate facts (COUNT only) from flights
 * Facts are universal and do not depend on locale/currency
 * 
 * @param flights - Normalized flights to the destination city
 * @returns Facts object with counts and last updated timestamp
 */
export function aggregateFacts(flights: NormalizedFlight[]): CityFacts {
	const directFlights = flights.filter((f) => f.transfers === 0)
	
	// Unique cities with direct flights to destination
	const citiesSet = new Set<string>()
	
	// Unique airports in destination city
	const airportsSet = new Set<string>()
	
	for (const flight of directFlights) {
		// Add origin city
		citiesSet.add(flight.origin)
		
		// Add destination airport (if exists)
		if (flight.destinationAirport) {
			airportsSet.add(flight.destinationAirport)
		}
	}

	return {
		directFlightsToCity: directFlights.length,
		citiesToCity: citiesSet.size,
		airportsCount: airportsSet.size,
		lastUpdated: new Date().toISOString(),
	}
}
