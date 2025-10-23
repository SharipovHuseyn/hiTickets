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
import type { Currency } from './types';

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

// ----- CURRENCY DATA -----

export const currencyData: Currency[] = [
	{ name: 'Российский рубль', code: 'RUB', Icon: IconRUB },
	{ name: 'Армянский драм', code: 'AMD', Icon: IconAMD },
	{ name: 'Азербайджанский манат', code: 'AZN', Icon: IconAZN },
	{ name: 'Киргизский сом', code: 'KGS', Icon: IconKGS },
	{ name: 'Казахстанский тенге', code: 'KZT', Icon: IconKZT },
	{ name: 'Белорусский рубль', code: 'BYN', Icon: IconBYN },
	{ name: 'Украинская гривна', code: 'UAH', Icon: IconUAH },
	{ name: 'Узбекский сом', code: 'UZS', Icon: IconUZS },
	{ name: 'Турецкая лира', code: 'TRY', Icon: IconTRY }
];

// ----- LOCAL STORAGE -----

export const initialCurrency: Currency = { name: 'Российский рубль', code: 'RUB', Icon: IconRUB };

const storagePrefix = '@hitickets';
export const localStorageKeys = {
	currency: storagePrefix + '/active-currency'
};
