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
 * (Hybrid Enrichment: только IATA коды, названия в _refs)
 */
export interface DirectFlightCountry {
	iataCode: string
	minPrice: number
}

/**
 * Аэропорт страны с минимальной ценой
 * (Hybrid Enrichment: только IATA коды, названия в _refs)
 */
export interface CountryAirportInfo {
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
 * Справочные данные для Hybrid Enrichment (клиентский enrichment)
 * Содержит названия на запрошенном locale
 */
export interface CountryPageRefs {
	countries: Record<string, string> // isoCode -> name
	cities: Record<string, string>    // iataCode -> name
	airports: Record<string, string>  // iataCode -> name
	airlines: Record<string, string>  // iataCode -> name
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
	}
	_refs: CountryPageRefs // Справочные данные для клиентского enrichment
}
