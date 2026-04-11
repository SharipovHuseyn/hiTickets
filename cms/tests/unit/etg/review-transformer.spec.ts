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
 * Factory function to create a review with defaults
 */
function createReview(overrides: Partial<EtgReview> = {}): EtgReview {
	return {
		id: 'review_' + Math.random().toString(36).slice(2, 10),
		author: 'Test Author',
		rating: 8.5,
		positive: 'Great hotel!',
		negative: 'Nothing bad',
		stay_date: '2024-01',
		room_name: 'Standard Room',
		trip_type: 'leisure',
		source: 'booking.com',
		...overrides,
	}
}

/**
 * Hotel with mixed review sources (including TripAdvisor)
 */
const HOTEL_MIXED_REVIEWS: EtgReviewDump = {
	hotel_id: 12345,
	reviews: [
		createReview({ id: 'r1', source: 'booking.com', rating: 9 }),
		createReview({ id: 'r2', source: 'TripAdvisor', rating: 8 }), // Should be filtered
		createReview({ id: 'r3', source: 'expedia', rating: 7 }),
		createReview({ id: 'r4', source: 'tripadvisor', rating: 10 }), // Case-insensitive filter
		createReview({ id: 'r5', source: 'hotels.com', rating: 6 }),
	],
	review_count: 5,
	average_rating: 8.0,
}

/**
 * Hotel with only TripAdvisor reviews
 */
const HOTEL_ONLY_TRIPADVISOR: EtgReviewDump = {
	hotel_id: 11111,
	reviews: [
		createReview({ id: 't1', source: 'TripAdvisor', rating: 9 }),
		createReview({ id: 't2', source: 'tripadvisor', rating: 8 }),
		createReview({ id: 't3', source: 'TRIPADVISOR', rating: 7 }),
	],
	review_count: 3,
	average_rating: 8.0,
}

/**
 * Hotel with no TripAdvisor reviews
 */
const HOTEL_NO_TRIPADVISOR: EtgReviewDump = {
	hotel_id: 22222,
	reviews: [
		createReview({ id: 'b1', source: 'booking.com', rating: 9 }),
		createReview({ id: 'e1', source: 'expedia', rating: 8 }),
		createReview({ id: 'h1', source: 'hotels.com', rating: 7 }),
	],
	review_count: 3,
	average_rating: 8.0,
}

/**
 * Hotel with empty reviews array
 */
const HOTEL_EMPTY_REVIEWS: EtgReviewDump = {
	hotel_id: 33333,
	reviews: [],
	review_count: 0,
	average_rating: 0,
}

/**
 * Review with minimal/null optional fields
 */
