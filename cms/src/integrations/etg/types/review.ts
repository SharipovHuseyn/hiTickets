// cms/src/integrations/etg/types/review.ts

/**
 * ETG Review Dump Types
 *
 * Types for review data from /api/b2b/v3/hotel/reviews/dump/
 *
 * Dump format: gzip-compressed JSON object
 * { "hotel_slug": EtgReviewDump, ... }
 *
 * IMPORTANT: TripAdvisor reviews CANNOT be displayed per ETG compliance.
 * They must be filtered out during transformation.
 */

/**
 * Detailed rating breakdown for a single review
 */
export interface EtgReviewDetailed {
	cleanness?: number | string | null
	location?: number | string | null
	price?: number | string | null
	services?: number | string | null
	room?: number | string | null
	meal?: number | string | null
	wifi?: number | string | null
	hygiene?: number | string | null
}

/**
 * Single review from ETG dump
 */
export interface EtgReview {
	/** Review unique ID */
	id: number
	/** Positive feedback text (review_plus) */
	review_plus?: string | null
	/** Negative feedback text (review_minus) */
	review_minus?: string | null
	/** Review creation date (YYYY-MM-DD) */
	created?: string | null
	/** Author name */
	author?: string | null
	/** Number of adults */
	adults?: number | null
	/** Number of children */
	children?: number | null
	/** Room name at time of stay */
	room_name?: string | null
	/** Number of nights stayed */
	nights?: number | null
	/** Review images */
	images?: string[] | null
	/** Detailed rating breakdown */
	detailed?: EtgReviewDetailed | null
	/** Traveller type (couple, family, solo, business) */
	traveller_type?: string | null
	/** Trip type */
	trip_type?: string | null
	/** Review source (e.g. 'tripadvisor', 'booking', 'ostrovok') */
	source?: string | null
}

/**
 * Hotel reviews record from ETG reviews dump
 * The dump is a JSON object keyed by hotel slug,
 * each value is this structure.
 */
export interface EtgReviewDump {
	/** ETG Hotel ID (numeric) */
	hid: number
	/** Average rating across all reviews (0-10) */
	rating?: number | null
	/** Detailed average ratings breakdown */
	detailed_ratings?: EtgReviewDetailed | null
	/** Array of reviews for this hotel */
	reviews: EtgReview[]
}

/**
 * Response from /api/b2b/v3/hotel/reviews/dump/ endpoint
 * Returns a URL to download the reviews dump file (gzip compressed).
 */
export interface ReviewDumpResponse {
	data: {
		url: string
		last_update?: string
	}
	status: 'ok'
	error: null
}
