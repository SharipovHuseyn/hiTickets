import type { NextResponse } from 'next/server';
import { getValidCurrencies, isValidCurrency } from './currencies';
import { errorResponse } from './travelpayouts/utils';
import {
	CmsLocale,
	getValidLocales as getValidLocalesFromConfig,
	resolveLocale,
} from './locale-utils';

interface ParsePageRequestOptions {
	defaultOrigin?: string;
	defaultLocale?: string;
	defaultCurrency?: string;
}

export interface PageRequestParams {
	origin?: string;
	locale: CmsLocale;
	currency: string;
}

export interface ParsePageRequestResult {
	params?: PageRequestParams;
	error?: NextResponse;
}

export function getValidLocales(payloadConfig: any): CmsLocale[] {
	return getValidLocalesFromConfig(payloadConfig);
}

export function parseAndValidatePageRequest(
	searchParams: URLSearchParams,
	payloadConfig: any,
	options: ParsePageRequestOptions = {},
): ParsePageRequestResult {
	const localeResult = resolveLocale(
		searchParams.get('locale'),
		payloadConfig,
		options.defaultLocale || 'ru',
	);
	const currency = searchParams.get('currency')?.toUpperCase() || options.defaultCurrency || 'RUB';
	const originParam = searchParams.get('origin')?.toUpperCase();
	const origin = originParam || options.defaultOrigin;

	const { locale, validLocales, invalidLocale } = localeResult;
	const validCurrencies = getValidCurrencies();

	if (invalidLocale) {
		return {
			error: errorResponse(
				'INVALID_PARAMS',
				`Invalid locale "${invalidLocale}". Allowed: ${validLocales.join(', ')}`,
				400,
			),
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
		},
	};
}