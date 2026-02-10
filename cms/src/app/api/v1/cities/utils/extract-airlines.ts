// cms/src/app/api/v1/cities/utils/extract-airlines.ts

import type { NormalizedFlight } from '@/integrations/travelpayouts/providers/aviasales/types'
import type { Payload } from 'payload'

export interface AirlineData {
	iataCode: string
	name: string
}

/**
 * Extract unique airlines from flights and enrich with CMS data
 * @param payload - Payload CMS instance
 * @param flights - Normalized flights
 * @param locale - Current locale
 * @returns Array of airline objects with iataCode and name
 */
export async function extractAirlines(
	payload: Payload,
	flights: NormalizedFlight[],
	locale: string,
): Promise<AirlineData[]> {
	const airlinesSet = new Set<string>()

	for (const flight of flights) {
		if (flight.airline) {
			airlinesSet.add(flight.airline)
		}
	}

	const airlineCodes = Array.from(airlinesSet)

	if (airlineCodes.length === 0) {
		return []
	}

	// Fetch airline data from CMS
	const airlinesResult = await payload.find({
		collection: 'airlines',
		where: {
			iataCode: { in: airlineCodes },
		},
		limit: airlineCodes.length,
		locale: locale as 'ru' | 'en',
	})

	// Create a map of iataCode -> name for quick lookup
	const airlinesMap = new Map<string, string>()
	for (const airline of airlinesResult.docs) {
		airlinesMap.set(airline.iataCode, airline.name)
	}

	// Build result array with both iataCode and name
	return airlineCodes.map((iataCode) => ({
		iataCode,
		name: airlinesMap.get(iataCode) || iataCode, // Fallback to code if name not found
	}))
}
