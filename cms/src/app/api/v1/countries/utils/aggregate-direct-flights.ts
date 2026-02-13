// cms/src/app/api/v1/countries/utils/aggregate-direct-flights.ts

import type { NormalizedFlight } from '@/integrations/travelpayouts/providers/aviasales/types'
import type { DirectFlightCountry } from '../types'

/**
 * Aggregate direct flights to country from different origin countries
 * Works with RAW flights (IATA codes only)
 * Returns only IATA codes (Hybrid Enrichment: names in _refs)
 * 
 * @param flights - RAW flights array (NormalizedFlight with IATA codes)
 * @param citiesMap - Map of cityCode -> countryCode for country lookup
 * @returns Array of countries with direct flights and minimum price (IATA codes only)
 */
export function aggregateDirectFlights(
	flights: NormalizedFlight[],
	citiesMap: Map<string, string>
): DirectFlightCountry[] {
	// Filter only direct flights
	const directFlights = flights.filter(f => f.transfers === 0)
	
	// Group by origin country
	const countriesMap = new Map<string, number>()
	
	for (const flight of directFlights) {
		const countryCode = citiesMap.get(flight.origin)
		
		if (!countryCode) continue
		
		const existing = countriesMap.get(countryCode)
		
		if (!existing || flight.price < existing) {
			countriesMap.set(countryCode, flight.price)
		}
	}
	
	// Convert to array and sort by price
	const result: DirectFlightCountry[] = Array.from(countriesMap.entries())
		.map(([iataCode, minPrice]) => ({
			iataCode,
			minPrice,
		}))
		.sort((a, b) => a.minPrice - b.minPrice)
	
	return result
}
