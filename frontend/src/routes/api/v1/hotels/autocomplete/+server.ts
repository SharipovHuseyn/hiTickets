// frontend/src/routes/api/v1/hotels/autocomplete/+server.ts

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

/**
 * POST /api/v1/hotels/autocomplete
 *
 * Proxies ETG multicomplete requests to the CMS.
 * Body: { query: string, language?: string }
 */
export const POST: RequestHandler = async ({ request, fetch: serverFetch }) => {
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		console.warn('[hotels/autocomplete proxy] invalid JSON body');
		return json(
			{ success: false, error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON' } },
			{ status: 400 }
		);
	}

	const { query, language } = (body ?? {}) as Record<string, unknown>;
	console.log(`[hotels/autocomplete proxy] query="${query}", language="${language ?? 'ru'}"`);

	const cmsBaseUrl =
		process.env.CMS_URL || 'http://localhost:3000';
	const cmsUrl = `${cmsBaseUrl}/api/v1/hotels/autocomplete`;

	try {
		const response = await serverFetch(cmsUrl, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ query, language: language ?? 'ru' })
		});

		const data = await response.json();
		console.log(
			`[hotels/autocomplete proxy] CMS responded ${response.status}, ` +
				`hotels=${data?.data?.hotels?.length ?? 0}, regions=${data?.data?.regions?.length ?? 0}`
		);

		return json(data, {
			status: response.status,
			headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' }
		});
	} catch (error) {
		console.error('[hotels/autocomplete proxy] fetch error:', error);
		return json(
			{
				success: false,
				error: {
					code: 'PROXY_ERROR',
					message: error instanceof Error ? error.message : 'Proxy error'
				}
			},
			{ status: 502 }
		);
	}
};
