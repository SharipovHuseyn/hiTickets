// frontend/src/lib/api/flights.ts

const API_BASE = import.meta.env.VITE_CMS_URL || 'http://localhost:3000';

// ============================================
// TYPES
// ============================================

/**
 * Обогащённая информация о сущности (город, аэропорт, авиакомпания)
 */
export interface EnrichedEntity {
  code: string;
  name: string | null;
}

export interface NormalizedFlight {
  id: string;
  origin: EnrichedEntity;
  originAirport?: EnrichedEntity;
  destination: EnrichedEntity;
  destinationAirport?: EnrichedEntity;
  departDate: string;
  returnDate: string | null;
  price: number;
  currency: string;
  tripClass: 0 | 1 | 2;
  airline?: EnrichedEntity;
  flightNumber?: string;
  transfers: number;
  duration?: number;
  arrivalDate?: string;
  distance?: number;
  gate?: string;
  actual: boolean;
  foundAt: string;
  fetchedAt: string;
  bookingUrl?: string;
}

export interface NormalizedDirection {
  id: string;
  origin: EnrichedEntity;
  destination: EnrichedEntity;
  price: number;
  currency: string;
  airline?: EnrichedEntity;
  transfers: number;
  departDate: string;
  returnDate: string | null;
  duration?: number;
  arrivalDate?: string;
  expiresAt: string;
  fetchedAt: string;
  bookingUrl?: string;
}

export interface CalendarPrice {
  date: string;
  price: number;
  currency: string;
  origin: string;
  destination: string;
  airline?: string;
  transfers: number;
  tripClass: 0 | 1 | 2;
  distance?: number;
  returnDate: string | null;
  actual: boolean;
  fetchedAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
  meta?: { fromCache: boolean; duration: number; requestId: string; provider: string };
}

export interface FlightSearchParams {
  origin: string;
  destination?: string;
  departDate?: string;
  returnDate?: string;
  currency?: string;
  direct?: boolean;
  oneWay?: boolean;
  sorting?: 'price' | 'route' | 'distance_unit_price';
  limit?: number;
}

// ============================================
// API FUNCTIONS
// ============================================

async function fetchApi<T>(
  endpoint: string,
  params?: Record<string, string | number | boolean | undefined>,
): Promise<ApiResponse<T>> {
  const url = new URL(`${API_BASE}/api/travelpayouts${endpoint}`);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    });
  }

  const response = await fetch(url.toString());

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: { code: 'UNKNOWN', message: response.statusText } }));
    return { success: false, ...error };
  }

  return response.json();
}

/**
 * Поиск авиабилетов
 * 🌟 Использует v3 API (prices_for_dates)
 */
export async function searchFlights(
  params: FlightSearchParams,
): Promise<ApiResponse<NormalizedFlight[]>> {
  return fetchApi<NormalizedFlight[]>('/flights', params);
}

/**
 * Популярные направления
 * - mode=from: направления ИЗ города (v3/prices_for_dates с sorting=route)
 * - mode=to: направления В город (v3/get_popular_directions)
 */
export async function getPopularDirections(params?: {
  origin?: string;
  destination?: string;
  mode?: 'from' | 'to';
  currency?: string;
  limit?: number;
}): Promise<
  ApiResponse<NormalizedDirection[]> & { geo?: { origin: string; detected: boolean } }
> {
  return fetchApi('/flights/directions', params);
}

/**
 * Календарь цен
 * 🌟 Использует v3 API (grouped_prices)
 */
export async function getCalendarPrices(params: {
  origin: string;
  destination: string;
  departure_at?: string; // YYYY-MM
  group_by?: 'departure_at' | 'month';
  min_trip_duration?: number;
  max_trip_duration?: number;
  currency?: string;
}): Promise<
  ApiResponse<CalendarPrice[]> & {
    stats?: { minPrice: number; maxPrice: number; avgPrice: number };
  }
> {
  return fetchApi('/flights/calendar', params);
}

/**
 * Спецпредложения
 * 🌟 Использует v3 API (get_special_offers)
 */
export async function getSpecialOffers(params?: {
  origin?: string;
  destination?: string;
  locale?: 'ru' | 'en';
  currency?: string;
}): Promise<ApiResponse<NormalizedFlight[]>> {
  return fetchApi<NormalizedFlight[]>('/flights/special-offers', params);
}

/**
 * Поиск по диапазону цен
 * 🌟 Использует v3 API (search_by_price_range)
 */
export async function searchByPriceRange(params: {
  origin: string;
  destination: string;
  value_min: number;
  value_max: number;
  one_way?: boolean;
  direct?: boolean;
  currency?: string;
  limit?: number;
}): Promise<ApiResponse<NormalizedFlight[]>> {
  return fetchApi<NormalizedFlight[]>('/flights/price-range', params);
}
