// cms/src/app/api/v1/countries/utils/aggregate-facts.ts

import type { NormalizedFlight } from '@/integrations/travelpayouts/providers/aviasales/types'
import type { CountryFacts } from '../types'

/**
 * Aggregate facts (COUNT only) from flights to country capital
 * Facts are universal and do not depend on locale/currency
 * 
 * @param flights - Normalized flights to the destination country capital
 * @returns Facts object with counts and last updated timestamp
 */
export function aggregateFacts(flights: NormalizedFlight[]): CountryFacts {
	const directFlights = flights.filter((f) => f.transfers === 0)
	
	// Unique airlines with direct flights to destination
	const airlinesSet = new Set<string>()
	
	// Unique airports in destination country
	const airportsSet = new Set<string>()
	
	for (const flight of directFlights) {
		// Add airline
		if (flight.airline) {
			airlinesSet.add(flight.airline)
		}
		
		// Add destination airport (if exists)
		if (flight.destinationAirport) {
			airportsSet.add(flight.destinationAirport)
		}
	}

	return {
		directFlightsCount: directFlights.length,
		airlinesCount: airlinesSet.size,
		airportsCount: airportsSet.size,
		lastUpdated: new Date().toISOString(),
	}
}
