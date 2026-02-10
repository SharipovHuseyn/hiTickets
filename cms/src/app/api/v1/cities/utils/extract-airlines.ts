// cms/src/app/api/v1/cities/utils/extract-airlines.ts

import type { NormalizedFlight } from '@/integrations/travelpayouts/providers/aviasales/types'

/**
 * Extract unique airline IATA codes from flights
 * @param flights - Normalized flights
 * @returns Array of unique airline IATA codes
 */
export function extractAirlines(flights: NormalizedFlight[]): string[] {
	const airlinesSet = new Set<string>()

	for (const flight of flights) {
		if (flight.airline) {
			airlinesSet.add(flight.airline)
		}
	}

	return Array.from(airlinesSet)
}
