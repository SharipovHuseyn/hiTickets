// cms/src/app/api/v1/countries/utils/aggregate-direct-flights.ts

import type { EnrichedFlight } from '@/integrations/travelpayouts/enrichment'
import type { DirectFlightCountry } from '../types'

/**
 * Aggregate direct flights to country from different origin countries
 * 
 * @param flights - Enriched flights array
 * @returns Array of countries with direct flights and minimum price
 */
export function aggregateDirectFlights(flights: EnrichedFlight[]): DirectFlightCountry[] {
	// Filter only direct flights
	const directFlights = flights.filter(f => f.transfers === 0)
	
	// Group by origin country
	const countriesMap = new Map<string, { name: string, minPrice: number }>()
	
	for (const flight of directFlights) {
		const countryCode = flight.origin_country_code
		const countryName = flight.origin_country || countryCode
		
		if (!countryCode) continue
		
		const existing = countriesMap.get(countryCode)
		
		if (!existing || flight.price < existing.minPrice) {
			countriesMap.set(countryCode, {
				name: countryName,
				minPrice: flight.price,
			})
		}
	}
	
	// Convert to array and sort by price
	const result: DirectFlightCountry[] = Array.from(countriesMap.entries())
		.map(([iataCode, data]) => ({
			countryName: data.name,
			iataCode,
			minPrice: data.minPrice,
		}))
		.sort((a, b) => a.minPrice - b.minPrice)
	
	return result
}
