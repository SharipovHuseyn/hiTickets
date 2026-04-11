// cms/tests/unit/etg/review-transformer.spec.ts

import { describe, it, expect, beforeEach } from 'vitest'
import {
	ReviewDumpTransformer,
	reviewDumpTransformer,
	type PayloadReviewRecord,
} from '@/integrations/etg/transformers/review-transformer'
import type { EtgReviewDump, EtgReview } from '@/integrations/etg/types/review'

// ---------------------------------------------------------------------------
// Test Fixtures
// ---------------------------------------------------------------------------

/**
 * Factory function to create a review with defaults.
 * Matches real ETG review dump structure.
 */
function createReview(overrides: Partial<EtgReview> = {}): EtgReview {
	return {
		id: Math.floor(Math.random() * 1_000_000),
		author: 'Test Author',
		review_plus: 'Great hotel!',
		review_minus: 'Nothing bad',
		created: '2024-01-15',
		room_name: 'Standard Room',
		trip_type: 'leisure',
		source: 'booking.com',
		adults: 2,
		children: 0,
		nights: 3,
		traveller_type: 'couple',
		...overrides,
	}
}

/**
 * Hotel with mixed review sources (including TripAdvisor)
 */
const HOTEL_MIXED_REVIEWS: EtgReviewDump = {
	hid: 12345,
	rating: 8.0,
	reviews: [
		createReview({ id: 1, source: 'booking.com' }),
		createReview({ id: 2, source: 'TripAdvisor' }), // Should be filtered
		createReview({ id: 3, source: 'expedia' }),
		createReview({ id: 4, source: 'tripadvisor' }), // Case-insensitive filter
		createReview({ id: 5, source: 'hotels.com' }),
	],
}

/**
 * Hotel with only TripAdvisor reviews
 */
const HOTEL_ONLY_TRIPADVISOR: EtgReviewDump = {
	hid: 11111,
	rating: 8.0,
	reviews: [
		createReview({ id: 10, source: 'TripAdvisor' }),
		createReview({ id: 11, source: 'tripadvisor' }),
		createReview({ id: 12, source: 'TRIPADVISOR' }),
	],
}

/**
 * Hotel with no TripAdvisor reviews
 */
const HOTEL_NO_TRIPADVISOR: EtgReviewDump = {
	hid: 22222,
	rating: 8.0,
	reviews: [
		createReview({ id: 20, source: 'booking.com' }),
		createReview({ id: 21, source: 'expedia' }),
		createReview({ id: 22, source: 'hotels.com' }),
	],
}

/**
 * Hotel with empty reviews array
 */
const HOTEL_EMPTY_REVIEWS: EtgReviewDump = {
	hid: 33333,
	rating: 0,
	reviews: [],
}

/**
 * Review with minimal/null optional fields
 */
const HOTEL_MINIMAL_REVIEWS: EtgReviewDump = {
	hid: 44444,
	rating: 7.0,
	reviews: [
		{
			id: 100,
			author: 'Anonymous',
			source: 'booking.com',
			// review_plus, review_minus, created, room_name, trip_type all undefined
		},
	],
}

// ---------------------------------------------------------------------------
// ReviewDumpTransformer.transform
// ---------------------------------------------------------------------------

