import { NextResponse } from 'next/server';

interface PageSuccessResponseOptions {
	ttlSeconds: number;
	cacheStatus: string;
	vary?: string;
}

export function pageSuccessResponse<T>(
	data: T,
	options: PageSuccessResponseOptions,
): NextResponse {
	const headers: Record<string, string> = {
		'Cache-Control': `public, s-maxage=${options.ttlSeconds}, stale-while-revalidate=${options.ttlSeconds * 2}`,
		'X-Cache-Status': options.cacheStatus,
	};

	if (options.vary) {
		headers['Vary'] = options.vary;
	}

	return NextResponse.json(
		{
			success: true,
			data,
		},
		{
			headers,
		},
	);
}