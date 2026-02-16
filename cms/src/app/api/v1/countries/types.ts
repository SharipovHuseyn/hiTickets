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
 * (Server-Side Enrichment: полные объекты с названиями и slug)
 */
export interface DirectFlightCountry {
	isoCode: string
	name: string
	slug: string
	minPrice: number
}

/**
 * Аэропорт страны с минимальной ценой
 * (Server-Side Enrichment: полные объекты с названиями и slug)
 */
export interface CountryAirportInfo {
	iataCode: string
	name: string
	slug: string
	minPrice: number | null // null если рейсов нет
}

/**
 * Данные авиакомпании (Server-Side Enriched)
 */
export interface AirlineInfo {
	iataCode: string
	name: string
	slug: string
}

/**
 * Справочные данные для enrichment
 */
export interface CountryPageRefs {
	countries: Record<string, string>
	cities: Record<string, string>
	airports: Record<string, string>
	airlines: Record<string, string>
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
		origin?: string
	}
}
