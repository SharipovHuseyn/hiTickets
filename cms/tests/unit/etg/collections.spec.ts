// cms/tests/unit/etg/collections.spec.ts
import { describe, it, expect } from 'vitest'
import { EtgHotels } from '@/collections/EtgHotels/config'
import { EtgReviews } from '@/collections/EtgReviews/config'
import { EtgPoi } from '@/collections/EtgPoi/config'
import { Cities } from '@/collections/Cities/config'
import { Countries } from '@/collections/Countries/config'
import type { Field } from 'payload'

/**
 * Helper to find a field by name in a collection config.
 * Searches top-level fields only.
 */
function findField(fields: Field[], name: string): Field | undefined {
	return fields.find((f) => 'name' in f && f.name === name)
}

/**
 * Helper to find a field within a collapsible field's fields array.
 */
function findFieldInCollapsible(fields: Field[], fieldName: string): Field | undefined {
	const collapsible = fields.find((f) => 'type' in f && f.type === 'collapsible')
	if (!collapsible || !('fields' in collapsible)) return undefined
	return (collapsible as { fields: Field[] }).fields.find((f) => 'name' in f && f.name === fieldName)
}

describe('ETG Collections Schema', () => {
	describe('EtgHotels', () => {
		it('has slug "etg-hotels"', () => {
			expect(EtgHotels.slug).toBe('etg-hotels')
		})

		it('has admin group "Отели"', () => {
			expect(EtgHotels.admin?.group).toBe('Отели')
		})

		describe('hid field', () => {
			it('exists and is required', () => {
				const hid = findField(EtgHotels.fields, 'hid')
				expect(hid).toBeDefined()
				expect(hid).toHaveProperty('required', true)
			})

			it('has unique constraint', () => {
				const hid = findField(EtgHotels.fields, 'hid')
				expect(hid).toHaveProperty('unique', true)
			})

			it('has index enabled', () => {
				const hid = findField(EtgHotels.fields, 'hid')
				expect(hid).toHaveProperty('index', true)
			})
		})

		describe('name field', () => {
			it('is localized', () => {
				const name = findField(EtgHotels.fields, 'name')
				expect(name).toBeDefined()
				expect(name).toHaveProperty('localized', true)
			})
		})

		describe('starRating field', () => {
			it('has index enabled', () => {
				const starRating = findField(EtgHotels.fields, 'starRating')
				expect(starRating).toBeDefined()
				expect(starRating).toHaveProperty('index', true)
			})
		})

		describe('isClosed field', () => {
			it('has index enabled', () => {
				const isClosed = findField(EtgHotels.fields, 'isClosed')
				expect(isClosed).toBeDefined()
				expect(isClosed).toHaveProperty('index', true)
			})
		})
	})

	describe('EtgReviews', () => {
		it('has slug "etg-reviews"', () => {
			expect(EtgReviews.slug).toBe('etg-reviews')
		})

		describe('hid field', () => {
			it('has unique constraint', () => {
				const hid = findField(EtgReviews.fields, 'hid')
				expect(hid).toBeDefined()
				expect(hid).toHaveProperty('unique', true)
			})

			it('has index enabled', () => {
				const hid = findField(EtgReviews.fields, 'hid')
				expect(hid).toHaveProperty('index', true)
			})
		})

		describe('averageRating field', () => {
			it('has index enabled', () => {
				const averageRating = findField(EtgReviews.fields, 'averageRating')
				expect(averageRating).toBeDefined()
				expect(averageRating).toHaveProperty('index', true)
			})
		})
	})

	describe('EtgPoi', () => {
		it('has slug "etg-poi"', () => {
			expect(EtgPoi.slug).toBe('etg-poi')
		})

		describe('hid field', () => {
			it('has unique constraint', () => {
				const hid = findField(EtgPoi.fields, 'hid')
				expect(hid).toBeDefined()
				expect(hid).toHaveProperty('unique', true)
			})

			it('has index enabled', () => {
				const hid = findField(EtgPoi.fields, 'hid')
				expect(hid).toHaveProperty('index', true)
			})
		})
	})

	describe('Cities ETG region (flat field)', () => {
		it('does not have a hotels group anymore', () => {
			const hotelsGroup = findField(Cities.fields, 'hotels')
			expect(hotelsGroup).toBeUndefined()
		})

		it('has flat etgRegionId field inside ETG collapsible', () => {
			const etgRegionId = findFieldInCollapsible(Cities.fields, 'etgRegionId')
			expect(etgRegionId).toBeDefined()
			expect(etgRegionId).toHaveProperty('type', 'number')
		})

		it('flat etgRegionId has index: true', () => {
			const etgRegionId = findFieldInCollapsible(Cities.fields, 'etgRegionId')
			expect(etgRegionId).toHaveProperty('index', true)
		})

		it('still has iataCode field (flight data not removed)', () => {
			const iataCode = findField(Cities.fields, 'iataCode')
			expect(iataCode).toBeDefined()
			expect(iataCode).toHaveProperty('type', 'text')
			expect(iataCode).toHaveProperty('required', true)
		})

		it('still has airports relationship field (flight data not removed)', () => {
			const airports = findField(Cities.fields, 'airports')
			expect(airports).toBeDefined()
			expect(airports).toHaveProperty('type', 'relationship')
		})
	})

	describe('Countries ETG region (flat field)', () => {
		it('does not have a hotels group anymore', () => {
			const hotelsGroup = findField(Countries.fields, 'hotels')
			expect(hotelsGroup).toBeUndefined()
		})

		it('has flat etgRegionId field inside ETG collapsible', () => {
			const etgRegionId = findFieldInCollapsible(Countries.fields, 'etgRegionId')
			expect(etgRegionId).toBeDefined()
			expect(etgRegionId).toHaveProperty('type', 'number')
		})

		it('flat etgRegionId has index: true', () => {
			const etgRegionId = findFieldInCollapsible(Countries.fields, 'etgRegionId')
			expect(etgRegionId).toHaveProperty('index', true)
		})

		it('still has isoCode field (core data not removed)', () => {
			const isoCode = findField(Countries.fields, 'isoCode')
			expect(isoCode).toBeDefined()
			expect(isoCode).toHaveProperty('type', 'text')
			expect(isoCode).toHaveProperty('required', true)
		})

		it('still has airports relationship field (flight data not removed)', () => {
			const airports = findField(Countries.fields, 'airports')
			expect(airports).toBeDefined()
			expect(airports).toHaveProperty('type', 'relationship')
		})
	})
})
