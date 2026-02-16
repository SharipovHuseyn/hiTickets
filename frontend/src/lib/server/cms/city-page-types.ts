import type { AirlineInfo } from '$lib';
import type { EnrichedEntity, EnrichedFlightTicket, NormalizedDirection } from './flights-types';
import type { Config, SiteGlobal } from './payload-types';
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
	pageData: Config['collections']['cities'];
	pageGlobalData: Config['globals']['cities-flights-page'];
	directFlightsToCity: EnrichedEntity[];
	airports: EnrichedEntity[];
	flights: EnrichedFlightTicket[] | null;
	aggregatedFlightsByDayOfWeek: AggregatedFlight[] | null;
	airlines: EnrichedEntity[] | null;
	calendar: CalendarPrices | null;
}
