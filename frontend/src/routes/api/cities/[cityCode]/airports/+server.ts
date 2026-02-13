// frontend/src/routes/api/cities/[cityCode]/airports/+server.ts
// SvelteKit API endpoint: GET /api/cities/:cityCode/airports
// Прокси к CMS для получения списка аэропортов города

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getCityAirports } from '$lib/server/cms/cities';

export interface CityAirportsResponse {
	success: boolean;
	data?: Array<{ iataCode: string; name: string }>;
	error?: {
		message: string;
	};
}

/**
 * GET /api/cities/:cityCode/airports
 * Возвращает список аэропортов города по IATA коду
 * Proxy к CMS API (централизованный доступ)
 */
export const GET: RequestHandler = async ({ params }) => {
	const { cityCode } = params;

	if (!cityCode) {
		return json(
			{
				success: false,
				error: { message: 'Missing cityCode parameter' }
			} satisfies CityAirportsResponse,
			{ status: 400 }
		);
	}

	try {
		const airports = await getCityAirports(cityCode);

		return json(
			{
				success: true,
				data: airports
			} satisfies CityAirportsResponse,
			{
				headers: {
					'Cache-Control': 'public, max-age=3600, s-maxage=3600' // Кеш на 1 час
				}
			}
		);
	} catch (error) {
		console.error('[API] Error fetching city airports:', error);
		return json(
			{
				success: false,
				error: {
					message: error instanceof Error ? error.message : 'Internal server error'
				}
			} satisfies CityAirportsResponse,
			{ status: 500 }
		);
	}
};
