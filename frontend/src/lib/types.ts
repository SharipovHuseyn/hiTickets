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
	minPrice: number;
}

export interface AirlineInfo {
	code: string;
	name: string | null;
}

export interface AirportPrice {
	airportCode: string;
	airportName: string | null;
	minPrice: number;
}
