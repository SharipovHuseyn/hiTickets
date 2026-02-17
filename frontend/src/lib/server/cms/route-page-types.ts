import type { EnrichedEntity, EnrichedFlightTicket } from './flights-types';
import type { CalendarPrices } from '$lib/types/tickets-calendar';
import type { Config } from './payload-types';

export interface RouteFacts {
	avgFlightTime: number | null;
	distance: number | null;
	timeDifference: number | null;
	flightsPerWeek: number;
	minPrice: number | null;
	avgPrice: number | null;
	earliestDeparture: string | null;
	latestDeparture: string | null;
}

export interface RouteAirport extends EnrichedEntity {
	distanceToCityCenter?: number | null;
	city?: {
		name: string;
		iataCode: string;
		slug: string;
	};
}

export interface RoutePageMeta {
	locale: string;
	currency: string;
	origin: {
		iataCode: string;
		name: string;
		slug: string;
	};
	destination: {
		iataCode: string;
		name: string;
		slug: string;
	};
	cacheStatus: string;
}

export interface RoutePageData {
	pageData: null;
	pageGlobalData: Config['globals']['flights-route-details-page'] | null;
	calendar: CalendarPrices;
	flights: EnrichedFlightTicket[];
	facts: RouteFacts;
	airlines: EnrichedEntity[];
	airports: RouteAirport[];
	popularRoutes: EnrichedEntity[];
}

export interface RoutePageResponse {
	meta: RoutePageMeta;
	data: RoutePageData;
}
