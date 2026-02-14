import type { NextResponse } from 'next/server';
import { getValidCurrencies, isValidCurrency } from './currencies';
import { errorResponse } from './travelpayouts/utils';

interface ParsePageRequestOptions {
	defaultOrigin?: string;
	defaultLocale?: string;
	defaultCurrency?: string;
}

export interface PageRequestParams {
	origin?: string;
	locale: string;
	currency: string;
	validLocales: string[];
	validCurrencies: string[];
}

export interface ParsePageRequestResult {
	params?: PageRequestParams;
	error?: NextResponse;
}

export function getValidLocales(payloadConfig: any): string[] {
	return payloadConfig.localization
		? payloadConfig.localization.locales.map((loc: { code: string } | string) =>
				typeof loc === 'string' ? loc : loc.code,
		  )
		: ['ru'];
}

export function parseAndValidatePageRequest(
	searchParams: URLSearchParams,
	payloadConfig: any,
	options: ParsePageRequestOptions = {},
): ParsePageRequestResult {
	const locale = searchParams.get('locale')?.toLowerCase() || options.defaultLocale || 'ru';
	const currency = searchParams.get('currency')?.toUpperCase() || options.defaultCurrency || 'RUB';
	const originParam = searchParams.get('origin')?.toUpperCase();
	const origin = originParam || options.defaultOrigin;

	const validLocales = getValidLocales(payloadConfig);
	const validCurrencies = getValidCurrencies();

	if (!validLocales.includes(locale)) {
		return {
			error: errorResponse('INVALID_PARAMS', `Invalid locale. Allowed: ${validLocales.join(', ')}`, 400),
		};
	}

	if (!isValidCurrency(currency)) {
		return {
			error: errorResponse('INVALID_PARAMS', `Invalid currency. Allowed: ${validCurrencies.join(', ')}`, 400),
		};
	}

	return {
		params: {
			origin,
			locale,
			currency,
			validLocales,
			validCurrencies,
		},
	};
}