// cms/src/app/api/v1/countries/utils/aggregate-airports.ts

import type { EnrichedFlight } from '@/integrations/travelpayouts/enrichment'
import type { CountryAirportInfo } from '../types'

/**
 * Aggregate airports in the country with minimum price
 * 
 * @param flights - Enriched flights array
 * @param countryAirports - List of all airports in the country from CMS (optional)
 * @returns Array of airports with prices (null if no flights)
 */
export function aggregateAirports(
	flights: EnrichedFlight[],
	countryAirports?: Array<{ iataCode: string; name: string }>
): CountryAirportInfo[] {
	// Group flights by destination airport
	const airportsMap = new Map<string, { name: string, minPrice: number }>()
	
	for (const flight of flights) {
		const airportCode = flight.destination_airport
		const airportName = flight.destination_airport_name || airportCode
		
		if (!airportCode) continue
		
		const existing = airportsMap.get(airportCode)
		
		if (!existing || flight.price < existing.minPrice) {
			airportsMap.set(airportCode, {
				name: airportName,
				minPrice: flight.price,
			})
		}
	}
	
	// If country airports list provided, include airports without flights (null price)
	if (countryAirports && countryAirports.length > 0) {
		const result: CountryAirportInfo[] = []
		
		for (const airport of countryAirports) {
			const flightData = airportsMap.get(airport.iataCode)
			
			result.push({
				name: airport.name,
				iataCode: airport.iataCode,
				minPrice: flightData ? flightData.minPrice : null,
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
		.map(([iataCode, data]) => ({
			name: data.name,
			iataCode,
			minPrice: data.minPrice,
		}))
		.sort((a, b) => a.minPrice! - b.minPrice!)
	
	return result
}
