import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

/**
 * POST /api/v1/hotels/[hid]
 *
 * Proxies hotel page requests to the CMS API.
 * The frontend HotelApiClient POSTs here; this route forwards
 * the body to the CMS and returns the response as-is.
 */
export const POST: RequestHandler = async ({ params, request, fetch: serverFetch }) => {
	try {
		const body = await request.json();
		const cmsBaseUrl =
			process.env.CMS_URL || 'http://localhost:3000';
		const cmsUrl = `${cmsBaseUrl}/api/v1/hotels/${params.hid}/page`;

		const response = await serverFetch(cmsUrl, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(body)
		});

		const data = await response.json();

		return json(data, {
			status: response.status,
			headers: {
				'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1200'
			}
		});
	} catch (error) {
		console.error(`[hotels/${params.hid}] Proxy error:`, error);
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
