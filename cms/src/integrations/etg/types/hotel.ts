// cms/src/integrations/etg/types/hotel.ts

/**
 * ETG Hotel Dump Types
 *
 * Types for hotel data from /api/b2b/v3/hotel/info/dump/
 * Based on actual ETG dump structure.
 *
 * IMPORTANT: ETG dumps are single-locale. The `name`, `address`, and
 * `description_struct` fields contain content in the language specified
 * when requesting the dump (via `language` parameter).
 */

// ============================================================
// Image Types
// ============================================================

/**
 * Extended image data with category information (preferred over deprecated `images`)
 */
export interface EtgImageExt {
	/** URL template with {size} placeholder */
	url: string
	/** Image category slug (guest_rooms, bathroom, outside, etc.) */
	category_slug?: string
}

/**
 * Room group image (same structure as hotel images)
 */
export type EtgRoomImageExt = EtgImageExt

// ============================================================
// Amenity Types
// ============================================================

/**
 * Amenity group from hotel dump
 */
export interface EtgAmenityGroup {
	/** Display name of the amenity group */
	group_name: string
	/** List of amenities in this group */
	amenities: string[]
	/** List of amenities that require additional payment */
	non_free_amenities?: string[]
}

// ============================================================
// Room Group Types
// ============================================================

/**
 * Room group extension with numeric attributes (preferred over legacy structure)
 */
export interface EtgRoomGroupExt {
	/** Room class (1=dormitory, 3=standard, etc.) */
	class: number
	/** Quality level (0-4) */
	quality: number
	/** Sex restriction (0=any, 1=male, 2=female) */
	sex: number
	/** Bathroom type (0=unknown, 1=shared, 2=private) */
	bathroom: number
	/** Bedding type code */
	bedding: number
	/** Family room flag */
	family: number
	/** Room capacity */
	capacity: number
	/** Club room flag */
	club: number
	/** Number of bedrooms */
	bedrooms: number
	/** Balcony flag */
	balcony: number
	/** Floor attribute */
	floor: number
	/** View attribute */
	view: number
}

/**
 * Room name structure with parsed components
 */
export interface EtgRoomNameStruct {
	/** Main room name */
	main_name: string
	/** Bathroom type description */
	bathroom: string | null
	/** Bedding type description */
	bedding_type: string | null
}

/**
 * Room group structure from hotel dump
 */
export interface EtgRoomGroupDump {
	/** Room group ID */
	room_group_id: number
	/** Room name (localized, from dump language) */
	name: string
	/** Room images (deprecated, use images_ext) */
	images?: string[]
	/** Extended image data with categories */
	images_ext?: EtgRoomImageExt[]
	/** Room amenity codes */
	room_amenities?: string[]
	/** Extended room attributes (preferred) */
	rg_ext?: EtgRoomGroupExt
	/** Parsed name structure */
	name_struct?: EtgRoomNameStruct
}

// ============================================================
// Region Types (embedded in hotel)
// ============================================================

/**
 * Region data embedded in hotel record
 */
export interface EtgHotelRegion {
	/** Region ID */
	id: number
	/** Region type (City, Country, etc.) */
	type: string
	/** Region name (in dump language) */
	name: string
	/** ISO 3166-1 alpha-2 country code */
	country_code: string
	/** IATA airport code (for cities) */
	iata?: string
}

// ============================================================
// Description Types
// ============================================================

/**
 * Description section from hotel dump
 */
export interface EtgDescriptionSection {
	/** Section title (Location, At the hotel, etc.) */
	title: string
	/** Paragraphs of text */
	paragraphs: string[]
}

// ============================================================
// Facts Types
// ============================================================

/**
 * Electricity information for the hotel
 */
export interface EtgElectricity {
	/** Frequency in Hz (e.g., [50]) */
	frequency?: number[]
	/** Voltage in V (e.g., [220]) */
	voltage?: number[]
	/** Socket types (e.g., ["c", "f"]) */
	sockets?: string[]
}

/**
 * Hotel facts/statistics
 */
export interface EtgHotelFacts {
	/** Number of floors */
	floors_number: number | null
	/** Number of rooms */
	rooms_number: number | null
	/** Year built */
	year_built: number | null
	/** Year of last renovation */
	year_renovated: number | null
	/** Electricity info */
	electricity?: EtgElectricity
	/** Registration number */
	register?: string | null
}

// ============================================================
// Metapolicy Types
// ============================================================

/**
 * Visa support policy
 */
export interface EtgVisaPolicy {
	visa_support: 'unspecified' | 'available' | 'not_available'
}

/**
 * No-show policy
 */
export interface EtgNoShowPolicy {
	availability: 'unspecified' | 'available'
	time: string | null
	day_period: 'unspecified' | 'am' | 'pm'
}

/**
 * Metapolicy structure from hotel dump (mandatory to display per ETG compliance)
 */
