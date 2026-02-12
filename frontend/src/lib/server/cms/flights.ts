// frontend/src/lib/server/cms/flights.ts

import type {
	ApiResponse,
	CalendarParams,
	CalendarPrice,
	DefaultMeta,
	DirectionsParams,
	FlightNavigationData,
	FlightSearchParams,
	GeoInfo,
	NavigationMeta,
	NavigationParams,
	NormalizedDirection,
	NormalizedFlight,
	PriceRangeParams,
	SpecialOffersParams
} from './flights-types';

const PAYLOAD_API_URL = process.env.PAYLOAD_API_URL || 'http://localhost:3000/api';
const CMS_URL = PAYLOAD_API_URL.replace(/\/api$/, '');

console.log('[FLIGHTS_SERVER][INIT] CMS URL:', CMS_URL);

/**
 * Внутренняя функция для запросов к Travelpayouts API через CMS
 */
async function fetchFlightsApi<T, M = DefaultMeta, P extends object = object>(
	endpoint: string,
	params?: P
): Promise<ApiResponse<T, M>> {
	const url = new URL(`${CMS_URL}/api/v1/travelpayouts${endpoint}`);

	if (params) {
		Object.entries(params as Record<string, unknown>).forEach(([key, value]) => {
			if (
				value !== undefined &&
				value !== null &&
				(typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')
			) {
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
		if (!data.success) {
			console.error('[FLIGHTS_SERVER] API returned success: false:', data);
			return { success: false, error: data.error || { code: 'UNKNOWN', message: 'API error' } };
		}
		console.log('[FLIGHTS_SERVER] Success:', { endpoint, response: data });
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
export async function getCalendarPrices(params: CalendarParams): Promise<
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

/**
 * Получить данные для навигационного меню
 * Возвращает популярные направления, страны, города, авиакомпании, аэропорты и маршруты
 * Кеширование: 24 часа на стороне CMS
 */
export async function getFlightNavigationData(
	params?: NavigationParams
): Promise<ApiResponse<FlightNavigationData, NavigationMeta>> {
	return fetchFlightsApi<FlightNavigationData, NavigationMeta, NavigationParams>(
		'/flights/navigation',
		params
	);
}
