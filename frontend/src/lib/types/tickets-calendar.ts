/**
 * Category of ticket price for visual indication
 */
export type PriceCategory = 'cheap' | 'fastest' | 'expensive' | 'normal';

/**
 * Ticket price data for a specific day
 */
export interface DayPrice {
	/** Day number in the month (1-31) */
	day: number;
	/** Price in rubles, null if not available */
	price: number | null;
	/** Price category for color coding */
	category: PriceCategory;
}

/**
 * Filter type for ticket search
 */
export type FilterType = 'one-way' | 'round-trip' | 'direct-only';


