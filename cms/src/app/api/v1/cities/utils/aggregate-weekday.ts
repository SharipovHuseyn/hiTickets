// cms/src/app/api/v1/cities/utils/aggregate-weekday.ts

import type { EnrichedFlight } from '@/integrations/travelpayouts/enrichment'
import type { AggregatedFlight } from '../types'
import { translateWeekday } from './translate-weekdays'

function extractApiTime(dateTime: string | undefined): string | undefined {
	if (!dateTime) return undefined

	const source = dateTime.includes('T') ? dateTime.split('T')[1] : dateTime
	const match = source.match(/^(\d{2}:\d{2})/)

	return match?.[1]
}

/**
 * Aggregate flights by day of week
 * Groups flights by origin-destination-price and collects weekdays
 * 
 * @param flights - Enriched flights (already have names)
 * @param locale - Locale for weekday translation
 * @returns Array of aggregated flights with days array
 */
export function aggregateByWeekday(
	flights: EnrichedFlight[],
	locale: string,
): AggregatedFlight[] {
	// Map: "origin-destination-price" -> flight data + days set
	const grouped = new Map<
		string,
		{
			flight: EnrichedFlight
			days: Set<number>
		}
	>()

	for (const flight of flights) {
		const key = `${flight.origin.code}-${flight.destination.code}-${flight.price}`

		if (!grouped.has(key)) {
			grouped.set(key, {
				flight,
				days: new Set(),
			})
		}

		// Add day of week (0 = Sunday, 6 = Saturday)
		const departDate = new Date(flight.departDate)
		const dayOfWeek = departDate.getDay()
		grouped.get(key)!.days.add(dayOfWeek)
	}

	// Convert to array and translate days
	return Array.from(grouped.values()).map(({ flight, days }) => ({
		origin: {
			code: flight.origin.code,
			name: flight.origin.name,
		},
		departTime: extractApiTime(flight.departDate),
		originAirport: flight.originAirport
			? {
					code: flight.originAirport.code,
					name: flight.originAirport.name,
				}
			: undefined,
		destination: {
			code: flight.destination.code,
			name: flight.destination.name,
		},
		arrivalTime: extractApiTime(flight.arrivalDate),
		destinationAirport: flight.destinationAirport
			? {
					code: flight.destinationAirport.code,
					name: flight.destinationAirport.name,
				}
			: undefined,
		airline: flight.airline
			? {
					code: flight.airline.code,
					name: flight.airline.name,
				}
			: undefined,
		price: flight.price,
		currency: flight.currency,
		days: Array.from(days)
			.sort((a, b) => a - b)
			.map((day) => translateWeekday(day, locale)),
		link: flight.bookingUrl || '',
	}))
}
