// cms/src/integrations/etg/types/index.ts

export type { EtgRegionDump, RegionDumpResponse } from './region'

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
} from './hotel'

export type {
	// Review dump types
	EtgReview,
	EtgReviewDump,
	ReviewDumpResponse,
} from './review'

export type {
	// POI dump types
	EtgPoiDump,
	EtgPoiItem,
	PoiDumpResponse,
} from './poi'

/**
 * Generic dump URL response from ETG API
 */
export interface EtgDumpUrlResponse {
	data: {
		url: string
		last_update?: string
	}
}
