// frontend/src/lib/server/cms/flights.ts

import type {
	ApiResponse,
	CalendarParams,
	CalendarPrice,
	DirectionsParams,
	FlightSearchParams,
	GeoInfo,
	NormalizedDirection,
	NormalizedFlight,
	PriceRangeParams,
	SpecialOffersParams
} from './flights-types';

const PAYLOAD_API_URL = process.env.PAYLOAD_API_URL || 'http://localhost:3000/api';
const CMS_URL = PAYLOAD_API_URL.replace(/\/api$/, '');

console.log('[FLIGHTS_SERVER][INIT] CMS URL:', CMS_URL);

/**
 * Получить геолокацию пользователя
 * Возвращает полную информацию: IATA код и название города
 * Вызывается один раз на уровне root layout
 */
export async function getUserGeolocation(): Promise<{ iataCode: string; city: string } | null> {
	try {
		const response = await fetchFlightsApi<{ 
			iataCode: string; 
			country?: string; 
			city?: string; 
			detected: boolean 
		}>('/geo');
		
		if (response.success && response.data?.iataCode) {
			console.log('[FLIGHTS_SERVER] User geolocation:', response.data);
			return {
				iataCode: response.data.iataCode,
				city: response.data.city || response.data.iataCode
			};
		}
		
		console.warn('[FLIGHTS_SERVER] Geolocation failed, using fallback');
		return null;
	} catch (error) {
		console.error('[FLIGHTS_SERVER] Geolocation error:', error);
		return null;
	}
}

/**
 * Внутренняя функция для запросов к Travelpayouts API через CMS
 */
async function fetchFlightsApi<T>(
	endpoint: string,
	params?: Record<string, string | number | boolean | undefined>
): Promise<ApiResponse<T>> {
	const url = new URL(`${CMS_URL}/api/travelpayouts${endpoint}`);

	if (params) {
		Object.entries(params).forEach(([key, value]) => {
			if (value !== undefined) {
				url.searchParams.set(key, String(value));
			}
		});
	}

	console.log('[FLIGHTS_SERVER] Fetching:', url.toString());

	try {
		const response = await fetch(url.toString());

		if (!response.ok) {
			const error = await response
				.json()
				.catch(() => ({ error: { code: 'UNKNOWN', message: response.statusText } }));
			console.error('[FLIGHTS_SERVER] Error response:', error);
			return { success: false, ...error };
		}

		const data = await response.json();
		console.log('[FLIGHTS_SERVER] Success:', { endpoint, dataLength: data.data?.length });
		return data;
	} catch (error) {
		console.error('[FLIGHTS_SERVER] Fetch error:', error);
		return {
			success: false,
			error: {
				code: 'FETCH_FAILED',
				message: error instanceof Error ? error.message : String(error)
			}
		};
	}
}

/**
 * Поиск авиабилетов
 * Использует v3 API (prices_for_dates)
 */
export async function searchFlights(
	params: FlightSearchParams
): Promise<ApiResponse<NormalizedFlight[]>> {
	return fetchFlightsApi<NormalizedFlight[]>('/flights', params);
}

/**
 * Популярные направления из/в город/аэропорт
 * - mode=from: направления ИЗ города (v3/prices_for_dates с sorting=route)
 * - mode=to: направления В город (v3/get_popular_directions)
 */
export async function getFlightDirections(
	params?: DirectionsParams
): Promise<ApiResponse<NormalizedDirection[]> & { geo?: GeoInfo }> {
	return fetchFlightsApi('/flights/directions', params);
}

/**
 * Календарь цен
 * Использует v3 API (grouped_prices)
 */
export async function getCalendarPrices(
	params: CalendarParams
): Promise<
	ApiResponse<CalendarPrice[]> & {
		stats?: { minPrice: number; maxPrice: number; avgPrice: number };
	}
> {
	return fetchFlightsApi('/flights/calendar', params);
}

/**
 * Спецпредложения
 * Использует v3 API (get_special_offers)
 */
export async function getSpecialOffers(
	params?: SpecialOffersParams
): Promise<ApiResponse<NormalizedFlight[]>> {
	return fetchFlightsApi<NormalizedFlight[]>('/flights/special-offers', params);
}

/**
 * Поиск по диапазону цен
 * Использует v3 API (search_by_price_range)
 */
export async function searchByPriceRange(
	params: PriceRangeParams
): Promise<ApiResponse<NormalizedFlight[]>> {
	return fetchFlightsApi<NormalizedFlight[]>('/flights/price-range', params);
}
