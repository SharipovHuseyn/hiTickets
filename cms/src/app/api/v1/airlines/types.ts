// cms/src/app/api/v1/airlines/types.ts

/**
 * Route data with min price and flight count
 */
export interface PopularRoute {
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

/**
 * City reference with price
 */
export interface CityWithPrice {
	iataCode: string;
	slug: string;
	name: string;
	minPrice: number;
}

/**
 * Country reference with price
 */
export interface CountryWithPrice {
	iataCode: string;
	slug: string;
	name: string;
	minPrice: number;
}

/**
 * Airport reference with price
 */
export interface AirportWithPrice {
	iataCode: string;
	slug: string;
	name: string;
	minPrice: number;
}

/**
 * Airline static data (from CMS)
 */
export interface AirlineStaticData {
	name: string;
	iataCode: string;
	slug: string;
	isLowcost: boolean;
}
