// frontend/src/lib/server/cms/country-page-types.ts
// Типы для unified endpoint /api/v1/countries/[code]/page

import type { NormalizedFlight } from './flights-types';

/**
 * Факты о стране (универсальные, без зависимости от locale/currency)
 */
export interface CountryFacts {
	directFlightsCount: number;
	airlinesCount: number;
	airportsCount: number;
	lastUpdated: string; // ISO date
}

/**
 * Страна с минимальной ценой для списка прямых рейсов
 * (Hybrid Enrichment: только IATA коды, названия в _refs)
 */
export interface DirectFlightCountry {
	iataCode: string;
	minPrice: number;
}

/**
 * Аэропорт страны с минимальной ценой
 * (Hybrid Enrichment: только IATA коды, названия в _refs)
 */
export interface CountryAirportInfo {
	iataCode: string;
	minPrice: number | null; // null если рейсов нет
}

/**
 * Данные авиакомпании
 */
export interface AirlineInfo {
	iataCode: string;
	name: string;
}

/**
 * Справочные данные для Hybrid Enrichment (клиентский enrichment)
 * Содержит названия на запрошенном locale
 */
export interface CountryPageRefs {
	countries: Record<string, string>; // isoCode -> name
	cities: Record<string, string>; // iataCode -> name
	airports: Record<string, string>; // iataCode -> name
	airlines: Record<string, string>; // iataCode -> name
}

/**
 * Полный ответ endpoint /api/v1/countries/[code]/page
 */
export interface CountryPageResponse {
	meta: {
		locale: string;
		currency: string;
		cacheStatus: string;
	};
	pageData: any; // Countries collection
	pageGlobalData: any; // CountriesFlightsPage global
	facts: CountryFacts;
	directFlightsToCountry: DirectFlightCountry[];
	airports: CountryAirportInfo[];
	flights: NormalizedFlight[]; // RAW flights (IATA codes, not enriched)
	airlines: AirlineInfo[]; // Empty array from backend, extracted on frontend
	calendar: {
		data: any[];
		stats: {
			minPrice: number | null;
			maxPrice: number | null;
			avgPrice: number | null;
			daysWithPrices: number;
			groupBy: string;
		};
	};
	userGeo: {
		success: boolean;
		origin?: string;
		message?: string;
	};
	_refs: CountryPageRefs; // Справочные данные для клиентского enrichment
}
