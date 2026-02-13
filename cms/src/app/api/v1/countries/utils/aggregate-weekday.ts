// cms/src/app/api/v1/countries/utils/aggregate-weekday.ts

import type { EnrichedFlight } from '@/integrations/travelpayouts/enrichment'
import type { AggregatedFlightByWeekday } from '../types'
import { translateWeekday } from '../../cities/utils/translate-weekdays'

/**
 * Aggregate flights by day of week for country page
 * Groups flights by origin-destination-time-airline and collects weekdays
 * 
 * @param flights - Enriched flights (already have names)
 * @param locale - Locale for weekday translation
 * @returns Array of aggregated flights with days array
 */
export function aggregateByWeekday(
	flights: EnrichedFlight[],
	locale: string,
): AggregatedFlightByWeekday[] {
	// Map: "origin-destination-time-airline" -> flight data + days set + minPrice
	const grouped = new Map<
		string,
		{
			origin: string
			destination: string
			airline: string
			airlineName?: string
			departureTime?: string
			arrivalTime?: string
			currency: string
			days: Set<number>
			minPrice: number
		}
	>()

	for (const flight of flights) {
		// Create key from route components (origin, destination, departure time, airline)
		const departureTime = flight.departDate ? new Date(flight.departDate).toISOString().slice(11, 16) : undefined
		const arrivalTime = flight.arrivalDate ? new Date(flight.arrivalDate).toISOString().slice(11, 16) : undefined
		const airline = flight.airline?.iataCode || ''
		
		const key = `${flight.origin.iataCode}-${flight.destination.iataCode}-${departureTime}-${airline}`

		const existing = grouped.get(key)

		if (!existing) {
			grouped.set(key, {
				origin: flight.origin.iataCode,
				destination: flight.destination.iataCode,
				airline,
				airlineName: flight.airline?.name || undefined,
				departureTime,
				arrivalTime,
				currency: flight.currency,
				days: new Set(),
				minPrice: flight.price,
			})
		} else {
			// Update minimum price
			if (flight.price < existing.minPrice) {
				existing.minPrice = flight.price
			}
		}

		// Add day of week (0 = Sunday, 6 = Saturday)
		const departDate = new Date(flight.departDate)
		const dayOfWeek = departDate.getDay()
		grouped.get(key)!.days.add(dayOfWeek)
	}

	// Convert to array and translate days
	const result: AggregatedFlightByWeekday[] = Array.from(grouped.values()).map((data) => ({
		route: `${data.origin} → ${data.destination}`,
		airline: data.airline,
		airlineName: data.airlineName,
		departureTime: data.departureTime,
		arrivalTime: data.arrivalTime,
		days: Array.from(data.days)
			.sort((a, b) => a - b)
			.map((day) => translateWeekday(day, locale)),
		minPrice: data.minPrice,
		currency: data.currency,
	}))

	// Sort by price
	return result.sort((a, b) => a.minPrice - b.minPrice)
}
