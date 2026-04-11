// cms/src/integrations/etg/types.ts

/**
 * ETG API and Dump data types
 */

// ============================================================
// Region Dump Types
// ============================================================

/**
 * Region data from /api/b2b/v3/hotel/region/dump/
 * Each region is a city, country, or geographic area where hotels are located.
 */
export interface EtgRegionDump {
	/** Unique region ID (used in etgRegionId fields) */
	id: number
	/** Region name (localized) */
	name: string
	/** Region type: city, country, region, etc. */
	type: string
	/** ISO country code (for countries) or country region ID */
	country_code?: string
	/** Parent region ID (for hierarchical regions) */
	iata?: string
}

// ============================================================
// Hotel Dump Types
// ============================================================

/**
 * Amenity group from hotel dump
 */
export interface EtgAmenityGroup {
	group_name: string
	amenities: string[]
}

/**
 * Extended image data from hotel dump
 */
export interface EtgImageExt {
	url: string
	sizes?: {
		width: number
		height: number
		url: string
	}[]
}

/**
 * Room group structure from hotel dump
 */
export interface EtgRoomGroupDump {
	room_group_id: number
	name: string
	images_ext?: EtgImageExt[]
	room_amenities?: string[]
	rg_ext?: unknown
}

/**
 * Metapolicy structure from hotel dump
 */
export interface EtgMetapolicyStruct {
	add_fee?: unknown[]
	check_in_check_out?: {
		check_in_time?: string
		check_out_time?: string
	}
	children?: unknown
	cot?: unknown
	extra_bed?: unknown
	internet?: unknown
	meal?: unknown
	parking?: unknown
	pets?: unknown
	shuttle?: unknown
}

/**
 * Hotel data from /api/b2b/v3/hotel/info/dump/
 * Full static hotel information.
 */
export interface EtgHotelDump {
	/** Hotel unique ID (used as `hid` in EtgHotels collection) */
	id: number
	/** Hotel name (localized) */
	name: string
	/** Hotel address (localized) */
	address?: string
	/** Latitude coordinate */
	latitude?: number
	/** Longitude coordinate */
	longitude?: number
	/** Hotel type/kind (hotel, hostel, apartment, etc.) */
	kind?: string
	/** Star rating (1-5) */
	star_rating?: number
	/** ETG region ID (links to region dump) */
	region_id?: number
	/** Check-in time (HH:MM) */
	check_in_time?: string
	/** Check-out time (HH:MM) */
	check_out_time?: string
	/** Grouped amenities */
	amenity_groups?: EtgAmenityGroup[]
	/** Extended image data with sizes */
	images_ext?: EtgImageExt[]
	/** Hotel policies structure */
	metapolicy_struct?: EtgMetapolicyStruct
	/** Room groups with details */
	room_groups?: EtgRoomGroupDump[]
	/** Whether hotel is closed/inactive */
	is_closed?: boolean
}

/**
 * Incremental dump hotel update (same structure as full dump)
 * Represents changes from previous day.
 */
export type EtgHotelUpdate = EtgHotelDump

// ============================================================
// API Response Types
// ============================================================

/**
 * Dump URL response from ETG API
 */
export interface EtgDumpUrlResponse {
	data: {
		url: string
		last_update?: string
	}
}

/**
 * Inventory options for hotel dumps
 */
export type EtgInventory =
	| 'all'
	| 'direct'
	| 'preferable'
	| 'direct_fast'
	| 'direct_fast_extended'
