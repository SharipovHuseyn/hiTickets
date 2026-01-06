// cms/src/app/api/travelpayouts/geo/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { parseGeoHeaders, getCityFromGeo } from '@/integrations/travelpayouts/utils/geo';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';

export const dynamic = 'force-dynamic';

/**
 * GET /api/travelpayouts/geo
 *
 * Определение геолокации пользователя по IP адресу.
 * Использует Travelpayouts /whereami API для точного определения.
 *
 * Response:
 * {
 *   "success": true,
 *   "data": {
 *     "iataCode": "BUS",
 *     "country": "GE",
 *     "city": "Batumi",
 *     "detected": true
 *   }
 * }
 */
export async function GET(request: NextRequest) {
	console.log('[geo] === Geolocation Request ===');
	
	// 1. Попробовать определить через Travelpayouts /whereami API
	try {
		const whereami = await aviasalesProvider.getWhereAmI();
		
		if (whereami.success && whereami.data?.iata) {
			console.log('[geo] Travelpayouts /whereami success:', {
				iata: whereami.data.iata,
				country: whereami.data.country_code,
				name: whereami.data.name
			});
			
			return NextResponse.json(
				{
					success: true,
					data: {
						iataCode: whereami.data.iata.length === 3 ? whereami.data.iata : whereami.data.iata.substring(0, 3),
						country: whereami.data.country_code,
						city: whereami.data.name,
						detected: true,
						method: 'whereami'
					}
				},
				{
					headers: {
						'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200' // 1ч кеш
					}
				}
			);
		}
		
		console.warn('[geo] Travelpayouts /whereami failed, falling back to headers');
	} catch (error) {
		console.error('[geo] Travelpayouts /whereami error:', error);
	}
	
	// 2. Fallback: определить через HTTP заголовки
	const geo = parseGeoHeaders(request.headers);
	const cityCode = getCityFromGeo(geo);

	console.log('[geo] Fallback to headers:', {
		ip: geo.ip,
		country: geo.country,
		city: geo.city,
		detected: cityCode,
		headers: {
			'cf-ipcountry': request.headers.get('cf-ipcountry'),
			'cf-ipcity': request.headers.get('cf-ipcity'),
			'x-forwarded-for': request.headers.get('x-forwarded-for'),
			'x-real-ip': request.headers.get('x-real-ip')
		}
	});

	return NextResponse.json(
		{
			success: true,
			data: {
				iataCode: cityCode,
				country: geo.country,
				city: geo.city,
				detected: !!geo.city,
				method: 'headers'
			}
		},
		{
			headers: {
				'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200' // 1ч кеш
			}
		}
	);
}