describe('ReviewDumpTransformer', () => {
	let transformer: ReviewDumpTransformer

	beforeEach(() => {
		transformer = new ReviewDumpTransformer()
	})

	describe('transform', () => {
		it('transforms reviews array to payload format', () => {
			const result = transformer.transform(HOTEL_NO_TRIPADVISOR)

			expect(result).not.toBeNull()
			expect(result.hid).toBe(22222)
			expect(result.reviews).toHaveLength(3)
			expect(result.lastUpdated).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
		})

		it('filters out TripAdvisor reviews (CRITICAL: ETG compliance)', () => {
			const result = transformer.transform(HOTEL_MIXED_REVIEWS)

			expect(result).not.toBeNull()
			// Original has 5 reviews, 2 are TripAdvisor
			expect(result.reviews).toHaveLength(3)

			// Verify no TripAdvisor reviews remain
			const sources = result.reviews.map((r) => r.source?.toLowerCase())
			expect(sources).not.toContain('tripadvisor')
		})

		it('filters TripAdvisor case-insensitively', () => {
			const hotelVariedCase: EtgReviewDump = {
				hid: 55555,
				rating: 7.0,
				reviews: [
					createReview({ id: 30, source: 'TripAdvisor' }),
					createReview({ id: 31, source: 'tripadvisor' }),
					createReview({ id: 32, source: 'TRIPADVISOR' }),
					createReview({ id: 33, source: 'TriPaDvIsOr' }),
					createReview({ id: 34, source: 'booking.com' }),
				],
			}
			const result = transformer.transform(hotelVariedCase)

			expect(result.reviews).toHaveLength(1)
			expect(result.reviews[0].source).toBe('booking.com')
		})

		it('recalculates reviewCount after filtering', () => {
			const result = transformer.transform(HOTEL_MIXED_REVIEWS)

			// Original has 5 reviews, 2 TripAdvisor filtered → 3 remain
			expect(result.reviewCount).toBe(3)
		})

		it('uses overall rating from dump (ETG reviews have no per-review rating)', () => {
			const result = transformer.transform(HOTEL_MIXED_REVIEWS)

			// ETG reviews have no per-review numeric rating — falls back to dump rating
			expect(result.averageRating).toBe(8.0)
		})

		it('handles empty reviews array', () => {
			const result = transformer.transform(HOTEL_EMPTY_REVIEWS)

			expect(result).not.toBeNull()
			expect(result.hid).toBe(33333)
			expect(result.reviews).toEqual([])
			expect(result.reviewCount).toBe(0)
			expect(result.averageRating).toBe(0)
		})

		it('handles hotel with only TripAdvisor reviews', () => {
			const result = transformer.transform(HOTEL_ONLY_TRIPADVISOR)

			expect(result).not.toBeNull()
			expect(result.reviews).toEqual([])
			expect(result.reviewCount).toBe(0)
			// Falls back to dump-level rating when all reviews filtered
			expect(result.averageRating).toBe(8.0)
		})

		it('transforms review fields to camelCase Payload format', () => {
			const result = transformer.transform(HOTEL_NO_TRIPADVISOR)

			const firstReview = result.reviews[0]
			expect(firstReview.id).toBe(20)
			expect(firstReview.author).toBe('Test Author')
			expect(firstReview.reviewPlus).toBe('Great hotel!')
			expect(firstReview.reviewMinus).toBe('Nothing bad')
			expect(firstReview.created).toBe('2024-01-15')
			expect(firstReview.roomName).toBe('Standard Room')
			expect(firstReview.tripType).toBe('leisure')
			expect(firstReview.source).toBe('booking.com')
			expect(firstReview.travellerType).toBe('couple')
			expect(firstReview.adults).toBe(2)
			expect(firstReview.nights).toBe(3)
		})

		it('handles null/undefined optional fields in reviews', () => {
			const result = transformer.transform(HOTEL_MINIMAL_REVIEWS)

			const review = result.reviews[0]
			expect(review.reviewPlus).toBeNull()
			expect(review.reviewMinus).toBeNull()
			expect(review.created).toBeNull()
			expect(review.roomName).toBeNull()
			expect(review.tripType).toBeNull()
			expect(review.travellerType).toBeNull()
		})

		it('includes detailed_ratings from dump', () => {
			const hotelWithDetailedRatings: EtgReviewDump = {
				hid: 66666,
				rating: 8.5,
				detailed_ratings: {
					cleanness: 9,
					location: 8,
					price: 7,
					services: 8.5,
				},
				reviews: [createReview({ id: 40, source: 'booking.com' })],
			}
			const result = transformer.transform(hotelWithDetailedRatings)

			expect(result.detailedRatings).toEqual({
				cleanness: 9,
				location: 8,
				price: 7,
				services: 8.5,
			})
		})

		it('preserves hid from dump record', () => {
			const result = transformer.transform(HOTEL_NO_TRIPADVISOR)

			expect(result.hid).toBe(22222)
		})

		it('handles missing rating gracefully', () => {
			const hotelNoRating: EtgReviewDump = {
				hid: 77777,
				reviews: [createReview({ id: 50, source: 'booking.com' })],
			}
			const result = transformer.transform(hotelNoRating)

			expect(result.averageRating).toBeNull()
			expect(result.rating).toBeNull()
		})

		it('handles review with detailed breakdown', () => {
			const hotelWithDetailedReview: EtgReviewDump = {
				hid: 88888,
				rating: 9.0,
				reviews: [
					createReview({
						id: 60,
						source: 'booking.com',
						detailed: {
							cleanness: 10,
							location: 9,
							services: 8,
						},
					}),
				],
			}
			const result = transformer.transform(hotelWithDetailedReview)

			expect(result.reviews[0].detailed).toEqual({
				cleanness: 10,
				location: 9,
				services: 8,
			})
		})
	})

	describe('transformBatch', () => {
		it('transforms array of review records', () => {
			const results = transformer.transformBatch([HOTEL_NO_TRIPADVISOR, HOTEL_MIXED_REVIEWS])

			expect(results).toHaveLength(2)
			expect(results[0].hid).toBe(22222)
			expect(results[1].hid).toBe(12345)
		})

		it('returns empty array for empty input', () => {
			const results = transformer.transformBatch([])

			expect(results).toEqual([])
		})

		it('filters TripAdvisor reviews in batch processing', () => {
			const results = transformer.transformBatch([HOTEL_MIXED_REVIEWS, HOTEL_ONLY_TRIPADVISOR])

			// First hotel: 5 reviews, 2 TripAdvisor filtered → 3 remain
			expect(results[0].reviewCount).toBe(3)

			// Second hotel: all TripAdvisor → 0 remain
			expect(results[1].reviewCount).toBe(0)
		})

		it('preserves order of input records', () => {
			const results = transformer.transformBatch([
				HOTEL_EMPTY_REVIEWS,
				HOTEL_NO_TRIPADVISOR,
				HOTEL_MIXED_REVIEWS,
			])

			expect(results[0].hid).toBe(33333)
			expect(results[1].hid).toBe(22222)
			expect(results[2].hid).toBe(12345)
		})
	})

	describe('singleton instance', () => {
		it('reviewDumpTransformer is an instance of ReviewDumpTransformer', () => {
			expect(reviewDumpTransformer).toBeInstanceOf(ReviewDumpTransformer)
		})

		it('singleton works correctly', () => {
			const result = reviewDumpTransformer.transform(HOTEL_NO_TRIPADVISOR)
			expect(result.hid).toBe(22222)
		})
	})
})
