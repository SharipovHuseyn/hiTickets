// cms/src/app/api/v1/cities/types.ts

import type { EnrichedFlight } from '@/integrations/travelpayouts/enrichment'

/**
 * Факты о городе (универсальные, без зависимости от locale/currency)
 */
export interface CityFacts {
	directFlightsToCity: number
	citiesToCity: number
	airportsCount: number
	lastUpdated: string // ISO date
}

/**
 * Город с минимальной ценой для списка прямых рейсов
 */
export interface DirectFlightCity {
	cityName: string
	iataCode: string
	minPrice: number
}

/**
 * Аэропорт с минимальной ценой
 */
export interface AirportInfo {
	name: string
	iataCode: string
	minPrice: number
}

/**
 * Вторичные данные (зависят от locale + currency)
 */
export interface SecondaryData {
	directFlightsToCity: DirectFlightCity[]
	airports: AirportInfo[]
}

/**
 * Рейс с агрегированными датами (группировка по origin-destination-price)
 */
export interface AggregatedFlight {
	origin: {
		code: string
		name: string | null
	}
	departTime?: string
	originAirport?: {
		code: string
		name: string | null
	}
	destination: {
		code: string
		name: string | null
	}
	arrivalTime?: string
	destinationAirport?: {
		code: string
		name: string | null
	}
	airline?: {
		code: string
		name: string | null
	}
	price: number
	currency: string
	days: string[] // Массив локализованных дней недели
	link: string
}

/**
 * Классифицированные рейсы
 */
export interface ClassifiedFlights {
	nearestDates: EnrichedFlight[]
	cheapest: EnrichedFlight[]
	direct: EnrichedFlight[]
}

/**
 * Календарь со средними ценами по дням недели
 */
export interface WeekdayCalendar {
	dayOfWeek: string // Локализованное название дня
	avgPrice: number
	count: number
}

/**
 * Полный ответ endpoint /api/v1/cities/[code]
 */
export interface CityPageResponse {
	// Статические данные (CMS)
	city: {
		name: string
		iataCode: string
		slug: string
		countryCode: string
		coordinates?: {
			lat: number
			lon: number
		}
	}

	// Факты (Redis L1 30d, MongoDB L2)
	facts: CityFacts

	// Вторичные данные (Redis 14d)
	secondary: SecondaryData

	// Рейсы (Redis 24h)
	flights: {
		classified: ClassifiedFlights
		aggregatedByWeekday: AggregatedFlight[]
	}

	// Календарь (Redis 24h)
	calendar: WeekdayCalendar[]

	// Метаданные
	meta: {
		origin: string
		isExplicitOrigin: boolean
		currency: string
		locale: string
		generatedAt: string
	}
}
