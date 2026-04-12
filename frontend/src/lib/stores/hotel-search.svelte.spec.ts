import { describe, it, expect, vi, beforeEach } from 'vitest';
import { flushSync } from 'svelte';
import { createHotelSearchStore } from './hotel-search.svelte';
import type { HotelApiClient } from '$lib/services/hotel-api';
import type { HotelSearchCard, HotelSearchRequest, HotelSearchResponse } from '$lib/types/hotels';

// --- Factory helpers ---

function createSearchCard(overrides: Partial<HotelSearchCard> = {}): HotelSearchCard {
	return {
		hid: 1,
		hotel: {
			hid: 1,
			name: 'Test Hotel',
			starRating: 4,
			primaryPhoto: 'photo.jpg',
			images: ['photo.jpg'],
			address: '123 St',
			kind: 'hotel',
			latitude: 55.75,
			longitude: 37.61,
			amenities: ['wifi']
		},
		rate: {
			price: 5000,
			currency: 'RUB',
			matchHash: 'abc',
			bookHash: 'def',
			isPackage: false
		},
		reviews: { averageRating: 8.5, reviewCount: 100 },
		pois: [],
		...overrides
	};
}

function createSearchRequest(overrides: Partial<HotelSearchRequest> = {}): HotelSearchRequest {
	return {
		cityCode: 'MOW',
		checkin: '2026-06-01',
		checkout: '2026-06-05',
		guests: [{ adults: 2 }],
		...overrides
	};
}

function createSearchResponse(
	hotels: HotelSearchCard[] = [createSearchCard()]
): HotelSearchResponse {
	return {
		success: true as const,
		meta: { total: hotels.length, regionId: 123 },
		data: { hotels, currency: 'RUB' }
	};
}

function createMockClient() {
	return {
		search: vi.fn(),
		getPage: vi.fn()
	} as unknown as HotelApiClient;
}

// --- Tests ---

