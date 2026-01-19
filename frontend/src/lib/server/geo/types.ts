// frontend/src/lib/server/geo/types.ts

/**
 * Информация о геолокации пользователя
 */
export interface GeoInfo {
	/** IATA код ближайшего города/аэропорта */
	iataCode: string;
	/** Название города (если определено) */
	city: string | null;
	/** ISO код страны (RU, GE, TR и т.д.) */
	country: string | null;
	/** Успешно ли определена точная геолокация */
	detected: boolean;
	/** Метод определения */
	method: 'travelpayouts' | 'headers' | 'default';
}

/**
 * Данные геолокации из HTTP заголовков
 */
export interface HeaderGeo {
	/** IP адрес пользователя */
	ip: string;
	/** ISO код страны (из заголовков) */
	country: string | null;
	/** Название города (из заголовков) */
	city: string | null;
	/** Регион/область (из заголовков) */
	region: string | null;
	/** Временная зона (из заголовков) */
	timezone: string | null;
}

/**
 * Ответ Travelpayouts /whereami API
 * Документация: https://support.travelpayouts.com/hc/ru/articles/205895898
 */
export interface TravelpayoutsWhereAmI {
	/** IATA код города */
	iata: string;
	/** Название города */
	name: string;
	/** Код страны (ISO 3166-1 alpha-2) - опционально */
	country_code?: string;
	/** Название страны */
	country_name: string;
	/** Координаты */
	coordinates?: {
		lat: number;
		lon: number;
	};
}
