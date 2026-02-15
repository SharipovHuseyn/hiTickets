// cms/src/app/api/v1/page-error-response.ts

import { NextResponse } from 'next/server';

/**
 * Коды ошибок для page endpoints
 */
export type PageErrorCode =
	| 'INVALID_PARAMETER'
	| 'INVALID_LOCALE'
	| 'INVALID_CURRENCY'
	| 'NOT_FOUND'
	| 'CITY_NOT_FOUND'
	| 'COUNTRY_NOT_FOUND'
	| 'AIRLINE_NOT_FOUND'
	| 'AIRPORT_NOT_FOUND'
	| 'INTERNAL_ERROR'
	| 'UPSTREAM_ERROR'
	| 'SERVICE_UNAVAILABLE';

/**
 * Опции для формирования error response
 */
export interface PageErrorResponseOptions<T> {
	code: PageErrorCode;
	message: string;
	statusCode: number;
	meta: Record<string, any>;
	emptyDataStructure: T; // Пустая структура data согласно типу endpoint
}

/**
 * Формирование унифицированного error response с пустой структурой data
 *
 * @template T - Тип данных endpoint (будет заполнен пустыми значениями)
 * @param options - Опции для формирования ошибки
 * @returns NextResponse с унифицированной структурой ошибки
 *
 * @example
 * return pageErrorResponse({
 *   code: 'CITY_NOT_FOUND',
 *   message: `City ${cityCode} not found`,
 *   statusCode: 404,
 *   meta: { locale, currency },
 *   emptyDataStructure: {
 *     pageData: null,
 *     pageGlobalData: null,
 *     facts: null,
 *     directFlightsToCity: [],
 *     airports: [],
 *     flights: [],
 *     airlines: [],
 *     calendar: null
 *   }
 * });
 */
export function pageErrorResponse<T>(options: PageErrorResponseOptions<T>): NextResponse {
	return NextResponse.json(
		{
			success: false,
			meta: options.meta,
			error: {
				code: options.code,
				message: options.message,
				statusCode: options.statusCode,
			},
			data: options.emptyDataStructure,
		},
		{ status: options.statusCode },
	);
}
