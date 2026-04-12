import type { PageApiResponse } from './types/api-response';
import type { LexicalBlock } from '../../utils/lexical-types';
import type { EnrichedFlightTicket } from './flights-types';

export interface AirlineMetaInfo {
	locale: string;
	currency: string;
	origin: string;
	airline: {
		iataCode: string;
		name: string;
		slug: string;
	};
	cacheStatus: string;
}

export interface AirlineDestinationItem {
	iataCode: string;
	slug: string;
	name: string;
	minPrice: number;
}

export interface AirlinePopularRoute {
	origin: {
		iataCode: string;
		name: string;
	};
	destination: {
		iataCode: string;
		name: string;
	};
	minPrice: number;
	currency: string;
	flightsCount: number;
}

export interface AirlineEndpointFlight {
	id?: string;
	price: number;
	currency: string;
	transfers: number;
	departDate?: string;
	returnDate?: string | null;
	origin?: {
		iataCode: string;
		name: string | null;
	};
	destination?: {
		iataCode: string;
		name: string | null;
	};
	originAirport?: {
		iataCode: string;
		name: string | null;
	};
	destinationAirport?: {
		iataCode: string;
		name: string | null;
	};
	airline?: {
		iataCode: string;
		name: string | null;
		slug: string | null;
	};
}

export interface AirlinePageStaticData {
	name?: string;
	iataCode?: string;
	slug?: string;
	isLowcost?: boolean;
	icaoCode?: string;
	facts?: unknown;
	airlineContact?: {
		website?: string | null;
		phone?: string | null;
		address?: string | null;
		fleet?: string | null;
	};
	airlineLuggageRules?: LexicalBlock | null;
	airlineDetails?: LexicalBlock | null;
	airlineLuggageRulesHtml?: string;
	airlineDetailsHtml?: string;
}

export interface AirlinePageData {
	meta: AirlineMetaInfo | null;
	pageData: AirlinePageStaticData | null;
	pageGlobalData: Record<string, unknown> | null;
	flights: EnrichedFlightTicket[];
	popularRoutes: AirlinePopularRoute[];
	cities: AirlineDestinationItem[];
	countries: AirlineDestinationItem[];
	airports: AirlineDestinationItem[];
}

export type AirlinePageApiResponse = PageApiResponse<AirlineMetaInfo, AirlinePageData>;
