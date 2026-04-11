// cms/src/integrations/etg/types/poi.ts

/**
 * ETG POI (Points of Interest) Dump Types
 *
 * Types for POI data from /api/b2b/v3/hotel/poi/dump/
 * Based on actual ETG dump structure.
 *
 * IMPORTANT: POI dumps are single-locale. The `poi_name` field contains
 * content in the language specified when requesting the dump (via `language` parameter).
 * The `poi_name_en` field always contains English name regardless of dump language.
 */

// ============================================================
// POI Item Types
// ============================================================

/**
 * Single point of interest near a hotel
 */
export interface EtgPoiItem {
	/** POI name in the dump language */
	poi_name: string
	/** POI name in English (always present regardless of dump language) */
	poi_name_en?: string
	/** POI type (landmark, transport, shopping, etc.) */
	poi_type: string
	/** POI subtype (square, station, mall, etc.) */
	poi_subtype?: string
	/** Distance from hotel in meters */
	distance: number
}

// ============================================================
// Main POI Dump Type
// ============================================================

/**
 * POI data from /api/b2b/v3/hotel/poi/dump/
 *
 * Contains points of interest near a specific hotel.
 * The dump is locale-specific for poi_name field.
 *
 * IMPORTANT FIELD NOTES:
 * - `hid` is the hotel ID linking to EtgHotels collection
 * - `id` may also be present (same value as hid)
 * - `pois` array contains all POIs for the hotel
 */
export interface EtgPoiDump {
	/** @deprecated Use `hid` instead */
	id?: number

	/** Hotel unique ID (links to EtgHotels.hid) */
	hid: number

	/** Array of points of interest near this hotel */
	pois: EtgPoiItem[]
}

// ============================================================
// Dump Response Types
// ============================================================

/**
 * Response from /api/b2b/v3/hotel/poi/dump/ endpoint
 * Returns a URL to download the POI dump file.
 */
export interface PoiDumpResponse {
	data: {
		url: string
		last_update?: string
	}
	status: 'ok'
	error: null
}
