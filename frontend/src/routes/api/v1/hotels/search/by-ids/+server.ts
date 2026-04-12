import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

/**
 * POST /api/v1/hotels/search/by-ids
 *
 * Proxies hotel-by-ids search requests to the CMS API.
 * The frontend HotelApiClient POSTs here when searching for a specific hotel;
 * this route forwards the body to the CMS and returns the response as-is.
 */
export const POST: RequestHandler = async ({ request, fetch: serverFetch }) => {
	try {
		const body = await request.json();
		const cmsBaseUrl = process.env.CMS_URL || 'http://localhost:3000';
		const cmsUrl = `${cmsBaseUrl}/api/v1/hotels/search/by-ids`;

		const response = await serverFetch(cmsUrl, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(body)
		});

		const data = await response.json();

		return json(data, {
			status: response.status,
			headers: {
				'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=1800'
			}
		});
	} catch (error) {
		console.error('[hotels/search/by-ids] Proxy error:', error);
		return json(
			{
				success: false,
				error: {
					message: error instanceof Error ? error.message : 'Proxy error'
				}
			},
			{ status: 502 }
		);
	}
};
