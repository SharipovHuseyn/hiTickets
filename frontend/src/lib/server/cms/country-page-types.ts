// frontend/src/lib/server/cms/country-page-types.ts
// Типы для unified endpoint /api/v1/countries/[code]/page
import type { Config } from '../cms/payload-types';
import type { EnrichedEntity, EnrichedFlightTicket } from './flights-types';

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
	isoCode: string;
	name: string;
	slug: string;
	minPrice: number;
}

/**
 * Аэропорт страны с минимальной ценой
 * (Hybrid Enrichment: только IATA коды, названия в _refs)
 */
export interface CountryAirportInfo {
	iataCode: string;
	name: string;
	slug: string;
	minPrice: number | null; // null если рейсов нет
}

/**
 * Данные авиакомпании
 */
export interface AirlineInfo {
	iataCode: string;
	name: string;
	slug: string;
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
	pageData: Config['collections']['countries']; // Countries collection
	pageGlobalData: Config['globals']['countries-flights-page']; // CountriesFlightsPage global
	directFlightsToCountry: EnrichedEntity[];
	airports: CountryAirportInfo[];
	flights: EnrichedFlightTicket[];
	airlines: AirlineInfo[];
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
	_refs?: CountryPageRefs; // Справочные данные для клиентского enrichment
}
