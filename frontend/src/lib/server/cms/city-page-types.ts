import type { AirlineInfo } from '$lib';
import type { NormalizedDirection } from './flights-types';
import type { SiteGlobal } from './payload-types';
import type { CalendarPrices } from '$lib/types/tickets-calendar';

export interface CityFacts {
	directFlightsToCity: number;
	citiesToCity: number;
	airportsCount: number;
	lastUpdated?: string;
}

export interface DirectFlightCity {
	cityName: string;
	iataCode: string;
	minPrice: number;
}

export interface CityAirportInfo {
	name: string;
	iataCode: string;
	minPrice: number | null;
}

export interface AggregatedFlight {
	origin: {
		iataCode: string;
		name: string | null;
	};
	departTime?: string;
	originAirport?: {
		iataCode: string;
		name: string | null;
	};
	destination: {
		iataCode: string;
		name: string | null;
	};
	arrivalTime?: string;
	destinationAirport?: {
		iataCode: string;
		name: string | null;
	};
	airline?: {
		iataCode: string;
		name: string | null;
	};
	price: number;
	currency: string;
	days: string[];
	link: string;
}

export interface CityPageMeta {
	locale: string;
	currency: string;
	cacheStatus: string;
	origin?: string;
	isExplicitOrigin?: boolean;
}

export interface CityPageResponse {
	meta: CityPageMeta;
	pageData: {
		name: string;
		iataCode: string;
		slug: string;
		countryCode?: string;
		coordinates?: {
			lat: number;
			lon: number;
		};
		anchors?: Array<{ name: string; url: string }>;
		seoBlock?: {
			title?: string;
			content?: string;
			imgUrl?: string;
			imgAlt?: string;
		};
	};
	pageGlobalData: SiteGlobal | null;
	facts: CityFacts;
	directFlightsToCity: DirectFlightCity[];
	airports: CityAirportInfo[];
	flights: NormalizedDirection[] | null;
	aggregatedFlightsByDayOfWeek: AggregatedFlight[] | null;
	airlines: AirlineInfo[] | null;
	calendar: CalendarPrices | null;
	userGeo: {
		success: boolean;
		message?: string;
		origin?: string;
	};
}