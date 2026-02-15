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

export interface LexicalEditorState {
	root: {
		type: string;
		children: Array<{
			type: string;
			version: number;
			[key: string]: unknown;
		}>;
		direction: 'ltr' | 'rtl' | null;
		format: 'left' | 'start' | 'center' | 'right' | 'end' | 'justify' | '';
		indent: number;
		version: number;
	};
	[key: string]: unknown;
}

export interface AirlineLexicalBlock {
	content?: LexicalEditorState | null;
}

export interface AirlinePageStaticData {
	name?: string;
	iataCode?: string;
	slug?: string;
	isLowcost?: boolean;
	icaoCode?: string;
	facts?: unknown;
	airlineLuggageRules?: AirlineLexicalBlock | null;
	airlineDetails?: AirlineLexicalBlock | null;
	airlineLuggageRulesHtml?: string;
	airlineDetailsHtml?: string;
}

export interface AirlinePageData {
	meta: AirlineMetaInfo | null;
	airlinePageData: AirlinePageStaticData | null;
	pageGlobalData: Record<string, unknown> | null;
	flights: AirlineEndpointFlight[];
	popularRoutes: AirlinePopularRoute[];
	cities: AirlineDestinationItem[];
	countries: AirlineDestinationItem[];
	airports: AirlineDestinationItem[];
}

export interface AirlinePageApiErrorPayload {
	code: string;
	message: string;
	statusCode: number;
}

export type AirlinePageApiResponse =
	| {
			success: true;
			meta: AirlineMetaInfo;
			data: AirlinePageData;
	  }
	| {
			success: false;
			meta: Record<string, unknown>;
			error: AirlinePageApiErrorPayload;
			data: AirlinePageData;
	  };
