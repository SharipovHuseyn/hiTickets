import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
	fetchCalendarPrices,
	clearCalendarCache,
	getCalendarCacheInfo,
	type CalendarFetchParams
} from './calendar-client';
import type { CalendarPrice } from '$lib/server/cms/flights-types';
import type { CalendarStats } from './calendar-transform';

// Mock fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('calendar-client', () => {
	beforeEach(() => {
		// Clear cache before each test
		clearCalendarCache();
		mockFetch.mockClear();
	});

	afterEach(() => {
		vi.clearAllMocks();
	});

	describe('fetchCalendarPrices', () => {
		const mockApiResponse = {
			success: true,
			data: [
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
			] as CalendarPrice[],
			stats: {
				minPrice: 1000,
				maxPrice: 5000,
				avgPrice: 3000,
				daysWithPrices: 2,
				groupBy: 'departure_at'
			} as CalendarStats
		};

		it('should fetch calendar data successfully', async () => {
			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => mockApiResponse
			});

			const params: CalendarFetchParams = {
				origin: 'MOW',
				destination: 'LED',
				month: '2026-02',
				filterType: 'one-way'
			};

			const result = await fetchCalendarPrices(params);

			expect(result.prices).toHaveLength(2);
			expect(result.stats.minPrice).toBe(1000);
			expect(result.stats.maxPrice).toBe(5000);
			expect(result.month).toBe('2026-02');
		});

		it('should build correct URL with all parameters', async () => {
			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => mockApiResponse
			});

			const params: CalendarFetchParams = {
				origin: 'MOW',
				destination: 'LED',
				month: '2026-02',
				filterType: 'direct-only',
				currency: 'USD',
				locale: 'en'
			};

			await fetchCalendarPrices(params);

			const callUrl = mockFetch.mock.calls[0][0] as string;
			expect(callUrl).toContain('origin=MOW');
			expect(callUrl).toContain('destination=LED');
			expect(callUrl).toContain('month=2026-02');
			expect(callUrl).toContain('direct=true');
			expect(callUrl).toContain('currency=USD');
			expect(callUrl).toContain('locale=en');
		});

		it('should handle round-trip filter type', async () => {
			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => mockApiResponse
			});

			const params: CalendarFetchParams = {
				origin: 'MOW',
				destination: 'LED',
				filterType: 'round-trip'
			};

			await fetchCalendarPrices(params);

			const callUrl = mockFetch.mock.calls[0][0] as string;
			expect(callUrl).toContain('min_trip_duration=1');
			expect(callUrl).toContain('max_trip_duration=30');
		});

		it('should use current month if not provided', async () => {
			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => mockApiResponse
			});

			const params: CalendarFetchParams = {
				origin: 'MOW',
				destination: 'LED'
			};

			const result = await fetchCalendarPrices(params);

			const now = new Date();
			const expectedMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
			expect(result.month).toBe(expectedMonth);
		});

		it('should cache results and return from cache on second call', async () => {
			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => mockApiResponse
			});

			const params: CalendarFetchParams = {
				origin: 'MOW',
				destination: 'LED',
				month: '2026-02'
			};

			// First call - should fetch
			await fetchCalendarPrices(params);
			expect(mockFetch).toHaveBeenCalledTimes(1);

			// Second call - should use cache
			await fetchCalendarPrices(params);
			expect(mockFetch).toHaveBeenCalledTimes(1); // Still 1, not 2
		});

		it('should bypass cache when forceRefresh is true', async () => {
			mockFetch.mockResolvedValue({
				ok: true,
				json: async () => mockApiResponse
			});

			const params: CalendarFetchParams = {
				origin: 'MOW',
				destination: 'LED',
				month: '2026-02'
			};

			// First call
			await fetchCalendarPrices(params);
			expect(mockFetch).toHaveBeenCalledTimes(1);

			// Second call with forceRefresh
			await fetchCalendarPrices(params, true);
			expect(mockFetch).toHaveBeenCalledTimes(2);
		});

		it('should throw error when API returns error', async () => {
			mockFetch.mockResolvedValueOnce({
				ok: false,
				status: 400,
				json: async () => ({
					success: false,
					error: { message: 'Missing parameters' }
				})
			});

			const params: CalendarFetchParams = {
				origin: 'MOW',
				destination: 'LED'
			};

			await expect(fetchCalendarPrices(params)).rejects.toThrow('Missing parameters');
		});

		it('should throw error when API returns success: false', async () => {
			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => ({
					success: false,
					error: { message: 'API error' }
				})
			});

			const params: CalendarFetchParams = {
				origin: 'MOW',
				destination: 'LED'
			};

			await expect(fetchCalendarPrices(params)).rejects.toThrow('API error');
		});

		it('should transform API data to component format', async () => {
			mockFetch.mockResolvedValueOnce({
				ok: true,
				json: async () => mockApiResponse
			});

			const params: CalendarFetchParams = {
				origin: 'MOW',
				destination: 'LED',
				month: '2026-02'
			};

			const result = await fetchCalendarPrices(params);

			// Check transformation
			expect(result.prices[0]).toHaveProperty('day');
			expect(result.prices[0]).toHaveProperty('price');
			expect(result.prices[0]).toHaveProperty('category');
			expect(result.prices[0].day).toBe(1);
			expect(result.prices[1].day).toBe(15);
		});
	});

	describe('clearCalendarCache', () => {
		it('should clear entire cache when no route provided', async () => {
			mockFetch.mockResolvedValue({
				ok: true,
				json: async () => ({
					success: true,
					data: [],
					stats: {
						minPrice: null,
						maxPrice: null,
						avgPrice: null,
						daysWithPrices: 0,
						groupBy: 'departure_at'
					}
				})
			});

			// Fill cache
			await fetchCalendarPrices({ origin: 'MOW', destination: 'LED' });
			await fetchCalendarPrices({ origin: 'LED', destination: 'MOW' });

			expect(getCalendarCacheInfo().size).toBe(2);

			clearCalendarCache();

			expect(getCalendarCacheInfo().size).toBe(0);
		});

		it('should clear only specific route when route provided', async () => {
			mockFetch.mockResolvedValue({
				ok: true,
				json: async () => ({
					success: true,
					data: [],
					stats: {
						minPrice: null,
						maxPrice: null,
						avgPrice: null,
						daysWithPrices: 0,
						groupBy: 'departure_at'
					}
				})
			});

			// Fill cache with different routes
			await fetchCalendarPrices({ origin: 'MOW', destination: 'LED' });
			await fetchCalendarPrices({ origin: 'LED', destination: 'MOW' });

			expect(getCalendarCacheInfo().size).toBe(2);

			clearCalendarCache({ origin: 'MOW', destination: 'LED' });

			const cacheInfo = getCalendarCacheInfo();
			expect(cacheInfo.size).toBe(1);
			expect(cacheInfo.keys[0]).toContain('LED:MOW');
		});
	});

	describe('getCalendarCacheInfo', () => {
		it('should return correct cache info', async () => {
			mockFetch.mockResolvedValue({
				ok: true,
				json: async () => ({
					success: true,
					data: [],
					stats: {
						minPrice: null,
						maxPrice: null,
						avgPrice: null,
						daysWithPrices: 0,
						groupBy: 'departure_at'
					}
				})
			});

			await fetchCalendarPrices({ origin: 'MOW', destination: 'LED', month: '2026-02' });

			const info = getCalendarCacheInfo();

			expect(info.size).toBe(1);
			expect(info.keys).toHaveLength(1);
			expect(info.keys[0]).toContain('MOW:LED:2026-02');
		});
	});
});
