import { NextResponse } from 'next/server';

export function cachedJsonResponse(
	body: unknown,
	ttlSeconds: number,
	extraHeaders: Record<string, string> = {},
): NextResponse {
	return NextResponse.json(body, {
		headers: {
			'Cache-Control': `public, s-maxage=${ttlSeconds}, stale-while-revalidate=${ttlSeconds * 2}`,
			...extraHeaders,
		},
	});
}
