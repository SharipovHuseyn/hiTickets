// cms/tests/int/etg/review-import.int.spec.ts

import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { ReviewDumpTransformer } from '@/integrations/etg/transformers/review-transformer'
import { ReviewDumpImporter } from '@/integrations/etg/importers/review-importer'
import type { EtgReviewDump, EtgReview } from '@/integrations/etg/types/review'

/**
 * Review Import Integration Tests
 *
 * Tests end-to-end review import to MongoDB.
 * Verifies idempotency, TripAdvisor filtering, and data integrity.
 *
 * Requirements:
 * - Running MongoDB instance (test database)
 */
describe('Review Import Integration (int)', () => {
	let payload: Payload
	let testHids: number[]

	// Sample review fixtures
	const createMockReview = (
		id: string,
		source: string,
		rating: number = 8,
	): EtgReview => ({
		id,
		author: `Author ${id}`,
		rating,
		positive: 'Great hotel!',
		negative: null,
		stay_date: '2024-01',
		room_name: 'Standard Room',
		trip_type: 'leisure',
		source,
	})

	const createMockReviewDump = (
		hotelId: number,
		reviews: EtgReview[],
	): EtgReviewDump => ({
		hotel_id: hotelId,
		reviews,
		review_count: reviews.length,
		average_rating:
			reviews.length > 0
				? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
				: 0,
	})

	// Test data: Hotels with reviews
	const testReviewDumps: EtgReviewDump[] = [
		createMockReviewDump(9000001, [
			createMockReview('r1', 'booking.com', 9),
			createMockReview('r2', 'expedia', 8),
			createMockReview('r3', 'tripadvisor', 10), // Should be filtered
		]),
		createMockReviewDump(9000002, [
			createMockReview('r4', 'hotels.com', 7),
			createMockReview('r5', 'booking.com', 8),
		]),
		createMockReviewDump(9000003, [
			createMockReview('r6', 'TripAdvisor', 9), // Should be filtered (case-insensitive)
			createMockReview('r7', 'TRIPADVISOR', 8), // Should be filtered (uppercase)
		]),
		createMockReviewDump(9000004, [
			createMockReview('r8', 'booking.com', 6),
		]),
	]

	beforeAll(async () => {
		const payloadConfig = await config
		payload = await getPayload({ config: payloadConfig })
		testHids = testReviewDumps.map((r) => r.hotel_id)
	})

	afterAll(async () => {
		if (payload && testHids.length > 0) {
			const db = (payload.db as any).collections['etg-reviews']
			await db.deleteMany({ hid: { $in: testHids } })
		}
	})

	beforeEach(async () => {
		if (payload && testHids.length > 0) {
			const db = (payload.db as any).collections['etg-reviews']
			await db.deleteMany({ hid: { $in: testHids } })
		}
	})

	describe('Initial Import', () => {
		it('imports all review records', async () => {
			const transformer = new ReviewDumpTransformer()
			const importer = new ReviewDumpImporter(payload, { batchSize: 10 })

			const transformed = testReviewDumps
				.map((r) => transformer.transform(r))
				.filter((r): r is NonNullable<typeof r> => r !== null)

			const stats = await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			expect(stats.total).toBe(4)
			expect(stats.errors).toBe(0)
			expect(stats.inserted).toBe(4)
		})

		it('filters out TripAdvisor reviews (ETG compliance)', async () => {
			const transformer = new ReviewDumpTransformer()
			const importer = new ReviewDumpImporter(payload)

			const transformed = testReviewDumps
				.map((r) => transformer.transform(r))
				.filter((r): r is NonNullable<typeof r> => r !== null)

			await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			// Check first hotel: had 3 reviews, 1 was TripAdvisor
			const db = (payload.db as any).collections['etg-reviews']
			const record1 = await db.findOne({ hid: 9000001 })

			expect(record1.reviewCount).toBe(2) // TripAdvisor filtered out
			expect(record1.reviews.every((r: any) => r.source !== 'tripadvisor')).toBe(true)
		})

		it('handles case-insensitive TripAdvisor filtering', async () => {
			const transformer = new ReviewDumpTransformer()
			const importer = new ReviewDumpImporter(payload)

			const transformed = testReviewDumps
				.map((r) => transformer.transform(r))
				.filter((r): r is NonNullable<typeof r> => r !== null)

			await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			// Hotel 9000003 only had TripAdvisor reviews (various cases)
			const db = (payload.db as any).collections['etg-reviews']
			const record3 = await db.findOne({ hid: 9000003 })

			expect(record3.reviewCount).toBe(0)
			expect(record3.reviews).toHaveLength(0)
		})

		it('recalculates average rating after filtering', async () => {
			const transformer = new ReviewDumpTransformer()
			const importer = new ReviewDumpImporter(payload)

			const transformed = testReviewDumps
				.map((r) => transformer.transform(r))
				.filter((r): r is NonNullable<typeof r> => r !== null)

			await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			// Hotel 9000001: reviews r1 (9) + r2 (8) = 8.5 average (TripAdvisor r3 filtered)
			const db = (payload.db as any).collections['etg-reviews']
			const record1 = await db.findOne({ hid: 9000001 })

			expect(record1.averageRating).toBe(8.5) // (9+8)/2
		})
	})

	describe('Idempotency', () => {
		it('second import does not create duplicates', async () => {
			const transformer = new ReviewDumpTransformer()
			const importer = new ReviewDumpImporter(payload)

			const transformed = testReviewDumps
				.map((r) => transformer.transform(r))
				.filter((r): r is NonNullable<typeof r> => r !== null)

			// First import
			await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			const db = (payload.db as any).collections['etg-reviews']
			const countAfterFirst = await db.countDocuments({ hid: { $in: testHids } })

			// Second import
			await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			const countAfterSecond = await db.countDocuments({ hid: { $in: testHids } })

			expect(countAfterSecond).toBe(countAfterFirst)
			expect(countAfterSecond).toBe(4)
		})

		it('re-import reports updates instead of inserts', async () => {
			const transformer = new ReviewDumpTransformer()
			const importer = new ReviewDumpImporter(payload)

			const transformed = testReviewDumps
				.map((r) => transformer.transform(r))
				.filter((r): r is NonNullable<typeof r> => r !== null)

			// First import
			const stats1 = await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			expect(stats1.inserted).toBe(4)

			// Second import
			const stats2 = await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			expect(stats2.inserted).toBe(0)
			expect(stats2.total).toBe(4)
		})
	})

	describe('Updates', () => {
		it('updates existing review records when data changes', async () => {
			const transformer = new ReviewDumpTransformer()
			const importer = new ReviewDumpImporter(payload)

			// First import
			const transformed = testReviewDumps
				.map((r) => transformer.transform(r))
				.filter((r): r is NonNullable<typeof r> => r !== null)

			await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			// Modify a review record and re-import
			const modifiedDumps = [...testReviewDumps]
			modifiedDumps[0] = createMockReviewDump(9000001, [
				createMockReview('r1', 'booking.com', 10), // Changed rating
				createMockReview('r_new', 'agoda', 9), // New review
			])

			const transformedModified = modifiedDumps
				.map((r) => transformer.transform(r))
				.filter((r): r is NonNullable<typeof r> => r !== null)

			await importer.importAll(
				(async function* () {
					for (const record of transformedModified) yield record
				})(),
			)

			// Verify update
			const db = (payload.db as any).collections['etg-reviews']
			const updated = await db.findOne({ hid: 9000001 })

			expect(updated.reviewCount).toBe(2)
			expect(updated.reviews.some((r: any) => r.id === 'r_new')).toBe(true)
		})
	})

	describe('Data Integrity', () => {
		it('stores review fields correctly', async () => {
			const transformer = new ReviewDumpTransformer()
			const importer = new ReviewDumpImporter(payload)

			const singleDump = createMockReviewDump(9000005, [
				{
					id: 'detailed-review',
					author: 'John Doe',
					rating: 9,
					positive: 'Excellent service',
					negative: 'Noisy location',
					stay_date: '2024-03',
					room_name: 'Deluxe Suite',
					trip_type: 'business',
					source: 'booking.com',
				},
			])

			// Add to cleanup
			testHids.push(9000005)

			const transformed = [transformer.transform(singleDump)].filter(
				(r): r is NonNullable<typeof r> => r !== null,
			)

			await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			const db = (payload.db as any).collections['etg-reviews']
			const imported = await db.findOne({ hid: 9000005 })

			expect(imported.reviews).toHaveLength(1)
			const review = imported.reviews[0]
			expect(review.id).toBe('detailed-review')
			expect(review.author).toBe('John Doe')
			expect(review.rating).toBe(9)
			expect(review.positive).toBe('Excellent service')
			expect(review.negative).toBe('Noisy location')
			expect(review.stayDate).toBe('2024-03')
			expect(review.roomName).toBe('Deluxe Suite')
			expect(review.tripType).toBe('business')
			expect(review.source).toBe('booking.com')
		})

		it('handles null/undefined optional fields', async () => {
			const transformer = new ReviewDumpTransformer()
			const importer = new ReviewDumpImporter(payload)

			const singleDump = createMockReviewDump(9000006, [
				{
					id: 'minimal-review',
					author: 'Anonymous',
					rating: 7,
					source: 'expedia',
					// All optional fields undefined
				},
			])

			testHids.push(9000006)

			const transformed = [transformer.transform(singleDump)].filter(
				(r): r is NonNullable<typeof r> => r !== null,
			)

			await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			const db = (payload.db as any).collections['etg-reviews']
			const imported = await db.findOne({ hid: 9000006 })

			expect(imported.reviews).toHaveLength(1)
			const review = imported.reviews[0]
			expect(review.positive).toBeNull()
			expect(review.negative).toBeNull()
			expect(review.stayDate).toBeNull()
		})
	})

	describe('Statistics Tracking', () => {
		it('tracks reviewsProcessed count correctly', async () => {
			const transformer = new ReviewDumpTransformer()
			const importer = new ReviewDumpImporter(payload)

			const transformed = testReviewDumps
				.map((r) => transformer.transform(r))
				.filter((r): r is NonNullable<typeof r> => r !== null)

			const stats = await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			// Total reviews after filtering:
			// Hotel 1: 2, Hotel 2: 2, Hotel 3: 0, Hotel 4: 1 = 5
			expect(stats.reviewsProcessed).toBe(5)
		})
	})
})
