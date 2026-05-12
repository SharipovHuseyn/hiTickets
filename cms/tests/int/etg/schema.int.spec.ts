import { describe, it, expect } from 'vitest'
import { EtgHotels } from '@/collections/EtgHotels/config'
import { EtgReviews } from '@/collections/EtgReviews/config'
import { EtgPoi } from '@/collections/EtgPoi/config'

/**
 * ETG Schema Integration Smoke Tests
 *
 * Verifies that ETG collection configs are valid and compatible with Payload CMS.
 * These tests validate collection structure without requiring a database connection.
 */
describe('ETG Schema Integration (int)', () => {
	describe('EtgHotels collection', () => {
		it('has valid Payload collection structure', () => {
			expect(EtgHotels.slug).toBe('etg-hotels')
			expect(EtgHotels.fields).toBeDefined()
			expect(Array.isArray(EtgHotels.fields)).toBe(true)
			expect(EtgHotels.fields.length).toBeGreaterThan(0)
		})

		it('has required hid field with proper configuration', () => {
			const hidField = EtgHotels.fields.find(
				(f) => 'name' in f && f.name === 'hid',
			)
			expect(hidField).toBeDefined()
			expect(hidField).toMatchObject({
				name: 'hid',
				type: 'number',
				required: true,
				unique: true,
				index: true,
			})
		})

		it('has localized name field', () => {
			const nameField = EtgHotels.fields.find(
				(f) => 'name' in f && f.name === 'name',
			)
			expect(nameField).toBeDefined()
			expect(nameField).toMatchObject({
				name: 'name',
				type: 'text',
				required: true,
				localized: true,
			})
		})

		it('has admin configuration for UI', () => {
			expect(EtgHotels.admin).toBeDefined()
			expect(EtgHotels.admin?.useAsTitle).toBe('name')
			expect(EtgHotels.admin?.group).toBe('Отели')
		})

		it('has read access configured', () => {
			expect(EtgHotels.access?.read).toBeDefined()
			expect(typeof EtgHotels.access?.read).toBe('function')
		})
	})

	describe('EtgReviews collection', () => {
		it('has valid Payload collection structure', () => {
			expect(EtgReviews.slug).toBe('etg-reviews')
			expect(EtgReviews.fields).toBeDefined()
			expect(Array.isArray(EtgReviews.fields)).toBe(true)
			expect(EtgReviews.fields.length).toBeGreaterThan(0)
		})

		it('has required hid field linking to EtgHotels', () => {
			const hidField = EtgReviews.fields.find(
				(f) => 'name' in f && f.name === 'hid',
			)
			expect(hidField).toBeDefined()
			expect(hidField).toMatchObject({
				name: 'hid',
				type: 'number',
				required: true,
				unique: true,
				index: true,
			})
		})

		it('has reviews JSON field for storing review data', () => {
			const reviewsField = EtgReviews.fields.find(
				(f) => 'name' in f && f.name === 'reviews',
			)
			expect(reviewsField).toBeDefined()
			expect(reviewsField).toMatchObject({
				name: 'reviews',
				type: 'json',
			})
		})

		it('has indexed averageRating field for queries', () => {
			const ratingField = EtgReviews.fields.find(
				(f) => 'name' in f && f.name === 'averageRating',
			)
			expect(ratingField).toBeDefined()
			expect(ratingField).toMatchObject({
				name: 'averageRating',
				type: 'number',
				index: true,
			})
		})
	})

	describe('EtgPoi collection', () => {
		it('has valid Payload collection structure', () => {
			expect(EtgPoi.slug).toBe('etg-poi')
			expect(EtgPoi.fields).toBeDefined()
			expect(Array.isArray(EtgPoi.fields)).toBe(true)
			expect(EtgPoi.fields.length).toBeGreaterThan(0)
		})

		it('has required hid field linking to EtgHotels', () => {
			const hidField = EtgPoi.fields.find(
				(f) => 'name' in f && f.name === 'hid',
			)
			expect(hidField).toBeDefined()
			expect(hidField).toMatchObject({
				name: 'hid',
				type: 'number',
				required: true,
				unique: true,
				index: true,
			})
		})

		it('has pois JSON field for storing POI data', () => {
			const poisField = EtgPoi.fields.find(
				(f) => 'name' in f && f.name === 'pois',
			)
			expect(poisField).toBeDefined()
			expect(poisField).toMatchObject({
				name: 'pois',
				type: 'json',
			})
		})
	})

	describe('Collection registration compatibility', () => {
		it('all ETG collections have unique slugs', () => {
			const slugs = [EtgHotels.slug, EtgReviews.slug, EtgPoi.slug]
			const uniqueSlugs = new Set(slugs)
			expect(uniqueSlugs.size).toBe(slugs.length)
		})

		it('all ETG collections are in the same admin group', () => {
			expect(EtgHotels.admin?.group).toBe('Отели')
			expect(EtgReviews.admin?.group).toBe('Отели')
			expect(EtgPoi.admin?.group).toBe('Отели')
		})

		it('all ETG collections have public read access', () => {
			// Verify read access returns true (public read)
			expect(EtgHotels.access?.read?.({ req: {} } as any)).toBe(true)
			expect(EtgReviews.access?.read?.({ req: {} } as any)).toBe(true)
			expect(EtgPoi.access?.read?.({ req: {} } as any)).toBe(true)
		})
	})
})
