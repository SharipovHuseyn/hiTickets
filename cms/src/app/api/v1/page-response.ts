import { NextResponse } from 'next/server';

interface PageSuccessResponseOptions {
	meta: Record<string, any>;
	ttlSeconds: number;
	vary?: string;
}

export function pageSuccessResponse<T>(
	data: T,
	options: PageSuccessResponseOptions,
): NextResponse {
	const headers: Record<string, string> = {
		'Cache-Control': `public, s-maxage=${options.ttlSeconds}, stale-while-revalidate=${options.ttlSeconds * 2}`,
		'X-Cache-Status': options.meta.cacheStatus || 'unknown',
	};

	if (options.vary) {
		headers['Vary'] = options.vary;
	}

	return NextResponse.json(
		{
			success: true,
			meta: options.meta,
			data,
		},
		{
			headers,
		},
	);
}