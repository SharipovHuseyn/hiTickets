// cms/tests/unit/etg/hotel-transformer.spec.ts

import { describe, it, expect, beforeEach } from 'vitest'
import {
	HotelDumpTransformer,
	hotelDumpTransformer,
	type PayloadHotel,
} from '@/integrations/etg/transformers/hotel-transformer'
import type { EtgHotelDump, EtgRoomGroupDump, EtgAmenityGroup, EtgImageExt } from '@/integrations/etg/types/hotel'

// ---------------------------------------------------------------------------
// Test Fixtures
// ---------------------------------------------------------------------------

/**
 * Complete hotel fixture with all fields populated
 */
const FULL_HOTEL: EtgHotelDump = {
	hid: 12345,
	name: 'Test Hotel',
	address: '123 Test Street',
	latitude: 55.75,
	longitude: 37.62,
	kind: 'Hotel',
	star_rating: 4,
	check_in_time: '14:00:00',
	check_out_time: '12:00:00',
	amenity_groups: [
		{ group_name: 'General', amenities: ['WiFi', 'Parking'], non_free_amenities: [] },
	],
	images_ext: [
		{ url: 'https://example.com/{size}/photo1.jpg', category_slug: 'outside' },
		{ url: 'https://example.com/{size}/photo2.jpg', category_slug: 'guest_rooms' },
	],
	metapolicy_struct: {
		internet: [],
		visa: { visa_support: 'available' },
	},
	region: {
		id: 100,
		type: 'City',
		name: 'Moscow',
		country_code: 'RU',
	},
	room_groups: [
		{
			room_group_id: 1,
			name: 'Standard Room',
			images_ext: [{ url: 'https://example.com/{size}/room1.jpg', category_slug: 'guest_rooms' }],
			room_amenities: ['air_conditioning', 'tv'],
			rg_ext: {
				class: 3,
				quality: 2,
				sex: 0,
				bathroom: 2,
				bedding: 1,
				family: 0,
				capacity: 2,
				club: 0,
				bedrooms: 1,
				balcony: 0,
				floor: 0,
				view: 0,
			},
		},
		{
			room_group_id: 2,
			name: 'Deluxe Room',
			images_ext: [],
			room_amenities: ['minibar', 'safe'],
			rg_ext: {
				class: 4,
				quality: 3,
				sex: 0,
				bathroom: 2,
				bedding: 2,
				family: 1,
				capacity: 3,
				club: 0,
				bedrooms: 1,
				balcony: 1,
				floor: 0,
				view: 1,
			},
		},
	],
}

/**
 * Minimal hotel fixture with only required fields
 */
const MINIMAL_HOTEL: EtgHotelDump = {
	hid: 99999,
	name: 'Minimal Hotel',
	latitude: 48.85,
	longitude: 2.35,
	kind: 'Hostel',
	star_rating: null,
	check_in_time: '15:00',
	check_out_time: '11:00',
	region: {
		id: 200,
		type: 'City',
		name: 'Paris',
		country_code: 'FR',
	},
}

/**
 * Hotel marked as deleted
 */
const DELETED_HOTEL: EtgHotelDump = {
	...MINIMAL_HOTEL,
	hid: 88888,
	deleted: true,
}

/**
 * Hotel marked as is_closed
 */
const CLOSED_HOTEL: EtgHotelDump = {
	...MINIMAL_HOTEL,
	hid: 77777,
	is_closed: true,
}

// ---------------------------------------------------------------------------
// HotelDumpTransformer.transform
// ---------------------------------------------------------------------------

