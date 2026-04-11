// cms/tests/unit/etg/poi-transformer.spec.ts

import { describe, it, expect, beforeEach } from 'vitest'
import {
	PoiDumpTransformer,
	poiDumpTransformer,
	type PayloadPoi,
} from '@/integrations/etg/transformers/poi-transformer'
import type { EtgPoiDump, EtgPoiItem } from '@/integrations/etg/types/poi'

// ---------------------------------------------------------------------------
// Test Fixtures
// ---------------------------------------------------------------------------

/**
 * Factory function to create a POI item with defaults
 */
function createPoiItem(overrides: Partial<EtgPoiItem> = {}): EtgPoiItem {
	return {
		poi_name: 'Red Square',
		poi_name_en: 'Red Square',
		poi_type: 'landmark',
		poi_subtype: 'square',
		distance: 500,
		...overrides,
	}
}

/**
 * Hotel with multiple POIs
 */
const HOTEL_WITH_POIS: EtgPoiDump = {
	hid: 12345,
	pois: [
		createPoiItem({
			poi_name: 'Красная площадь',
			poi_name_en: 'Red Square',
			poi_type: 'landmark',
			poi_subtype: 'square',
			distance: 200,
		}),
		createPoiItem({
			poi_name: 'Метро Охотный ряд',
			poi_name_en: 'Okhotny Ryad Metro',
			poi_type: 'transport',
			poi_subtype: 'metro_station',
			distance: 150,
		}),
		createPoiItem({
			poi_name: 'ГУМ',
			poi_name_en: 'GUM Department Store',
			poi_type: 'shopping',
			poi_subtype: 'mall',
			distance: 300,
		}),
	],
}

/**
 * Hotel with empty POIs array
 */
const HOTEL_EMPTY_POIS: EtgPoiDump = {
	hid: 22222,
	pois: [],
}

/**
 * Hotel with undefined pois (edge case)
 */
const HOTEL_UNDEFINED_POIS: EtgPoiDump = {
	hid: 33333,
	pois: undefined as any,
}

/**
 * Hotel with POI missing poi_name_en (optional field)
 */
const HOTEL_POI_NO_EN_NAME: EtgPoiDump = {
	hid: 44444,
	pois: [
		{
			poi_name: 'Local Landmark',
			poi_type: 'landmark',
			distance: 100,
			// poi_name_en intentionally omitted
		},
	],
}

/**
 * Hotel with POI missing poi_subtype (optional field)
 */
const HOTEL_POI_NO_SUBTYPE: EtgPoiDump = {
	hid: 55555,
	pois: [
		{
			poi_name: 'Beach',
			poi_name_en: 'Beach',
			poi_type: 'nature',
			// poi_subtype intentionally omitted
			distance: 50,
		},
	],
}

// ---------------------------------------------------------------------------
// PoiDumpTransformer.transform
// ---------------------------------------------------------------------------

