// cms/src/integrations/etg/types/review.ts

/**
 * ETG Review Dump Types
 *
 * Types for review data from /api/b2b/v3/hotel/reviews/dump/
 * Based on actual ETG dump structure.
 *
 * IMPORTANT: TripAdvisor reviews CANNOT be displayed per ETG compliance.
 * They must be filtered out during transformation.
 */

/**
 * Single review from ETG dump
 */
export interface EtgReview {
	/** Review unique ID */
	id: string
	/** Author name (anonymized) */
	author: string
	/** Review rating (0-10 scale) */
	rating: number
	/** Positive feedback text */
	positive?: string | null
	/** Negative feedback text */
	negative?: string | null
	/** Stay date (YYYY-MM format) */
	stay_date?: string | null
	/** Room name */
	room_name?: string | null
	/** Trip type (business, leisure, family, etc.) */
	trip_type?: string | null
	/** Review source (booking.com, expedia, etc.) */
	source: string
}

/**
 * Hotel reviews record from ETG dump
 * Each line in the dump contains all reviews for a single hotel
 */
export interface EtgReviewDump {
	/** ETG Hotel ID */
	hotel_id: number
	/** Array of reviews for this hotel */
	reviews: EtgReview[]
	/** Total review count (before filtering) */
	review_count: number
	/** Average rating across all reviews (before filtering) */
	average_rating: number
}

/**
 * Response from /api/b2b/v3/hotel/reviews/dump/ endpoint
 * Returns a URL to download the reviews dump file.
 */
export interface ReviewDumpResponse {
	data: {
		url: string
		last_update?: string
	}
	status: 'ok'
	error: null
}
