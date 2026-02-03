import type { CalendarPrice } from '$lib/server/cms/flights-types';

/**
 * Category of ticket price for visual indication
 */
export type PriceCategory = 'cheap' | 'fastest' | 'expensive' | 'normal';

/**
 * Ticket price data with computed category
 * Используем оригинальные данные от API + добавляем computed поля
 */
export type DayPrice = CalendarPrice & {
	/** Computed price category for color coding */
	category: PriceCategory;
};

/**
 * Filter type for ticket search
 */
export type FilterType = 'one-way' | 'round-trip' | 'direct-only';

/**
 * Statistics from calendar API response
 */
export interface CalendarStats {
	minPrice: number | null;
	maxPrice: number | null;
	avgPrice: number | null;
	daysWithPrices: number;
	groupBy: string;
}

export interface CalendarDay {
	dateString: string; // ISO формат 2026-02-14
	dayOfMonth: number;
	isCurrentMonth: boolean;
	isWeekend: boolean;
}

export interface CalendarPrices {
	data: DayPrice[];
	meta: any;
	stats: CalendarStats;
}