describe('PoiDumpTransformer', () => {
	let transformer: PoiDumpTransformer

	beforeEach(() => {
		transformer = new PoiDumpTransformer()
	})

	describe('transform', () => {
		it('transforms POI array correctly', () => {
			const result = transformer.transform(HOTEL_WITH_POIS)

			expect(result.hid).toBe(12345)
			expect(result.pois).toHaveLength(3)
			expect(result.lastUpdated).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
		})

		it('handles empty pois array', () => {
			const result = transformer.transform(HOTEL_EMPTY_POIS)

			expect(result.hid).toBe(22222)
			expect(result.pois).toEqual([])
		})

		it('handles undefined pois (defaults to empty array)', () => {
			const result = transformer.transform(HOTEL_UNDEFINED_POIS)

			expect(result.hid).toBe(33333)
			expect(result.pois).toEqual([])
		})

		it('preserves poi_name and poi_name_en', () => {
			const result = transformer.transform(HOTEL_WITH_POIS)

			const firstPoi = result.pois[0]
			expect(firstPoi.poi_name).toBe('Красная площадь')
			expect(firstPoi.poi_name_en).toBe('Red Square')
		})

		it('preserves poi_type and poi_subtype', () => {
			const result = transformer.transform(HOTEL_WITH_POIS)

			const secondPoi = result.pois[1]
			expect(secondPoi.poi_type).toBe('transport')
			expect(secondPoi.poi_subtype).toBe('metro_station')
		})

		it('preserves distance in meters', () => {
			const result = transformer.transform(HOTEL_WITH_POIS)

			expect(result.pois[0].distance).toBe(200)
			expect(result.pois[1].distance).toBe(150)
			expect(result.pois[2].distance).toBe(300)
		})

		it('handles POI without poi_name_en (optional field)', () => {
			const result = transformer.transform(HOTEL_POI_NO_EN_NAME)

			expect(result.pois[0].poi_name).toBe('Local Landmark')
			expect(result.pois[0].poi_name_en).toBeUndefined()
		})

		it('handles POI without poi_subtype (optional field)', () => {
			const result = transformer.transform(HOTEL_POI_NO_SUBTYPE)

			expect(result.pois[0].poi_type).toBe('nature')
			expect(result.pois[0].poi_subtype).toBeUndefined()
		})

		it('preserves hid as primary identifier', () => {
			const result = transformer.transform(HOTEL_WITH_POIS)

			expect(result.hid).toBe(12345)
		})

		it('sets lastUpdated to current ISO timestamp', () => {
			const before = new Date().toISOString()
			const result = transformer.transform(HOTEL_WITH_POIS)
			const after = new Date().toISOString()

			// lastUpdated should be between before and after
			expect(result.lastUpdated >= before).toBe(true)
			expect(result.lastUpdated <= after).toBe(true)
		})

		it('preserves full POI structure for frontend rendering', () => {
			const result = transformer.transform(HOTEL_WITH_POIS)

			// Verify all POIs have complete structure
			for (const poi of result.pois) {
				expect(poi).toHaveProperty('poi_name')
				expect(poi).toHaveProperty('poi_type')
				expect(poi).toHaveProperty('distance')
			}
		})

		it('handles hotel with deprecated id field (uses hid)', () => {
			const hotelWithBothIds: EtgPoiDump = {
				id: 99999, // deprecated
				hid: 12345, // preferred
				pois: [createPoiItem()],
			}
			const result = transformer.transform(hotelWithBothIds)

			expect(result.hid).toBe(12345)
		})

		it('handles POI with zero distance', () => {
			const hotelWithZeroDistance: EtgPoiDump = {
				hid: 66666,
				pois: [createPoiItem({ distance: 0 })],
			}
			const result = transformer.transform(hotelWithZeroDistance)

			expect(result.pois[0].distance).toBe(0)
		})

		it('handles POI with large distance', () => {
			const hotelWithLargeDistance: EtgPoiDump = {
				hid: 77777,
				pois: [createPoiItem({ distance: 50000 })], // 50km
			}
			const result = transformer.transform(hotelWithLargeDistance)

			expect(result.pois[0].distance).toBe(50000)
		})
	})

	describe('transformBatch', () => {
		it('transforms array of POI records', () => {
			const results = transformer.transformBatch([HOTEL_WITH_POIS, HOTEL_EMPTY_POIS])

			expect(results).toHaveLength(2)
			expect(results[0].hid).toBe(12345)
			expect(results[0].pois).toHaveLength(3)
			expect(results[1].hid).toBe(22222)
			expect(results[1].pois).toEqual([])
		})

		it('returns empty array for empty input', () => {
			const results = transformer.transformBatch([])

			expect(results).toEqual([])
		})

		it('preserves order of input records', () => {
			const results = transformer.transformBatch([
				HOTEL_EMPTY_POIS,
				HOTEL_WITH_POIS,
				HOTEL_POI_NO_EN_NAME,
			])

			expect(results[0].hid).toBe(22222)
			expect(results[1].hid).toBe(12345)
			expect(results[2].hid).toBe(44444)
		})

		it('handles mixed POI states in batch', () => {
			const results = transformer.transformBatch([
				HOTEL_WITH_POIS,
				HOTEL_EMPTY_POIS,
				HOTEL_UNDEFINED_POIS,
			])

			expect(results[0].pois).toHaveLength(3)
			expect(results[1].pois).toHaveLength(0)
			expect(results[2].pois).toHaveLength(0)
		})
	})

	describe('singleton instance', () => {
		it('poiDumpTransformer is an instance of PoiDumpTransformer', () => {
			expect(poiDumpTransformer).toBeInstanceOf(PoiDumpTransformer)
		})

		it('singleton works correctly', () => {
			const result = poiDumpTransformer.transform(HOTEL_WITH_POIS)
			expect(result.hid).toBe(12345)
			expect(result.pois).toHaveLength(3)
		})
	})
})
