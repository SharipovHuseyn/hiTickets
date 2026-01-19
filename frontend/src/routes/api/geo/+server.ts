// frontend/src/routes/api/geo/+server.ts

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserGeolocation } from '$lib/server/geo';

/**
 * GET /api/geo
 * 
 * Определение геолокации пользователя по IP адресу.
 * Устанавливает cookie 'userGeo' для последующих запросов.
 * 
 * Response:
 * {
 *   "success": true,
 *   "data": {
 *     "iataCode": "BUS",
 *     "city": "Batumi",
 *     "country": "GE",
 *     "detected": true,
 *     "method": "travelpayouts"
 *   }
 * }
 */
export const GET: RequestHandler = async ({ request, cookies }) => {
	try {
		const geo = await getUserGeolocation(request);

		// Установить cookie для последующих запросов
		// httpOnly: false - доступно в JavaScript для client-side навигации
		cookies.set('userGeo', geo.iataCode, {
			path: '/',
			maxAge: 3600, // 1 час
			httpOnly: false,
			sameSite: 'lax',
			secure: process.env.NODE_ENV === 'production'
		});

		// Также сохраняем полную информацию в отдельный cookie (опционально)
		cookies.set(
			'userGeoFull',
			JSON.stringify({
				iataCode: geo.iataCode,
				city: geo.city,
				country: geo.country
			}),
			{
				path: '/',
				maxAge: 3600,
				httpOnly: false,
				sameSite: 'lax',
				secure: process.env.NODE_ENV === 'production'
			}
		);

		return json(
			{
				success: true,
				data: geo
			},
			{
				headers: {
					'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200'
				}
			}
		);
	} catch (error) {
		console.error('[API /geo] Error:', error);

		return json(
			{
				success: false,
				error: {
					message: error instanceof Error ? error.message : 'Failed to determine geolocation'
				}
			},
			{
				status: 500
			}
		);
	}
};
