// cms/src/app/api/v1/countries/types.ts

import type { EnrichedFlight } from '@/integrations/travelpayouts/enrichment'

/**
 * Факты о стране (универсальные, без зависимости от locale/currency)
 */
export interface CountryFacts {
	directFlightsCount: number
	airlinesCount: number
	airportsCount: number
	lastUpdated: string // ISO date
}

/**
 * Страна с минимальной ценой для списка прямых рейсов
 */
export interface DirectFlightCountry {
	countryName: string
	iataCode: string
	minPrice: number
}

/**
 * Аэропорт страны с минимальной ценой
 */
export interface CountryAirportInfo {
	name: string
	iataCode: string
	minPrice: number | null // null если рейсов нет
}

/**
 * Данные авиакомпании
 */
export interface AirlineInfo {
	iataCode: string
	name: string
}

/**
 * Рейс с агрегированными датами (группировка по origin-destination-time-airline)
 */
export interface AggregatedFlightByWeekday {
	route: string // "LED → IST"
	airline: string // IATA code
	airlineName?: string
	departureTime?: string
	arrivalTime?: string
	days: string[] // Массив локализованных дней недели ["пн", "ср", "пт"]
	minPrice: number
	currency: string
}

/**
 * Полный ответ endpoint /api/v1/countries/[code]/page
 */
export interface CountryPageResponse {
	meta: {
		locale: string
		currency: string
		cacheStatus: string
	}
	pageData: any // Countries collection
	pageGlobalData: any // CountriesFlightsPage global
	facts: CountryFacts
	directFlightsToCountry: DirectFlightCountry[]
	airports: CountryAirportInfo[]
	flights: EnrichedFlight[]
	aggregatedFlightsByDayOfWeek: AggregatedFlightByWeekday[]
	airlines: AirlineInfo[]
	calendar: {
		data: any[]
		stats: {
			minPrice: number | null
			maxPrice: number | null
			avgPrice: number | null
			daysWithPrices: number
			groupBy: string
		}
	}
	userGeo: {
		success: boolean
		message?: string
	}
}
