// cms/src/app/api/v1/cities/utils/extract-airlines.ts

import type { NormalizedFlight } from '@/integrations/travelpayouts/providers/aviasales/types';
import type { AirlineData } from '../types';

/**
 * Extract unique airlines from flights (RAW - only IATA codes)
 * Names will be provided via _refs for client-side enrichment
 * 
 * @param flights - Normalized flights
 * @returns Array of airline objects with only iataCode
 */
export function extractAirlines(flights: NormalizedFlight[]): AirlineData[] {
	const airlinesSet = new Set<string>();

	for (const flight of flights) {
		if (flight.airline) {
			airlinesSet.add(flight.airline);
		}
	}

	return Array.from(airlinesSet).map((iataCode) => ({ iataCode }));
}
