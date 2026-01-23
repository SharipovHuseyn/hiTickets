// frontend/src/lib/api/flights.ts
// DEPRECATED: Используйте $lib/server/cms/flights.ts для серверных запросов
// Этот файл оставлен только для обратной совместимости типов

// Экспортируем типы из серверного модуля
export type {
	ApiResponse,
	CalendarParams,
	CalendarPrice,
	DirectionsParams,
	EnrichedEntity,
	FlightNavigationData,
	FlightSearchParams,
	GeoInfo,
	NavigationMenuItem,
	NavigationParams,
	NavigationRoute,
	NormalizedDirection,
	NormalizedFlight,
	PriceRangeParams,
	SpecialOffersParams
} from '$lib/server/cms/flights-types';

