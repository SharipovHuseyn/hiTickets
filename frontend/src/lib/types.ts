import type { Component } from 'svelte';
import type { CmsLocale } from '$lib/server/cms/locale-types';

export type Currency = {
	name: string;
	code: string;
	Icon: Component;
	symbol: string;
};

export type Locale = {
	name: string;
	code: CmsLocale;
};

export interface DirectRoute {
	airportCode: string;
	airportName: string | null;
	cityName: string | null;
	cityCode: string | null;
	minPrice: number;
}

export interface AirlineInfo {
	iataCode: string;
	name: string | null;
}

export interface AirportPrice {
	airportCode: string;
	airportName: string | null;
	minPrice: number;
}

export interface TopAirline {
	iataCode: string;
	name: string | null;
	flightCount: number;
}

export interface ShortestRoute {
	duration: number;
	airline: {
		iataCode: string;
		name: string | null;
	};
	origin: {
		iataCode: string;
		name: string | null;
	};
	destination: {
		iataCode: string;
		name: string | null;
	};
}

export type FlightSearchMode = 'upcoming' | 'cheapest' | 'direct';

export interface UserGeo {
	iataCode: string;
	city: string | null;
	country: string | null;
}

export interface UserPrefs {
	currency: string;
	locale: string;
}
