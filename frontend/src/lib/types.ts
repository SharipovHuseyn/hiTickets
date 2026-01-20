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