export interface EtgMetapolicyStruct {
	internet?: unknown[]
	meal?: unknown[]
	children_meal?: unknown[]
	extra_bed?: unknown[]
	cot?: unknown[]
	pets?: unknown[]
	shuttle?: unknown[]
	parking?: unknown[]
	children?: unknown[]
	visa?: EtgVisaPolicy
	deposit?: unknown[]
	no_show?: EtgNoShowPolicy
	add_fee?: unknown[]
	check_in_check_out?: unknown[]
}

// ============================================================
// Star Certificate Types
// ============================================================

/**
 * Star certificate information
 */
export interface EtgStarCertificate {
	/** Certificate ID */
	id?: string
	/** Valid until date */
	valid_to?: string
	/** Star rating on certificate */
	star_rating?: number
}

// ============================================================
// Keys Pickup Types (for apartments)
// ============================================================

/**
 * Keys pickup information for apartments
 */
export interface EtgKeysPickup {
	type: 'unspecified' | 'at_property' | 'at_office' | 'meeting_point'
	phone: string | null
	email: string | null
	apartment_office_address: string | null
	apartment_extra_information: string | null
	is_contactless: boolean
}

// ============================================================
// Main Hotel Dump Type
// ============================================================

/**
 * Hotel data from /api/b2b/v3/hotel/info/dump/
 *
 * Full static hotel information from ETG dump.
 * The dump is locale-specific - all text fields are in the requested language.
 *
 * IMPORTANT FIELD PREFERENCES:
 * - Use `hid` (not deprecated `id`) as primary identifier
 * - Use `images_ext` (not deprecated `images`) for photos
 * - Use `rg_ext` in room_groups (not legacy attributes)
 */
export interface EtgHotelDump {
	// =====================================================
	// Identifiers
	// =====================================================

	/** @deprecated Use `hid` instead */
	id?: string

	/** Hotel unique ID (preferred identifier) */
	hid: number

	// =====================================================
	// Basic Information
	// =====================================================

	/** Hotel name (in dump language) */
	name: string

	/** Hotel address (in dump language) */
	address?: string

	/** Postal code */
	postal_code?: string

	/** Contact phone */
	phone?: string

	/** Contact email */
	email?: string | null

	// =====================================================
	// Location
	// =====================================================

	/** Latitude coordinate */
	latitude: number

	/** Longitude coordinate */
	longitude: number

	/** Region data */
	region: EtgHotelRegion

	// =====================================================
	// Classification
	// =====================================================

	/** Hotel type/kind (Hotel, Hostel, Apartment, etc.) */
	kind: string

	/** Star rating (0-5) */
	star_rating: number | null

	/** Official star certificate */
	star_certificate?: EtgStarCertificate | null

	/** Hotel chain name */
	hotel_chain?: string | null

	// =====================================================
	// Check-in/out Times
	// =====================================================

	/** Check-in time (HH:MM:SS format) */
	check_in_time: string

	/** Check-out time (HH:MM:SS format) */
	check_out_time: string

	/** End of check-in window (HH:MM:SS format) */
	check_in_time_end?: string | null

	/** Front desk start time */
	front_desk_time_start?: string | null

	/** Front desk end time */
	front_desk_time_end?: string | null

	// =====================================================
	// Content (DO NOT INDEX - ETG compliance)
	// =====================================================

	/** @deprecated Use `images_ext` instead */
	images?: string[]

	/** Extended image data with categories (preferred) */
	images_ext?: EtgImageExt[]

	/** Structured description sections */
	description_struct?: EtgDescriptionSection[]

	/** Grouped amenities */
	amenity_groups?: EtgAmenityGroup[]

	// =====================================================
	// Rooms
	// =====================================================

	/** Room groups with details */
	room_groups?: EtgRoomGroupDump[]

	// =====================================================
	// Policies
	// =====================================================

	/** Metapolicy structure (mandatory to display) */
	metapolicy_struct?: EtgMetapolicyStruct

	/** Extra policy information text */
	metapolicy_extra_info?: string

	/** Legacy policy structure */
	policy_struct?: EtgDescriptionSection[]

	// =====================================================
	// Additional Data
	// =====================================================

	/** Hotel facts/statistics */
	facts?: EtgHotelFacts

	/** Accepted payment methods */
	payment_methods?: string[]

	/** SERP filter tags */
	serp_filters?: string[]

	/** Keys pickup info (for apartments) */
	keys_pickup?: EtgKeysPickup

	// =====================================================
	// Status Flags
	// =====================================================

	/** Whether hotel is soft-deleted in ETG */
	deleted?: boolean

	/** Whether hotel is currently closed */
	is_closed?: boolean

	/** Whether gender specification is required for bookings */
	is_gender_specification_required?: boolean
}

/**
 * Incremental dump hotel update (same structure as full dump)
 * Represents changes from previous day.
 */
export type EtgHotelUpdate = EtgHotelDump

// ============================================================
// Dump Response Types
// ============================================================

/**
 * Response from /api/b2b/v3/hotel/info/dump/ endpoint
 * Returns a URL to download the hotel dump file.
 */
export interface HotelDumpResponse {
	data: {
		url: string
		last_update: string
	}
	status: 'ok'
	error: null
}
