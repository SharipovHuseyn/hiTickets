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
	const airlinesMap = new Map<string, { name: string; slug: string }>()
	
	for (const flight of flights) {
		if (flight.airline?.iataCode) {
			const iataCode = flight.airline.iataCode
			airlinesMap.set(iataCode, {
				name: flight.airline.name || iataCode,
				slug: flight.airline.slug || iataCode.toLowerCase(),
			})
		}
	}
	
	const result: AirlineInfo[] = Array.from(airlinesMap.entries())
		.map(([iataCode, airline]) => ({
			iataCode,
			name: airline.name,
			slug: airline.slug,
		}))
		.sort((a, b) => a.name.localeCompare(b.name))
	
	return result
}
