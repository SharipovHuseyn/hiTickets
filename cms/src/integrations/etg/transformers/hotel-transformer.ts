// cms/src/integrations/etg/transformers/hotel-transformer.ts

import type {
	EtgHotelDump,
	EtgRoomGroupDump,
	EtgImageExt,
	EtgAmenityGroup,
	EtgMetapolicyStruct,
} from '../types/hotel'

/**
 * Room group block type for Payload
 */
interface PayloadRoomGroupBlock {
	blockType: 'etg-room-group'
	roomGroupId: number | null
	name: Record<string, string | null>
	imagesExt: EtgImageExt[] | null
	amenities: string[] | null
	rgExt: EtgRoomGroupDump['rg_ext'] | null
}

/**
 * Payload-compatible hotel structure
 * Matches the EtgHotels collection schema
 */
export interface PayloadHotel {
	/** ETG Hotel ID (primary identifier) */
	hid: number
	/** Hotel name (localized) */
	name: Record<string, string | null>
	/** Hotel address (localized) */
	address: Record<string, string | null>
	/** Latitude coordinate */
	latitude: number | null
	/** Longitude coordinate */
	longitude: number | null
	/** Hotel type/kind */
	kind: string | null
	/** Star rating (0-5) */
	starRating: number | null
	/** Check-in time (HH:MM format) */
	checkInTime: string | null
	/** Check-out time (HH:MM format) */
	checkOutTime: string | null
	/** Amenity groups (JSON) */
	amenityGroups: EtgAmenityGroup[] | null
	/** Extended images with categories (JSON) */
	imagesExt: EtgImageExt[] | null
	/** Metapolicy structure (JSON, mandatory to display) */
	metapolicyStruct: EtgMetapolicyStruct | null
	/** ETG Region ID for linking */
	etgRegionId: number | null
	/** Room groups as blocks */
	roomGroups: PayloadRoomGroupBlock[]
	/** Whether hotel is closed/deleted */
	isClosed: boolean
	/** Last update timestamp */
	lastUpdated: string
}

/**
 * Transformer for ETG hotel dump data to Payload-compatible format.
 *
 * IMPORTANT NOTES:
 * - ETG dumps are single-locale. The transformer stores data under the specified locale key.
 * - Description content is NOT indexed (ETG compliance).
 * - Prefers `hid` over deprecated `id`, `images_ext` over `images`, `rg_ext` over legacy.
 */
export class HotelDumpTransformer {
	/**
	 * Transform a single ETG hotel dump record to Payload format.
	 *
	 * @param hotel - Raw ETG hotel dump data
	 * @param locale - Target locale for localized fields ('ru' | 'en')
	 * @returns Payload-compatible hotel document
	 */
	transform(hotel: EtgHotelDump, locale: string): PayloadHotel {
		return {
			hid: hotel.hid,
			name: { [locale]: hotel.name ?? null },
			address: { [locale]: hotel.address ?? null },
			latitude: hotel.latitude ?? null,
			longitude: hotel.longitude ?? null,
			kind: hotel.kind ?? null,
			starRating: hotel.star_rating ?? null,
			checkInTime: this.formatTime(hotel.check_in_time),
			checkOutTime: this.formatTime(hotel.check_out_time),
			amenityGroups: hotel.amenity_groups ?? null,
			imagesExt: hotel.images_ext ?? null,
			metapolicyStruct: hotel.metapolicy_struct ?? null,
			etgRegionId: hotel.region?.id ?? null,
			roomGroups: this.transformRoomGroups(hotel.room_groups ?? [], locale),
			isClosed: hotel.is_closed === true || hotel.deleted === true,
			lastUpdated: new Date().toISOString(),
		}
	}

	/**
	 * Transform a batch of ETG hotel dump records.
	 *
	 * @param hotels - Array of raw ETG hotel dump records
	 * @param locale - Target locale for localized fields ('ru' | 'en')
	 * @returns Array of Payload-compatible hotel documents
	 */
	transformBatch(hotels: EtgHotelDump[], locale: string): PayloadHotel[] {
		return hotels.map((hotel) => this.transform(hotel, locale))
	}

	/**
	 * Transform room groups to Payload block format.
	 */
	private transformRoomGroups(
		roomGroups: EtgRoomGroupDump[],
		locale: string,
	): PayloadRoomGroupBlock[] {
		return roomGroups.map((rg) => ({
			blockType: 'etg-room-group' as const,
			roomGroupId: rg.room_group_id ?? null,
			name: { [locale]: rg.name ?? null },
			imagesExt: rg.images_ext ?? null,
			amenities: rg.room_amenities ?? null,
			rgExt: rg.rg_ext ?? null,
		}))
	}

	/**
	 * Format ETG time string (HH:MM:SS) to Payload format (HH:MM).
	 * Handles null/undefined gracefully.
	 */
	private formatTime(time: string | null | undefined): string | null {
		if (!time) return null
		// ETG format: "14:00:00" -> Payload format: "14:00"
		const parts = time.split(':')
		if (parts.length >= 2) {
			return `${parts[0]}:${parts[1]}`
		}
		return time
	}
}

/**
 * Singleton transformer instance for convenience
 */
export const hotelDumpTransformer = new HotelDumpTransformer()
