// cms/src/integrations/etg/types.ts

/**
 * ETG API and Dump data types
 *
 * This file re-exports types from dedicated modules for backward compatibility.
 * New code should import directly from './types/index' or './types/hotel'.
 */

// Re-export region types
export type { EtgRegionDump, RegionDumpResponse } from './types/region'

// Re-export hotel types from dedicated module
export type {
	// Main hotel dump type
	EtgHotelDump,
	EtgHotelUpdate,
	HotelDumpResponse,
	// Image types
	EtgImageExt,
	EtgRoomImageExt,
	// Amenity types
	EtgAmenityGroup,
	// Room group types
	EtgRoomGroupDump,
	EtgRoomGroupExt,
	EtgRoomNameStruct,
	// Region types (embedded)
	EtgHotelRegion,
	// Description types
	EtgDescriptionSection,
	// Facts types
	EtgHotelFacts,
	EtgElectricity,
	// Policy types
	EtgMetapolicyStruct,
	EtgVisaPolicy,
	EtgNoShowPolicy,
	// Other types
	EtgStarCertificate,
	EtgKeysPickup,
} from './types/hotel'

// Re-export review types
export type { EtgReview, EtgReviewDump, ReviewDumpResponse } from './types/review'

// Re-export POI types
export type { EtgPoiDump, EtgPoiItem, PoiDumpResponse } from './types/poi'

// Re-export common API types
export type { EtgDumpUrlResponse } from './types/index'

/**
 * Inventory options for hotel dumps
 */
export type EtgInventory =
	| 'all'
	| 'direct'
	| 'preferable'
	| 'direct_fast'
	| 'direct_fast_extended'