describe('createHotelSearchStore', () => {
	let mockClient: HotelApiClient;
	let store: ReturnType<typeof createHotelSearchStore>;

	beforeEach(() => {
		mockClient = createMockClient();
		store = createHotelSearchStore(mockClient);
	});

	describe('initial state', () => {
		it('should have idle status and empty results', () => {
			expect(store.status).toBe('idle');
			expect(store.results).toEqual([]);
			expect(store.total).toBe(0);
			expect(store.currency).toBe('RUB');
			expect(store.error).toBeNull();
			expect(store.params).toBeNull();
			expect(store.isLoading).toBe(false);
			expect(store.hasError).toBe(false);
			expect(store.isEmpty).toBe(false);
			expect(store.visibleResults).toEqual([]);
		});
	});

	describe('successful search', () => {
		it('should transition to success and populate results', async () => {
			const hotels = [createSearchCard({ hid: 1 }), createSearchCard({ hid: 2 })];
			const response = createSearchResponse(hotels);
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(response);

			const searchParams = createSearchRequest();
			const searchPromise = store.search(searchParams);

			// While loading
			expect(store.status).toBe('loading');
			expect(store.isLoading).toBe(true);

			await searchPromise;

			expect(store.status).toBe('success');
			expect(store.isLoading).toBe(false);
			expect(store.results).toEqual(hotels);
			expect(store.total).toBe(2);
			expect(store.currency).toBe('RUB');
			expect(store.error).toBeNull();
			expect(store.hasError).toBe(false);
			expect(store.params).toEqual(searchParams);
		});
	});

	describe('failed search', () => {
		it('should set error state when client rejects with Error', async () => {
			(mockClient.search as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
				new Error('Network failure')
			);

			await store.search(createSearchRequest());

			expect(store.status).toBe('error');
			expect(store.hasError).toBe(true);
			expect(store.error).toBe('Network failure');
			expect(store.results).toEqual([]);
			expect(store.total).toBe(0);
			expect(store.isLoading).toBe(false);
		});

		it('should set "Unknown error" when client rejects with non-Error', async () => {
			(mockClient.search as ReturnType<typeof vi.fn>).mockRejectedValueOnce('string error');

			await store.search(createSearchRequest());

			expect(store.status).toBe('error');
			expect(store.error).toBe('Unknown error');
		});
	});

	describe('reset', () => {
		it('should return all state to initial values after search', async () => {
			const response = createSearchResponse();
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(response);

			await store.search(createSearchRequest());
			expect(store.status).toBe('success');
			expect(store.results.length).toBeGreaterThan(0);

			flushSync(() => {
				store.reset();
			});

			expect(store.status).toBe('idle');
			expect(store.params).toBeNull();
			expect(store.results).toEqual([]);
			expect(store.total).toBe(0);
			expect(store.currency).toBe('RUB');
			expect(store.error).toBeNull();
			expect(store.isLoading).toBe(false);
			expect(store.hasError).toBe(false);
			expect(store.isEmpty).toBe(false);
			expect(store.visibleResults).toEqual([]);
		});
	});

	describe('isEmpty', () => {
		it('should be true when search returns empty array', async () => {
			const response = createSearchResponse([]);
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(response);

			await store.search(createSearchRequest());

			expect(store.isEmpty).toBe(true);
			expect(store.status).toBe('success');
			expect(store.results).toEqual([]);
		});

		it('should be false when search returns results', async () => {
			const response = createSearchResponse([createSearchCard()]);
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(response);

			await store.search(createSearchRequest());

			expect(store.isEmpty).toBe(false);
		});
	});

	describe('filterByAmenities', () => {
		it('should filter visible results by single amenity', async () => {
			const hotels = [
				createSearchCard({
					hid: 1,
					hotel: {
						hid: 1,
						name: 'Hotel A',
						starRating: 4,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hotel',
						latitude: null,
						longitude: null,
						amenities: ['wifi', 'pool']
					}
				}),
				createSearchCard({
					hid: 2,
					hotel: {
						hid: 2,
						name: 'Hotel B',
						starRating: 3,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hotel',
						latitude: null,
						longitude: null,
						amenities: ['wifi']
					}
				}),
				createSearchCard({
					hid: 3,
					hotel: {
						hid: 3,
						name: 'Hotel C',
						starRating: 5,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hotel',
						latitude: null,
						longitude: null,
						amenities: ['pool']
					}
				})
			];
			const response = createSearchResponse(hotels);
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(response);

			await store.search(createSearchRequest());

			flushSync(() => {
				store.filterByAmenities(['wifi']);
			});

			const visible = store.visibleResults;
			expect(visible).toHaveLength(2);
			expect(visible.map((h) => h.hid)).toEqual(expect.arrayContaining([1, 2]));
		});

		it('should filter visible results by multiple amenities (AND logic)', async () => {
			const hotels = [
				createSearchCard({
					hid: 1,
					hotel: {
						hid: 1,
						name: 'Hotel A',
						starRating: 4,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hotel',
						latitude: null,
						longitude: null,
						amenities: ['wifi', 'pool']
					}
				}),
				createSearchCard({
					hid: 2,
					hotel: {
						hid: 2,
						name: 'Hotel B',
						starRating: 3,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hotel',
						latitude: null,
						longitude: null,
						amenities: ['wifi']
					}
				}),
				createSearchCard({
					hid: 3,
					hotel: {
						hid: 3,
						name: 'Hotel C',
						starRating: 5,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hotel',
						latitude: null,
						longitude: null,
						amenities: ['pool']
					}
				})
			];
			const response = createSearchResponse(hotels);
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(response);

			await store.search(createSearchRequest());

			flushSync(() => {
				store.filterByAmenities(['wifi', 'pool']);
			});

			const visible = store.visibleResults;
			expect(visible).toHaveLength(1);
			expect(visible[0].hid).toBe(1);
		});
	});

	describe('sortBy', () => {
		it('should sort by price ascending', async () => {
			const hotels = [
				createSearchCard({
					hid: 1,
					rate: { price: 5000, currency: 'RUB', matchHash: 'a', bookHash: 'a', isPackage: false }
				}),
				createSearchCard({
					hid: 2,
					rate: { price: 3000, currency: 'RUB', matchHash: 'b', bookHash: 'b', isPackage: false }
				}),
				createSearchCard({
					hid: 3,
					rate: { price: 7000, currency: 'RUB', matchHash: 'c', bookHash: 'c', isPackage: false }
				})
			];
			const response = createSearchResponse(hotels);
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(response);

			await store.search(createSearchRequest());

			flushSync(() => {
				store.sortBy('price', 'asc');
			});

			const prices = store.visibleResults.map((h) => h.rate.price);
			expect(prices).toEqual([3000, 5000, 7000]);
		});

		it('should sort by price descending', async () => {
			const hotels = [
				createSearchCard({
					hid: 1,
					rate: { price: 5000, currency: 'RUB', matchHash: 'a', bookHash: 'a', isPackage: false }
				}),
				createSearchCard({
					hid: 2,
					rate: { price: 3000, currency: 'RUB', matchHash: 'b', bookHash: 'b', isPackage: false }
				}),
				createSearchCard({
					hid: 3,
					rate: { price: 7000, currency: 'RUB', matchHash: 'c', bookHash: 'c', isPackage: false }
				})
			];
			const response = createSearchResponse(hotels);
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(response);

			await store.search(createSearchRequest());

			flushSync(() => {
				store.sortBy('price', 'desc');
			});

			const prices = store.visibleResults.map((h) => h.rate.price);
			expect(prices).toEqual([7000, 5000, 3000]);
		});

		it('should sort with null values last (ascending)', async () => {
			const hotels = [
				createSearchCard({
					hid: 1,
					rate: { price: 5000, currency: 'RUB', matchHash: 'a', bookHash: 'a', isPackage: false }
				}),
				createSearchCard({
					hid: 2,
					rate: { price: null, currency: null, matchHash: 'b', bookHash: 'b', isPackage: true }
				}),
				createSearchCard({
					hid: 3,
					rate: { price: 3000, currency: 'RUB', matchHash: 'c', bookHash: 'c', isPackage: false }
				})
			];
			const response = createSearchResponse(hotels);
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(response);

			await store.search(createSearchRequest());

			flushSync(() => {
				store.sortBy('price', 'asc');
			});

			const prices = store.visibleResults.map((h) => h.rate.price);
			expect(prices).toEqual([3000, 5000, null]);
		});

		it('should sort with null values last (descending)', async () => {
			const hotels = [
				createSearchCard({
					hid: 1,
					rate: { price: 5000, currency: 'RUB', matchHash: 'a', bookHash: 'a', isPackage: false }
				}),
				createSearchCard({
					hid: 2,
					rate: { price: null, currency: null, matchHash: 'b', bookHash: 'b', isPackage: true }
				}),
				createSearchCard({
					hid: 3,
					rate: { price: 3000, currency: 'RUB', matchHash: 'c', bookHash: 'c', isPackage: false }
				})
			];
			const response = createSearchResponse(hotels);
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(response);

			await store.search(createSearchRequest());

			flushSync(() => {
				store.sortBy('price', 'desc');
			});

			const prices = store.visibleResults.map((h) => h.rate.price);
			expect(prices).toEqual([5000, 3000, null]);
		});

		it('should sort by rating', async () => {
			const hotels = [
				createSearchCard({
					hid: 1,
					reviews: { averageRating: 7.0, reviewCount: 50 }
				}),
				createSearchCard({
					hid: 2,
					reviews: { averageRating: 9.5, reviewCount: 200 }
				}),
				createSearchCard({
					hid: 3,
					reviews: { averageRating: 8.0, reviewCount: 100 }
				})
			];
			const response = createSearchResponse(hotels);
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(response);

			await store.search(createSearchRequest());

			flushSync(() => {
				store.sortBy('rating', 'asc');
			});

			const ratings = store.visibleResults.map((h) => h.reviews.averageRating);
			expect(ratings).toEqual([7.0, 8.0, 9.5]);

			flushSync(() => {
				store.sortBy('rating', 'desc');
			});

			const ratingsDesc = store.visibleResults.map((h) => h.reviews.averageRating);
			expect(ratingsDesc).toEqual([9.5, 8.0, 7.0]);
		});
	});

	describe('isPackage handling', () => {
		it('should include package rates in results without filtering them out', async () => {
			const hotels = [
				createSearchCard({
					hid: 1,
					rate: { price: 5000, currency: 'RUB', matchHash: 'a', bookHash: 'a', isPackage: false }
				}),
				createSearchCard({
					hid: 2,
					rate: { price: null, currency: null, matchHash: 'b', bookHash: 'b', isPackage: true }
				}),
				createSearchCard({
					hid: 3,
					rate: { price: 3000, currency: 'RUB', matchHash: 'c', bookHash: 'c', isPackage: false }
				})
			];
			const response = createSearchResponse(hotels);
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(response);

			await store.search(createSearchRequest());

			expect(store.results).toHaveLength(3);
			expect(store.visibleResults).toHaveLength(3);

			const packageCard = store.results.find((h) => h.hid === 2);
			expect(packageCard).toBeDefined();
			expect(packageCard!.rate.isPackage).toBe(true);
		});
	});
});