describe('HotelDumpTransformer', () => {
	let transformer: HotelDumpTransformer

	beforeEach(() => {
		transformer = new HotelDumpTransformer()
	})

	describe('transform', () => {
		it('transforms basic hotel fields correctly', () => {
			const result = transformer.transform(FULL_HOTEL, 'en')

			expect(result.hid).toBe(12345)
			expect(result.latitude).toBe(55.75)
			expect(result.longitude).toBe(37.62)
			expect(result.kind).toBe('Hotel')
			expect(result.starRating).toBe(4)
			expect(result.isClosed).toBe(false)
			expect(result.lastUpdated).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
		})

		it('handles null/missing optional fields', () => {
			const result = transformer.transform(MINIMAL_HOTEL, 'ru')

			expect(result.starRating).toBeNull()
			expect(result.amenityGroups).toBeNull()
			expect(result.imagesExt).toBeNull()
			expect(result.metapolicyStruct).toBeNull()
			expect(result.address).toEqual({ ru: null })
		})

		it('sets isClosed=true when deleted=true', () => {
			const result = transformer.transform(DELETED_HOTEL, 'en')

			expect(result.isClosed).toBe(true)
		})

		it('sets isClosed=true when is_closed=true', () => {
			const result = transformer.transform(CLOSED_HOTEL, 'en')

			expect(result.isClosed).toBe(true)
		})

		it('sets isClosed=false when both deleted and is_closed are absent', () => {
			const result = transformer.transform(MINIMAL_HOTEL, 'en')

			expect(result.isClosed).toBe(false)
		})

		it('sets isClosed=true when both deleted=true and is_closed=true', () => {
			const bothClosedHotel: EtgHotelDump = {
				...MINIMAL_HOTEL,
				hid: 66666,
				deleted: true,
				is_closed: true,
			}
			const result = transformer.transform(bothClosedHotel, 'en')

			expect(result.isClosed).toBe(true)
		})

		it('formats time from HH:MM:SS to HH:MM', () => {
			const result = transformer.transform(FULL_HOTEL, 'en')

			expect(result.checkInTime).toBe('14:00')
			expect(result.checkOutTime).toBe('12:00')
		})

		it('handles time already in HH:MM format (no seconds)', () => {
			const hotelWithShortTime: EtgHotelDump = {
				...MINIMAL_HOTEL,
				check_in_time: '15:00',
				check_out_time: '11:00',
			}
			const result = transformer.transform(hotelWithShortTime, 'en')

			expect(result.checkInTime).toBe('15:00')
			expect(result.checkOutTime).toBe('11:00')
		})

		it('returns null for null/undefined check-in/check-out times', () => {
			const hotelNoTimes: EtgHotelDump = {
				...MINIMAL_HOTEL,
				check_in_time: null as any,
				check_out_time: undefined as any,
			}
			const result = transformer.transform(hotelNoTimes, 'en')

			expect(result.checkInTime).toBeNull()
			expect(result.checkOutTime).toBeNull()
		})

		it('transforms room_groups to block format', () => {
			const result = transformer.transform(FULL_HOTEL, 'en')

			expect(result.roomGroups).toHaveLength(2)

			const firstRoom = result.roomGroups[0]
			expect(firstRoom.blockType).toBe('etg-room-group')
			expect(firstRoom.roomGroupId).toBe(1)
			expect(firstRoom.name).toEqual({ en: 'Standard Room' })
			expect(firstRoom.imagesExt).toHaveLength(1)
			expect(firstRoom.amenities).toEqual(['air_conditioning', 'tv'])
			expect(firstRoom.rgExt?.class).toBe(3)
		})

		it('handles empty room_groups array', () => {
			const hotelNoRooms: EtgHotelDump = {
				...MINIMAL_HOTEL,
				room_groups: [],
			}
			const result = transformer.transform(hotelNoRooms, 'en')

			expect(result.roomGroups).toEqual([])
		})

		it('handles missing room_groups (undefined)', () => {
			const result = transformer.transform(MINIMAL_HOTEL, 'en')

			expect(result.roomGroups).toEqual([])
		})

		it('handles room_group with missing optional fields', () => {
			const hotelWithMinimalRoom: EtgHotelDump = {
				...MINIMAL_HOTEL,
				room_groups: [
					{
						room_group_id: 10,
						name: 'Basic Room',
						// images_ext, room_amenities, rg_ext all undefined
					},
				],
			}
			const result = transformer.transform(hotelWithMinimalRoom, 'en')

			expect(result.roomGroups).toHaveLength(1)
			expect(result.roomGroups[0].roomGroupId).toBe(10)
			expect(result.roomGroups[0].name).toEqual({ en: 'Basic Room' })
			expect(result.roomGroups[0].imagesExt).toBeNull()
			expect(result.roomGroups[0].amenities).toBeNull()
			expect(result.roomGroups[0].rgExt).toBeNull()
		})

		it('extracts etgRegionId from nested region object', () => {
			const result = transformer.transform(FULL_HOTEL, 'en')

			expect(result.etgRegionId).toBe(100)
		})

		it('handles missing region (returns null etgRegionId)', () => {
			const hotelNoRegion: EtgHotelDump = {
				...MINIMAL_HOTEL,
				region: undefined as any,
			}
			const result = transformer.transform(hotelNoRegion, 'en')

			expect(result.etgRegionId).toBeNull()
		})

		it('stores name under requested locale key (en)', () => {
			const result = transformer.transform(FULL_HOTEL, 'en')

			expect(result.name).toEqual({ en: 'Test Hotel' })
			expect(result.address).toEqual({ en: '123 Test Street' })
		})

		it('stores name under requested locale key (ru)', () => {
			const result = transformer.transform(FULL_HOTEL, 'ru')

			expect(result.name).toEqual({ ru: 'Test Hotel' })
			expect(result.address).toEqual({ ru: '123 Test Street' })
		})

		it('preserves amenityGroups structure from ETG dump', () => {
			const result = transformer.transform(FULL_HOTEL, 'en')

			expect(result.amenityGroups).toHaveLength(1)
			expect(result.amenityGroups![0].group_name).toBe('General')
			expect(result.amenityGroups![0].amenities).toContain('WiFi')
		})

		it('preserves imagesExt structure from ETG dump', () => {
			const result = transformer.transform(FULL_HOTEL, 'en')

			expect(result.imagesExt).toHaveLength(2)
			expect(result.imagesExt![0].category_slug).toBe('outside')
		})

		it('preserves metapolicyStruct from ETG dump', () => {
			const result = transformer.transform(FULL_HOTEL, 'en')

			expect(result.metapolicyStruct).toBeDefined()
			expect(result.metapolicyStruct?.visa?.visa_support).toBe('available')
		})
	})

	describe('transformBatch', () => {
		it('transforms array of hotels', () => {
			const results = transformer.transformBatch([FULL_HOTEL, MINIMAL_HOTEL], 'en')

			expect(results).toHaveLength(2)
			expect(results[0].hid).toBe(12345)
			expect(results[1].hid).toBe(99999)
		})

		it('returns empty array for empty input', () => {
			const results = transformer.transformBatch([], 'en')

			expect(results).toEqual([])
		})

		it('applies locale consistently across all hotels', () => {
			const results = transformer.transformBatch([FULL_HOTEL, MINIMAL_HOTEL], 'ru')

			expect(results[0].name).toEqual({ ru: 'Test Hotel' })
			expect(results[1].name).toEqual({ ru: 'Minimal Hotel' })
		})

		it('preserves order of input hotels', () => {
			const results = transformer.transformBatch([MINIMAL_HOTEL, FULL_HOTEL, DELETED_HOTEL], 'en')

			expect(results[0].hid).toBe(99999)
			expect(results[1].hid).toBe(12345)
			expect(results[2].hid).toBe(88888)
		})
	})

	describe('singleton instance', () => {
		it('hotelDumpTransformer is an instance of HotelDumpTransformer', () => {
			expect(hotelDumpTransformer).toBeInstanceOf(HotelDumpTransformer)
		})

		it('singleton works correctly', () => {
			const result = hotelDumpTransformer.transform(FULL_HOTEL, 'en')
			expect(result.hid).toBe(12345)
		})
	})
})
