// cms/tests/unit/etg/collections.spec.ts
import { describe, it, expect } from 'vitest'
import { EtgHotels } from '@/collections/EtgHotels/config'
import { EtgReviews } from '@/collections/EtgReviews/config'
import { EtgPoi } from '@/collections/EtgPoi/config'
import { Cities } from '@/collections/Cities/config'
import { Countries } from '@/collections/Countries/config'
import type { Field, GroupField } from 'payload'

/**
 * Helper to find a field by name in a collection config.
 * Searches top-level fields only.
 */
function findField(fields: Field[], name: string): Field | undefined {
	return fields.find((f) => 'name' in f && f.name === name)
}

/**
 * Helper to find a field within a group field.
 */
function findFieldInGroup(groupField: GroupField, fieldName: string): Field | undefined {
	return groupField.fields.find((f) => 'name' in f && f.name === fieldName)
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

	describe('Cities hotels group', () => {
		it('has hotels.etgRegionId field', () => {
			const hotelsGroup = findField(Cities.fields, 'hotels') as GroupField | undefined
			expect(hotelsGroup).toBeDefined()
			expect(hotelsGroup?.type).toBe('group')

			const etgRegionId = findFieldInGroup(hotelsGroup!, 'etgRegionId')
			expect(etgRegionId).toBeDefined()
		})

		it('has hotels.etgRegionId indexed', () => {
			const hotelsGroup = findField(Cities.fields, 'hotels') as GroupField
			const etgRegionId = findFieldInGroup(hotelsGroup, 'etgRegionId')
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

	describe('Countries hotels group', () => {
		it('has hotels.etgRegionId field', () => {
			const hotelsGroup = findField(Countries.fields, 'hotels') as GroupField | undefined
			expect(hotelsGroup).toBeDefined()
			expect(hotelsGroup?.type).toBe('group')

			const etgRegionId = findFieldInGroup(hotelsGroup!, 'etgRegionId')
			expect(etgRegionId).toBeDefined()
		})

		it('has hotels.etgRegionId indexed', () => {
			const hotelsGroup = findField(Countries.fields, 'hotels') as GroupField
			const etgRegionId = findFieldInGroup(hotelsGroup, 'etgRegionId')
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
