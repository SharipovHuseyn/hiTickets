// cms/src/app/api/v1/countries/utils/aggregate-airports.ts

import type { EnrichedFlight } from '@/integrations/travelpayouts/enrichment'
import type { CountryAirportInfo } from '../types'

/**
 * Aggregate airports in the country with minimum price
 * Returns only IATA codes (Hybrid Enrichment: names in _refs)
 * 
 * @param flights - Enriched flights array
 * @param countryAirports - List of all airports in the country from CMS (optional)
 * @returns Array of airports with prices (null if no flights, IATA codes only)
 */
export function aggregateAirports(
	flights: EnrichedFlight[],
	countryAirports?: Array<{ iataCode: string; name: string }>
): CountryAirportInfo[] {
	// Group flights by destination airport
	const airportsMap = new Map<string, number>()
	
	for (const flight of flights) {
		const airportCode = flight.destinationAirport?.iataCode
		
		if (!airportCode) continue
		
		const existing = airportsMap.get(airportCode)
		
		if (!existing || flight.price < existing) {
			airportsMap.set(airportCode, flight.price)
		}
	}
	
	// If country airports list provided, include airports without flights (null price)
	if (countryAirports && countryAirports.length > 0) {
		const result: CountryAirportInfo[] = []
		
		for (const airport of countryAirports) {
			const flightPrice = airportsMap.get(airport.iataCode)
			
			result.push({
				iataCode: airport.iataCode,
				minPrice: flightPrice !== undefined ? flightPrice : null,
			})
		}
		
		// Sort by price (null at the end)
		return result.sort((a, b) => {
			if (a.minPrice === null) return 1
			if (b.minPrice === null) return -1
			return a.minPrice - b.minPrice
		})
	}
	
	// Otherwise, return only airports with flights
	const result: CountryAirportInfo[] = Array.from(airportsMap.entries())
		.map(([iataCode, minPrice]) => ({
			iataCode,
			minPrice,
		}))
		.sort((a, b) => a.minPrice! - b.minPrice!)
	
	return result
}
