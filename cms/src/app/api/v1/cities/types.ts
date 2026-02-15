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
 * Город с минимальной ценой для списка прямых рейсов (ENRICHED)
 */
export interface DirectFlightCity {
	iataCode: string
	name: string
	slug: string
	minPrice: number
}

/**
 * Аэропорт с минимальной ценой (ENRICHED)
 */
export interface AirportWithPrice {
	iataCode: string
	name: string
	slug: string
	minPrice: number | null
}

/**
 * Данные авиакомпании (RAW - только код)
 */
export interface AirlineData {
	iataCode: string
}

/**
 * Справочные данные для client-side enrichment
 */
export interface RefsData {
	cities: Record<string, string>
	airports: Record<string, string>
	airlines: Record<string, string>
}

/**
 * Вторичные данные (зависят от locale + currency, ENRICHED)
 */
export interface SecondaryData {
	directFlightsToCity: DirectFlightCity[]
	airports: AirportWithPrice[]
}

/**
 * Рейс с агрегированными датами (группировка по origin-destination-price)
 */
export interface AggregatedFlight {
	origin: {
		iataCode: string
		name: string | null
	}
	departTime?: string
	originAirport?: {
		iataCode: string
		name: string | null
	}
	destination: {
		iataCode: string
		name: string | null
	}
	arrivalTime?: string
	destinationAirport?: {
		iataCode: string
		name: string | null
	}
	airline?: {
		iataCode: string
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