const HOTEL_MINIMAL_REVIEWS: EtgReviewDump = {
	hotel_id: 44444,
	reviews: [
		{
			id: 'min1',
			author: 'Anonymous',
			rating: 7,
			source: 'booking.com',
			// positive, negative, stay_date, room_name, trip_type all undefined
		},
	],
	review_count: 1,
	average_rating: 7.0,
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
			expect(result!.hid).toBe(22222)
			expect(result!.reviews).toHaveLength(3)
			expect(result!.lastUpdated).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
		})

		it('filters out TripAdvisor reviews (CRITICAL: ETG compliance)', () => {
			const result = transformer.transform(HOTEL_MIXED_REVIEWS)

			expect(result).not.toBeNull()
			// Original has 5 reviews, 2 are TripAdvisor
			expect(result!.reviews).toHaveLength(3)

			// Verify no TripAdvisor reviews remain
			const sources = result!.reviews.map((r) => r.source.toLowerCase())
			expect(sources).not.toContain('tripadvisor')
		})

		it('filters TripAdvisor case-insensitively', () => {
			const hotelVariedCase: EtgReviewDump = {
				hotel_id: 55555,
				reviews: [
					createReview({ id: 'ta1', source: 'TripAdvisor', rating: 9 }),
					createReview({ id: 'ta2', source: 'tripadvisor', rating: 8 }),
					createReview({ id: 'ta3', source: 'TRIPADVISOR', rating: 7 }),
					createReview({ id: 'ta4', source: 'TriPaDvIsOr', rating: 6 }),
					createReview({ id: 'ok1', source: 'booking.com', rating: 5 }),
				],
				review_count: 5,
				average_rating: 7.0,
			}
			const result = transformer.transform(hotelVariedCase)

			expect(result!.reviews).toHaveLength(1)
			expect(result!.reviews[0].source).toBe('booking.com')
		})

		it('recalculates reviewCount after filtering', () => {
			const result = transformer.transform(HOTEL_MIXED_REVIEWS)

			// Original review_count was 5, after filtering should be 3
			expect(result!.reviewCount).toBe(3)
		})

		it('recalculates averageRating after filtering', () => {
			const result = transformer.transform(HOTEL_MIXED_REVIEWS)

			// Remaining reviews: 9, 7, 6 (booking.com, expedia, hotels.com)
			// Average: (9 + 7 + 6) / 3 = 7.333... → rounded to 7.3
			expect(result!.averageRating).toBeCloseTo(7.3, 1)
		})

		it('handles empty reviews array', () => {
			const result = transformer.transform(HOTEL_EMPTY_REVIEWS)

			expect(result).not.toBeNull()
			expect(result!.hid).toBe(33333)
			expect(result!.reviews).toEqual([])
			expect(result!.reviewCount).toBe(0)
			expect(result!.averageRating).toBe(0)
		})

		it('handles hotel with only TripAdvisor reviews', () => {
			const result = transformer.transform(HOTEL_ONLY_TRIPADVISOR)

			expect(result).not.toBeNull()
			expect(result!.reviews).toEqual([])
			expect(result!.reviewCount).toBe(0)
			expect(result!.averageRating).toBe(0)
		})

		it('transforms review fields correctly', () => {
			const result = transformer.transform(HOTEL_NO_TRIPADVISOR)

			const firstReview = result!.reviews[0]
			expect(firstReview.id).toBe('b1')
			expect(firstReview.author).toBe('Test Author')
			expect(firstReview.rating).toBe(9)
			expect(firstReview.positive).toBe('Great hotel!')
			expect(firstReview.negative).toBe('Nothing bad')
			expect(firstReview.stayDate).toBe('2024-01')
			expect(firstReview.roomName).toBe('Standard Room')
			expect(firstReview.tripType).toBe('leisure')
			expect(firstReview.source).toBe('booking.com')
		})

		it('handles null/undefined optional fields in reviews', () => {
			const result = transformer.transform(HOTEL_MINIMAL_REVIEWS)

			const review = result!.reviews[0]
			expect(review.positive).toBeNull()
			expect(review.negative).toBeNull()
			expect(review.stayDate).toBeNull()
			expect(review.roomName).toBeNull()
			expect(review.tripType).toBeNull()
		})

		it('rounds averageRating to 1 decimal place', () => {
			const hotelWithDecimalRatings: EtgReviewDump = {
				hotel_id: 66666,
				reviews: [
					createReview({ id: 'd1', source: 'booking.com', rating: 8.333 }),
					createReview({ id: 'd2', source: 'expedia', rating: 7.666 }),
				],
				review_count: 2,
				average_rating: 8.0,
			}
			const result = transformer.transform(hotelWithDecimalRatings)

			// (8.333 + 7.666) / 2 = 7.9995 → rounded to 8.0
			expect(result!.averageRating).toBe(8)
		})

		it('preserves hotel_id as hid in transformed record', () => {
			const result = transformer.transform(HOTEL_NO_TRIPADVISOR)

			expect(result!.hid).toBe(22222)
		})

		it('handles reviews with rating 0', () => {
			const hotelWithZeroRating: EtgReviewDump = {
				hotel_id: 77777,
				reviews: [
					createReview({ id: 'z1', source: 'booking.com', rating: 0 }),
					createReview({ id: 'z2', source: 'expedia', rating: 10 }),
				],
				review_count: 2,
				average_rating: 5.0,
			}
			const result = transformer.transform(hotelWithZeroRating)

			expect(result!.averageRating).toBe(5)
			expect(result!.reviews[0].rating).toBe(0)
		})

		it('handles review with null rating', () => {
			const hotelWithNullRating: EtgReviewDump = {
				hotel_id: 88888,
				reviews: [
					createReview({ id: 'n1', source: 'booking.com', rating: null as any }),
					createReview({ id: 'n2', source: 'expedia', rating: 8 }),
				],
				review_count: 2,
				average_rating: 8.0,
			}
			const result = transformer.transform(hotelWithNullRating)

			// null treated as 0 in average calculation: (0 + 8) / 2 = 4
			expect(result!.averageRating).toBe(4)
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
			expect(result!.hid).toBe(22222)
		})
	})
})
