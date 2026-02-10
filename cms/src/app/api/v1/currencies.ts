// cms/src/app/api/v1/currencies.ts

/**
 * Currency data used across API endpoints
 * Based on supported currencies for travel booking in CIS+ region
 */

export interface CurrencyData {
	name: string;
	code: string;
	symbol: string;
}

export const currencyData: CurrencyData[] = [
	{ name: 'Российский рубль', code: 'RUB', symbol: '₽' },
	{ name: 'Армянский драм', code: 'AMD', symbol: '֏' },
	{ name: 'Азербайджанский манат', code: 'AZN', symbol: '₼' },
	{ name: 'Киргизский сом', code: 'KGS', symbol: 'с' },
	{ name: 'Казахстанский тенге', code: 'KZT', symbol: '₸' },
	{ name: 'Белорусский рубль', code: 'BYN', symbol: 'Br' },
	{ name: 'Украинская гривна', code: 'UAH', symbol: '₴' },
	{ name: 'Узбекский сом', code: 'UZS', symbol: 'с' },
	{ name: 'Турецкая лира', code: 'TRY', symbol: '₺' },
];

/**
 * Get array of valid currency codes
 */
export const getValidCurrencies = (): string[] => {
	return currencyData.map((c) => c.code);
};

/**
 * Check if currency code is valid
 */
export const isValidCurrency = (code: string): boolean => {
	return currencyData.some((c) => c.code === code.toUpperCase());
};

/**
 * Get currency data by code
 */
export const getCurrencyByCode = (code: string): CurrencyData | undefined => {
	return currencyData.find((c) => c.code === code.toUpperCase());
};
