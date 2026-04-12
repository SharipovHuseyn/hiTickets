import { describe, it, expect } from 'vitest';
import { enrichWithCategories, groupPricesByDay, getMinPricePerDay } from './calendar-transform';
import type { CalendarPrice } from '$lib/server/cms/flights-types';
import type { CalendarStats } from '$lib/types/tickets-calendar';

describe('calendar-transform', () => {
	describe('enrichWithCategories', () => {
		it('should return empty array for empty input', () => {
			const result = enrichWithCategories([], {
				minPrice: null,
				maxPrice: null,
				avgPrice: null,
				daysWithPrices: 0,
				groupBy: 'departure_at'
			});

			expect(result).toEqual([]);
		});

		it('should categorize all prices as "normal" when min equals max', () => {
			const prices: CalendarPrice[] = [
				{
					date: '2026-02-01',
					price: 5000,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 0,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				}
			];

			const stats: CalendarStats = {
				minPrice: 5000,
				maxPrice: 5000,
				avgPrice: 5000,
				daysWithPrices: 1,
				groupBy: 'departure_at'
			};

			const result = enrichWithCategories(prices, stats);

			expect(result).toHaveLength(1);
			expect(result[0]).toMatchObject({
				date: '2026-02-01',
				price: 5000,
				category: 'normal'
			});
		});

		it('should categorize prices correctly in bottom 25% as "cheap"', () => {
			const prices: CalendarPrice[] = [
				{
					date: '2026-02-01',
					price: 1000,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 0,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				}
			];

			const stats: CalendarStats = {
				minPrice: 1000,
				maxPrice: 10000,
				avgPrice: 5500,
				daysWithPrices: 1,
				groupBy: 'departure_at'
			};

			const result = enrichWithCategories(prices, stats);

			expect(result[0].category).toBe('cheap');
		});

		it('should categorize prices correctly in top 25% as "expensive"', () => {
			const prices: CalendarPrice[] = [
				{
					date: '2026-02-01',
					price: 9500,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 0,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				}
			];

			const stats: CalendarStats = {
				minPrice: 1000,
				maxPrice: 10000,
				avgPrice: 5500,
				daysWithPrices: 1,
				groupBy: 'departure_at'
			};

			const result = enrichWithCategories(prices, stats);

			expect(result[0].category).toBe('expensive');
		});

		it('should categorize middle prices as "normal"', () => {
			const prices: CalendarPrice[] = [
				{
					date: '2026-02-15',
					price: 5000,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 0,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				}
			];

			const stats: CalendarStats = {
				minPrice: 1000,
				maxPrice: 10000,
				avgPrice: 5500,
				daysWithPrices: 1,
				groupBy: 'departure_at'
			};

			const result = enrichWithCategories(prices, stats);

			expect(result[0].category).toBe('normal');
		});

		it('should extract correct day from date', () => {
			const prices: CalendarPrice[] = [
				{
					date: '2026-02-28',
					price: 5000,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 0,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				}
			];

			const stats: CalendarStats = {
				minPrice: 5000,
				maxPrice: 5000,
				avgPrice: 5000,
				daysWithPrices: 1,
				groupBy: 'departure_at'
			};

			const result = enrichWithCategories(prices, stats);

			expect(new Date(result[0].date).getDate()).toBe(28);
		});

		it('should handle multiple prices correctly', () => {
			const prices: CalendarPrice[] = [
				{
					date: '2026-02-01',
					price: 1000,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 0,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				},
				{
					date: '2026-02-15',
					price: 5000,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 0,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				},
				{
					date: '2026-02-28',
					price: 9000,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 0,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				}
			];

			const stats: CalendarStats = {
				minPrice: 1000,
				maxPrice: 9000,
				avgPrice: 5000,
				daysWithPrices: 3,
				groupBy: 'departure_at'
			};

			const result = enrichWithCategories(prices, stats);

			expect(result).toHaveLength(3);
			expect(result[0].category).toBe('cheap');
			expect(result[1].category).toBe('normal');
			expect(result[2].category).toBe('expensive');
		});
	});

	describe('groupPricesByDay', () => {
		it('should return empty map for empty input', () => {
			const result = groupPricesByDay([]);
			expect(result.size).toBe(0);
		});

		it('should group single price correctly', () => {
			const prices: CalendarPrice[] = [
				{
					date: '2026-02-15',
					price: 5000,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 0,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				}
			];
			const stats = {
				minPrice: 5000,
				maxPrice: 5000,
				avgPrice: 5000,
				daysWithPrices: 1,
				groupBy: 'departure_at' as const
			};

			const result = groupPricesByDay(enrichWithCategories(prices, stats));

			expect(result.size).toBe(1);
			expect(result.get(15)).toHaveLength(1);
			expect(result.get(15)?.[0].price).toBe(5000);
		});

		it('should group multiple prices for same day', () => {
			const prices: CalendarPrice[] = [
				{
					date: '2026-02-15',
					price: 5000,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 0,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				},
				{
					date: '2026-02-15',
					price: 6000,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 1,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				}
			];
			const stats = {
				minPrice: 5000,
				maxPrice: 6000,
				avgPrice: 5500,
				daysWithPrices: 1,
				groupBy: 'departure_at' as const
			};

			const result = groupPricesByDay(enrichWithCategories(prices, stats));

			expect(result.size).toBe(1);
			expect(result.get(15)).toHaveLength(2);
		});

		it('should group prices across different days', () => {
			const prices: CalendarPrice[] = [
				{
					date: '2026-02-01',
					price: 1000,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 0,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				},
				{
					date: '2026-02-15',
					price: 5000,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 0,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				}
			];
			const stats = {
				minPrice: 1000,
				maxPrice: 5000,
				avgPrice: 3000,
				daysWithPrices: 2,
				groupBy: 'departure_at' as const
			};

			const result = groupPricesByDay(enrichWithCategories(prices, stats));

			expect(result.size).toBe(2);
			expect(result.get(1)?.[0].price).toBe(1000);
			expect(result.get(15)?.[0].price).toBe(5000);
		});
	});

	describe('getMinPricePerDay', () => {
		it('should return empty array for empty input', () => {
			const result = getMinPricePerDay([]);

			expect(result).toEqual([]);
		});

		it('should return min price when multiple prices for same day', () => {
			const prices: CalendarPrice[] = [
				{
					date: '2026-02-15',
					price: 6000,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 1,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				},
				{
					date: '2026-02-15',
					price: 5000,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 0,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				},
				{
					date: '2026-02-15',
					price: 7000,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 2,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				}
			];

			const stats: CalendarStats = {
				minPrice: 5000,
				maxPrice: 7000,
				avgPrice: 6000,
				daysWithPrices: 1,
				groupBy: 'departure_at'
			};

			const result = getMinPricePerDay(enrichWithCategories(prices, stats));

			expect(result).toHaveLength(1);
			expect(new Date(result[0].date).getDate()).toBe(15);
			expect(result[0].price).toBe(5000);
		});

		it('should handle multiple days with min prices', () => {
			const prices: CalendarPrice[] = [
				{
					date: '2026-02-01',
					price: 1000,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 0,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				},
				{
					date: '2026-02-01',
					price: 1500,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 1,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				},
				{
					date: '2026-02-15',
					price: 5000,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 0,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				},
				{
					date: '2026-02-15',
					price: 6000,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 1,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				}
			];

			const stats: CalendarStats = {
				minPrice: 1000,
				maxPrice: 6000,
				avgPrice: 3375,
				daysWithPrices: 2,
				groupBy: 'departure_at'
			};

			const result = getMinPricePerDay(enrichWithCategories(prices, stats));

			expect(result).toHaveLength(2);
			expect(result.find((p) => new Date(p.date).getDate() === 1)?.price).toBe(1000);
			expect(result.find((p) => new Date(p.date).getDate() === 15)?.price).toBe(5000);
		});
	});

	describe('fastest category', () => {
		it('should mark fastest flight with "fastest" category', () => {
			const prices: CalendarPrice[] = [
				{
					date: '2026-02-01',
					price: 5000,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 0,
					duration: 120, // 2 hours
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				},
				{
					date: '2026-02-02',
					price: 3000,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 0,
					duration: 90, // 1.5 hours - fastest
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				},
				{
					date: '2026-02-03',
					price: 8000,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 1,
					duration: 180, // 3 hours
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				}
			];

			const stats: CalendarStats = {
				minPrice: 3000,
				maxPrice: 8000,
				avgPrice: 5333,
				daysWithPrices: 3,
				groupBy: 'departure_at'
			};

			const result = enrichWithCategories(prices, stats);

			expect(result).toHaveLength(3);
			expect(result.find((p) => new Date(p.date).getDate() === 2)?.category).toBe('fastest');
			expect(result.find((p) => new Date(p.date).getDate() === 2)?.price).toBe(3000);
		});

		it('should prioritize fastest over cheap category', () => {
			const prices: CalendarPrice[] = [
				{
					date: '2026-02-01',
					price: 1000, // cheapest price
					duration: 150,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 0,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				},
				{
					date: '2026-02-02',
					price: 1200, // also in cheap range, but fastest
					duration: 80, // fastest
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 0,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				},
				{
					date: '2026-02-03',
					price: 10000,
					duration: 200,
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 1,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				}
			];

			const stats: CalendarStats = {
				minPrice: 1000,
				maxPrice: 10000,
				avgPrice: 4067,
				daysWithPrices: 3,
				groupBy: 'departure_at'
			};

			const result = enrichWithCategories(prices, stats);

			expect(result).toHaveLength(3);
			// Day 2 должен быть fastest, а не cheap
			expect(result.find((p) => new Date(p.date).getDate() === 2)?.category).toBe('fastest');
			// Day 1 должен быть cheap
			expect(result.find((p) => new Date(p.date).getDate() === 1)?.category).toBe('cheap');
			// Day 3 должен быть expensive
			expect(result.find((p) => new Date(p.date).getDate() === 3)?.category).toBe('expensive');
		});

		it('should handle missing duration gracefully', () => {
			const prices: CalendarPrice[] = [
				{
					date: '2026-02-01',
					price: 3000, // cheap price
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 0,
					// no duration
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				},
				{
					date: '2026-02-02',
					price: 8000, // expensive price
					currency: 'RUB',
					origin: 'MOW',
					destination: 'LED',
					transfers: 0,
					duration: 120,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-01-24T00:00:00Z'
				}
			];

			const stats: CalendarStats = {
				minPrice: 3000,
				maxPrice: 8000,
				avgPrice: 5500,
				daysWithPrices: 2,
				groupBy: 'departure_at'
			};

			const result = enrichWithCategories(prices, stats);

			expect(result).toHaveLength(2);
			// Day 2 has only flight with duration - should be fastest
			expect(result.find((p) => new Date(p.date).getDate() === 2)?.category).toBe('fastest');
			// Day 1 should be cheap (no duration, low price)
			expect(result.find((p) => new Date(p.date).getDate() === 1)?.category).toBe('cheap');
		});
	});
});
