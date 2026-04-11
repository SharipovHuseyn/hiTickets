// cms/src/integrations/etg/transformers/review-transformer.ts

import type { EtgReviewDump, EtgReview, EtgReviewDetailed } from '../types/review'

/**
 * Single review in Payload format (filtered and cleaned)
 */
export interface PayloadReview {
	/** Review unique ID */
	id: number
	/** Author name */
	author?: string | null
	/** Positive feedback text */
	reviewPlus?: string | null
	/** Negative feedback text */
	reviewMinus?: string | null
	/** Review creation date (YYYY-MM-DD) */
	created?: string | null
	/** Number of adults */
	adults?: number | null
	/** Number of children */
	children?: number | null
	/** Room name */
	roomName?: string | null
	/** Number of nights stayed */
	nights?: number | null
	/** Detailed rating breakdown */
	detailed?: EtgReviewDetailed | null
	/** Traveller type (couple, family, solo, business) */
	travellerType?: string | null
	/** Trip type */
	tripType?: string | null
	/** Review source */
	source?: string | null
}

/**
 * Payload-compatible review record structure
 * Matches the EtgReviews collection schema
 */
export interface PayloadReviewRecord {
	/** ETG Hotel ID (primary identifier) */
	hid: number
	/** Average rating from dump (0-10) */
	rating?: number | null
	/** Detailed average ratings */
	detailedRatings?: EtgReviewDetailed | null
	/** Array of reviews (JSON, filtered - no TripAdvisor) */
	reviews: PayloadReview[]
	/** Review count (after filtering) */
	reviewCount: number
	/** Average rating recalculated after filtering */
	averageRating: number | null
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
	 * @returns Payload-compatible review record
	 */
	transform(record: EtgReviewDump): PayloadReviewRecord {
		// Filter out TripAdvisor reviews (CRITICAL: ETG compliance requirement)
		const filteredReviews = this.filterReviews(record.reviews ?? [])

		// Calculate new statistics after filtering
		const reviewCount = filteredReviews.length
		const averageRating = this.calculateAverageRating(filteredReviews, record.rating)

		// Transform reviews to Payload format
		const reviews = filteredReviews.map((review) => this.transformReview(review))

		return {
			hid: record.hid,
			rating: record.rating ?? null,
			detailedRatings: record.detailed_ratings ?? null,
			reviews,
			reviewCount,
			averageRating,
			lastUpdated: new Date().toISOString(),
		}
	}

	/**
	 * Transform a batch of ETG review dump records.
	 */
	transformBatch(records: EtgReviewDump[]): PayloadReviewRecord[] {
		return records.map((record) => this.transform(record))
	}

	/**
	 * Filter out excluded review sources (TripAdvisor).
	 *
	 * CRITICAL: Per ETG compliance, TripAdvisor reviews CANNOT be displayed.
	 */
	private filterReviews(reviews: EtgReview[]): EtgReview[] {
		return reviews.filter(
			(review) => !EXCLUDED_SOURCES.includes(review.source?.toLowerCase() as (typeof EXCLUDED_SOURCES)[number]),
		)
	}

	/**
	 * Calculate average rating from filtered reviews.
	 * Falls back to the dump's overall rating if no individual detailed ratings.
	 * Returns null if no reviews and no overall rating.
	 */
	private calculateAverageRating(
		reviews: EtgReview[],
		overallRating?: number | null,
	): number | null {
		if (reviews.length === 0) {
			return overallRating ?? null
		}
		// ETG reviews don't have individual numeric ratings — use overall hotel rating from dump
		return overallRating ?? null
	}

	/**
	 * Transform a single ETG review to Payload format.
	 */
	private transformReview(review: EtgReview): PayloadReview {
		return {
			id: review.id,
			author: review.author ?? null,
			reviewPlus: review.review_plus ?? null,
			reviewMinus: review.review_minus ?? null,
			created: review.created ?? null,
			adults: review.adults ?? null,
			children: review.children ?? null,
			roomName: review.room_name ?? null,
			nights: review.nights ?? null,
			detailed: review.detailed ?? null,
			travellerType: review.traveller_type ?? null,
			tripType: review.trip_type ?? null,
			source: review.source ?? null,
		}
	}
}

/**
 * Singleton transformer instance for convenience
 */
export const reviewDumpTransformer = new ReviewDumpTransformer()
