/**
 * HTTP Cache constants synchronized with backend
 *
 * Aligned with:
 * - cms/src/app/api/v1/travelpayouts/utils.ts (HTTP_CACHE_TTL)
 * - cms/src/integrations/travelpayouts/types.ts (CACHE_TTL)
 */

/**
 * Cache TTL values in seconds
 */
export const CACHE_TTL = {
	/** Flight calendar prices - 24 hours */
	CALENDAR: 86400,

	/** Flight directions - 7 days */
	DIRECTIONS: 604800,

	/** Country cards (special offers) - 7 days */
	COUNTRY_CARDS: 604800,

	/** City directions - 7 days */
	CITY_DIRECTIONS: 604800,

	/** Price range data - 7 days */
	PRICE_RANGE: 604800,

	/** Popular routes - 24 hours */
	POPULAR_ROUTES: 86400,

	/** Geo/location data - 24 hours */
	GEO: 86400,

	/** City airports - 7 days (static data) */
	CITY_AIRPORTS: 604800
} as const;

/**
 * Build Cache-Control header with stale-while-revalidate
 *
 * @param ttl - Cache TTL in seconds
 * @returns Cache-Control header value with s-maxage and SWR (2x TTL)
 *
 * @example
 * buildCacheControl(86400)
 * // => "public, s-maxage=86400, stale-while-revalidate=172800"
 */
export function buildCacheControl(ttl: number): string {
	const swr = ttl * 2;
	return `public, s-maxage=${ttl}, stale-while-revalidate=${swr}`;
}
