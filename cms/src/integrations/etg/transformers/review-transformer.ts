// cms/src/integrations/etg/transformers/review-transformer.ts

import type { EtgReviewDump, EtgReview } from '../types/review'

/**
 * Single review in Payload format (filtered and cleaned)
 */
export interface PayloadReview {
	/** Review unique ID */
	id: string
	/** Author name */
	author: string
	/** Review rating (0-10 scale) */
	rating: number
	/** Positive feedback text */
	positive?: string | null
	/** Negative feedback text */
	negative?: string | null
	/** Stay date (YYYY-MM format) */
	stayDate?: string | null
	/** Room name */
	roomName?: string | null
	/** Trip type (business, leisure, family, etc.) */
	tripType?: string | null
	/** Review source (booking.com, expedia, etc.) */
	source: string
}

/**
 * Payload-compatible review record structure
 * Matches the EtgReviews collection schema
 */
export interface PayloadReviewRecord {
	/** ETG Hotel ID (primary identifier) */
	hid: number
	/** Array of reviews (JSON, filtered - no TripAdvisor) */
	reviews: PayloadReview[]
	/** Review count (after filtering) */
	reviewCount: number
	/** Average rating (recalculated after filtering) */
	averageRating: number
	/** Last update timestamp */
	lastUpdated: string
}

/**
 * Sources that must be excluded from reviews per ETG compliance
 */
const EXCLUDED_SOURCES = ['tripadvisor'] as const

/**
 * Transformer for ETG review dump data to Payload-compatible format.
 *
 * CRITICAL: TripAdvisor reviews CANNOT be displayed per ETG compliance.
 * This transformer filters them out and recalculates statistics.
 */
export class ReviewDumpTransformer {
	/**
	 * Transform a single ETG review dump record to Payload format.
	 * Filters out TripAdvisor reviews and recalculates stats.
	 *
	 * @param record - Raw ETG review dump data (all reviews for a hotel)
	 * @returns Payload-compatible review record, or null if no valid reviews remain
	 */
	transform(record: EtgReviewDump): PayloadReviewRecord | null {
		// Filter out TripAdvisor reviews (CRITICAL: ETG compliance requirement)
		const filteredReviews = this.filterReviews(record.reviews)

		// Calculate new statistics after filtering
		const reviewCount = filteredReviews.length
		const averageRating = this.calculateAverageRating(filteredReviews)

		// Transform reviews to Payload format
		const reviews = filteredReviews.map((review) => this.transformReview(review))

		return {
			hid: record.hotel_id,
			reviews,
			reviewCount,
			averageRating,
			lastUpdated: new Date().toISOString(),
		}
	}

	/**
	 * Transform a batch of ETG review dump records.
	 *
	 * @param records - Array of raw ETG review dump records
	 * @returns Array of Payload-compatible review records (excludes null results)
	 */
	transformBatch(records: EtgReviewDump[]): PayloadReviewRecord[] {
		return records
			.map((record) => this.transform(record))
			.filter((record): record is PayloadReviewRecord => record !== null)
	}

	/**
	 * Filter out excluded review sources (TripAdvisor).
	 *
	 * CRITICAL: Per ETG compliance, TripAdvisor reviews CANNOT be displayed.
	 */
	private filterReviews(reviews: EtgReview[]): EtgReview[] {
		return reviews.filter(
			(review) => !EXCLUDED_SOURCES.includes(review.source?.toLowerCase() as any),
		)
	}

	/**
	 * Calculate average rating from filtered reviews.
	 * Returns 0 if no reviews.
	 */
	private calculateAverageRating(reviews: EtgReview[]): number {
		if (reviews.length === 0) {
			return 0
		}

		const sum = reviews.reduce((acc, review) => acc + (review.rating ?? 0), 0)
		const average = sum / reviews.length

		// Round to 1 decimal place
		return Math.round(average * 10) / 10
	}

	/**
	 * Transform a single ETG review to Payload format.
	 */
	private transformReview(review: EtgReview): PayloadReview {
		return {
			id: review.id,
			author: review.author,
			rating: review.rating,
			positive: review.positive ?? null,
			negative: review.negative ?? null,
			stayDate: review.stay_date ?? null,
			roomName: review.room_name ?? null,
			tripType: review.trip_type ?? null,
			source: review.source,
		}
	}
}

/**
 * Singleton transformer instance for convenience
 */
export const reviewDumpTransformer = new ReviewDumpTransformer()
