import IconAMD from '$lib/assets/figma/flags/AM.svelte';
import IconAZN from '$lib/assets/figma/flags/AZ.svelte';
import IconBYN from '$lib/assets/figma/flags/BY.svelte';
import IconKGS from '$lib/assets/figma/flags/KG.svelte';
import IconKZT from '$lib/assets/figma/flags/KZ.svelte';
import IconRUB from '$lib/assets/figma/flags/RU.svelte';
import IconTRY from '$lib/assets/figma/flags/TR.svelte';
import IconUAH from '$lib/assets/figma/flags/UA.svelte';
import IconUZS from '$lib/assets/figma/flags/UZ.svelte';

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Currency, Locale } from './types';

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChild<T> = T extends { child?: any } ? Omit<T, 'child'> : T;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChildren<T> = T extends { children?: any } ? Omit<T, 'children'> : T;
export type WithoutChildrenOrChild<T> = WithoutChildren<WithoutChild<T>>;
export type WithElementRef<T, U extends HTMLElement = HTMLElement> = T & { ref?: U | null };

// ----- CURRENCY DATA -----

export const currencyData: Currency[] = [
	{ name: 'Российский рубль', code: 'RUB', Icon: IconRUB, symbol: '₽' },
	{ name: 'Армянский драм', code: 'AMD', Icon: IconAMD, symbol: '֏' },
	{ name: 'Азербайджанский манат', code: 'AZN', Icon: IconAZN, symbol: '₼' },
	{ name: 'Киргизский сом', code: 'KGS', Icon: IconKGS, symbol: 'с' },
	{ name: 'Казахстанский тенге', code: 'KZT', Icon: IconKZT, symbol: '₸' },
	{ name: 'Белорусский рубль', code: 'BYN', Icon: IconBYN, symbol: 'Br' },
	{ name: 'Украинская гривна', code: 'UAH', Icon: IconUAH, symbol: '₴' },
	{ name: 'Узбекский сом', code: 'UZS', Icon: IconUZS, symbol: 'с' },
	{ name: 'Турецкая лира', code: 'TRY', Icon: IconTRY, symbol: '₺' }
];

// ----- LOCAL STORAGE -----

export const initialCurrency: Currency = {
	name: 'Российский рубль',
	code: 'RUB',
	Icon: IconRUB,
	symbol: '₽'
};

// ----- LOCALE DATA -----

export const languageData: Locale[] = [
	{ name: 'Русский', code: 'ru' },
	{ name: 'English', code: 'en' }
];

export const initialLocale: Locale = { name: 'Русский', code: 'ru' };

const storagePrefix = '@hitickets';
export const localStorageKeys = {
	currency: storagePrefix + '/active-currency',
	locale: storagePrefix + '/active-locale'
};

export const MEDIA_STORAGE_URL = 'https://storage.botadmin.space/';

export function mediaUrlBuilder(prefix: string, filename: string): string {
	if (!prefix || !filename) return '';
	if (prefix.startsWith('http')) return prefix; // Already a full URL
	return new URL(prefix + '/' + filename, MEDIA_STORAGE_URL).toString();
}
