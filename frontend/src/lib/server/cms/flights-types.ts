// frontend/src/lib/server/cms/flights-types.ts
import type { CmsLocale, CmsLocaleOption } from './locale-types';

/**
 * Типы бейджей (маркеров) билетов
 */
export type TicketBadge = 'cheapest' | 'fastest' | 'long_layover';

/**
 * NormalizedFlight - RAW flight data (IATA codes only)
 * Frontend should enrich using _refs for display
 */
export interface NormalizedFlight {
	id: string;

	// Route (IATA codes)
	origin: string;
	originAirport?: string;
	destination: string;
	destinationAirport?: string;
	distance?: number;

	// Dates
	departDate: string;
	returnDate: string | null;
	arrivalDate?: string;

	// Price
	price: number;
	currency: string;
	tripClass: 0 | 1 | 2;

	// Flight details
	airline?: string; // IATA code
	flightNumber?: string;
	transfers: number;
	duration?: number;
	gate?: string;

	// Metadata
	actual: boolean;
	foundAt: string;
	fetchedAt: string;
	bookingUrl?: string;
	badges: TicketBadge[];
}

export interface EnrichedEntity {
	iataCode: string;
	name: string | null;
	slug?: string | null;
	minPrice?: number | undefined;
}

/**
 * Enriched flight ticket returned by unified page endpoints:
 * /api/v1/cities/[code]/page
 * /api/v1/countries/[code]/page
 * /api/v1/airlines/[code]/page
 */
export interface EnrichedFlightTicket {
	id: string;

	// Route (enriched entities)
	origin: EnrichedEntity;
	originAirport?: EnrichedEntity;
	origin_country_code?: string;
	destination: EnrichedEntity;
	destinationAirport?: EnrichedEntity;
	distance?: number;

	// Dates
	departDate: string;
	returnDate: string | null;
	arrivalDate?: string;

	// Price
	price: number;
	currency: string;
	tripClass: 0 | 1 | 2;

	// Flight details
	airline?: EnrichedEntity;
	flightNumber?: string;
	transfers: number;
	duration?: number;
	gate?: string;

	// Metadata
	actual: boolean;
	foundAt: string;
	fetchedAt: string;
	bookingUrl?: string;
	badges: TicketBadge[];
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
	badges: TicketBadge[];
}

export interface CalendarPrice {
	date: string;
	price: number;
	currency: string;
	origin: string;
	destination: string;
	airline?: string;
	transfers: number;
	duration?: number; // Duration in minutes
	tripClass: 0 | 1 | 2;
	distance?: number;
	returnDate: string | null;
	actual: boolean;
	fetchedAt: string;
}

export interface DefaultMeta {
	fromCache: boolean;
	duration: number;
	requestId: string;
	provider: string;
}

export interface ApiResponse<T, M = DefaultMeta> {
	success: boolean;
	data?: T;
	error?: { code: string; message: string };
	meta?: M;
}

export interface GeoInfo {
	origin: string;
	detected: boolean;
}

export interface FlightSearchParams {
	origin: string;
	destination?: string;
	departDate?: string;
	returnDate?: string;
	currency?: string;
	locale?: CmsLocale;
	direct?: boolean;
	oneWay?: boolean;
	sorting?: 'price' | 'route' | 'distance_unit_price';
	limit?: number;
}

export interface DirectionsParams {
	origin?: string;
	destination?: string;
	locale?: CmsLocale;
	currency?: string;
	limit?: number;
	direct?: boolean;
	unique?: boolean;
	sorting?: 'price' | 'route';
	departDate?: string;
}

export interface CalendarParams {
	origin: string;
	destination: string;
	departure_at?: string; // YYYY-MM или YYYY-MM-DD
	return_at?: string; // дата возвращения (опционально)
	group_by?: 'departure_at' | 'month';
	min_trip_duration?: number;
	max_trip_duration?: number;
	currency?: string; // rub, usd, eur и т.д.
	market?: string; // маркет источника данных (default: ru)
	direct?: boolean;
}

export interface SpecialOffersParams {
	origin?: string;
	destination?: string;
	locale?: CmsLocale;
	currency?: string;
}

export interface PriceRangeParams {
	origin: string;
	destination: string;
	value_min: number;
	value_max: number;
	one_way?: boolean;
	direct?: boolean;
	currency?: string;
	locale?: CmsLocale;
	limit?: number;
}

// export interface NavigationMenuItem {
	// 	iataCode: string;
	// 	name: string;
	// 	minPrice?: number;
	// 	currency?: string;
	// }
	
/**
 * Элемент навигационного меню
 */
export type NavigationMenuItem = Partial<Pick<EnrichedEntity, 'iataCode' | 'name' | 'slug'>>
export type RoutesNavigationItem = {destination: NavigationMenuItem; origin: NavigationMenuItem}

/**
 * Популярный маршрут с destination и origin
 */
export interface NavigationRoute {
	destination: NavigationMenuItem;
	origin: NavigationMenuItem;
}


/**
 * Данные для блока навигации FlightsNavigationBlock
 */
export interface FlightNavigationData {
	countries: NavigationMenuItem[];
	cities: NavigationMenuItem[];
	airlines: NavigationMenuItem[];
	airports: NavigationMenuItem[];
	routes: RoutesNavigationItem[]; // Маршруты с destination и origin
}

/**
 * Параметры для получения данных навигационного меню
 */
export interface NavigationParams {
	origin?: string;
	currency?: string;
	locale?: CmsLocaleOption;
	limit?: number;
}

/**
 * Мета информация для ответов API, возвращаемая для Навигационного меню
 */
export interface NavigationMeta {
	origin: string;
	detectedOrigin: boolean;
	locale: string;
	currency: string;
	limit: number;
}

/**
 * Популярный маршрут с ценой для страницы /flights/routes
 */
export interface PopularRoute {
	origin: {
		iataCode: string;
		name: string;
	};
	destination: {
		iataCode: string;
		name: string;
	};
	price: number;
	currency: string;
}

/**
 * Ответ API популярных маршрутов
 */
export interface PopularRoutesResponse {
	success: boolean;
	data?: PopularRoute[];
	error?: { code: string; message: string };
	meta?: {
		origin: string;
		detectedOrigin: boolean;
		locale: string;
		currency: string;
		count: number;
		fromCache: boolean;
	};
}
