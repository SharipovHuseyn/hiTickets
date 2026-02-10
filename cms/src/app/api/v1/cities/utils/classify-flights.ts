// cms/src/app/api/v1/cities/utils/classify-flights.ts

import type { EnrichedFlight } from '@/integrations/travelpayouts/enrichment'
import type { ClassifiedFlights } from '../types'

/**
 * Classify flights into categories: nearest dates, cheapest, direct
 * 
 * @param flights - Enriched flights
 * @returns Classified flights object
 */
export function classifyFlights(flights: EnrichedFlight[]): ClassifiedFlights {
	const now = new Date()

	// Filter direct flights
	const direct = flights.filter((f) => f.transfers === 0)

	// Sort by departure date (nearest first)
	const sortedByDate = [...flights].sort((a, b) => {
		const dateA = new Date(a.departDate).getTime()
		const dateB = new Date(b.departDate).getTime()
		return dateA - dateB
	})

	// Filter flights with departure date >= today
	const nearestDates = sortedByDate.filter((f) => {
		const departDate = new Date(f.departDate)
		return departDate >= now
	})

	// Sort by price (cheapest first)
	const cheapest = [...flights].sort((a, b) => a.price - b.price)

	return {
		nearestDates: nearestDates.slice(0, 10), // Top 10 nearest
		cheapest: cheapest.slice(0, 10), // Top 10 cheapest
		direct: direct.slice(0, 10), // Top 10 direct
	}
}
