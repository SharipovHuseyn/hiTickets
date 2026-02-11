// cms/src/app/api/v1/countries/utils/aggregate-calendar.ts

/**
 * Aggregate multiple calendar results into one
 * For each date, selects the flight with minimum price
 * 
 * @param calendars - Array of calendar results from different airports
 * @returns Aggregated calendar with minimum prices per date
 */
export function aggregateCalendar(calendars: any[]): {
	data: any[]
	stats: {
		minPrice: number | null
		maxPrice: number | null
		avgPrice: number | null
		daysWithPrices: number
		groupBy: string
	}
} {
	// Map: date -> best price flight
	const dateMap = new Map<string, any>()
	
	for (const calendar of calendars) {
		if (!calendar.success || !calendar.data) continue
		
		for (const item of calendar.data) {
			const date = item.date || item.departure_at
			
			if (!date || !item.price) continue
			
			const existing = dateMap.get(date)
			
			if (!existing || item.price < existing.price) {
				dateMap.set(date, {
					...item,
					date,
				})
			}
		}
	}
	
	// Convert to array and calculate stats
	const data = Array.from(dateMap.values()).sort((a, b) => 
		new Date(a.date).getTime() - new Date(b.date).getTime()
	)
	
	if (data.length === 0) {
		return {
			data: [],
			stats: {
				minPrice: null,
				maxPrice: null,
				avgPrice: null,
				daysWithPrices: 0,
				groupBy: 'departure_at',
			},
		}
	}
	
	const prices = data.map(d => d.price).filter(p => p > 0)
	const minPrice = Math.min(...prices)
	const maxPrice = Math.max(...prices)
	const avgPrice = prices.reduce((sum, p) => sum + p, 0) / prices.length
	
	return {
		data,
		stats: {
			minPrice,
			maxPrice,
			avgPrice: Math.round(avgPrice),
			daysWithPrices: data.length,
			groupBy: 'departure_at',
		},
	}
}
