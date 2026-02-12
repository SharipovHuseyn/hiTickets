import type { Component } from 'svelte';

export type Currency = {
	name: string;
	code: string;
	Icon: Component;
	symbol: string;
};

export type Locale = {
	name: string;
	code: 'ru' | 'en';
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
	code: string;
	name: string | null;
	flightCount: number;
}

export interface ShortestRoute {
	duration: number;
	airline: {
		code: string;
		name: string | null;
	};
	origin: {
		code: string;
		name: string | null;
	};
	destination: {
		code: string;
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
