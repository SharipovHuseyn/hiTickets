// cms/src/app/api/v1/countries/utils/extract-airlines.ts

import type { EnrichedFlight } from '@/integrations/travelpayouts/enrichment'
import type { AirlineInfo } from '../types'

/**
 * Extract unique airlines from flights
 * 
 * @param flights - Enriched flights array
 * @returns Array of unique airlines with code and name
 */
export function extractAirlines(flights: EnrichedFlight[]): AirlineInfo[] {
	const airlinesMap = new Map<string, string>()
	
	for (const flight of flights) {
		if (flight.airline?.iataCode) {
			airlinesMap.set(flight.airline.iataCode, flight.airline.name || flight.airline.iataCode)
		}
	}
	
	const result: AirlineInfo[] = Array.from(airlinesMap.entries())
		.map(([iataCode, name]) => ({
			iataCode,
			name,
		}))
		.sort((a, b) => a.name.localeCompare(b.name))
	
	return result
}
