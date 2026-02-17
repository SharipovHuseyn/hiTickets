import { NextResponse } from 'next/server';
import { cachedJsonResponse } from './cached-json-response';

interface PageSuccessResponseOptions {
	meta: Record<string, any>;
	ttlSeconds: number;
	vary?: string;
}

export function pageSuccessResponse<T>(
	data: T,
	options: PageSuccessResponseOptions,
): NextResponse {
	const extraHeaders: Record<string, string> = {
		'X-Cache-Status': options.meta.cacheStatus || 'unknown',
	};

	if (options.vary) {
		extraHeaders['Vary'] = options.vary;
	}

	return cachedJsonResponse(
		{
			success: true,
			meta: options.meta,
			data,
		},
		options.ttlSeconds,
		extraHeaders,
	);
}