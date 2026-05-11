import { describe, it, expect, vi, beforeEach } from 'vitest';
import { flushSync } from 'svelte';
import { createHotelSearchStore } from './hotel-search.svelte';
import type { HotelApiClient } from '$lib/services/hotel-api';
import type {
	HotelSearchCard,
	HotelSearchRequest,
	HotelSearchResponse,
	ResolvedAmenity
} from '$lib/types/hotels';

// --- Factory helpers ---

function amenity(code: string, label = code): ResolvedAmenity {
	return { code, label, iconUrl: null };
}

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
			amenities: [amenity('wifi')]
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
						amenities: [amenity('wifi'), amenity('pool')]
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
						amenities: [amenity('wifi')]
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
						amenities: [amenity('pool')]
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
						amenities: [amenity('wifi'), amenity('pool')]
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
						amenities: [amenity('wifi')]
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
						amenities: [amenity('pool')]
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

	describe('filterByStars', () => {
		async function searchWithStars() {
			const hotels = [
				createSearchCard({
					hid: 1,
					hotel: {
						hid: 1,
						name: 'Budget Inn',
						starRating: 2,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hotel',
						latitude: null,
						longitude: null,
						amenities: []
					}
				}),
				createSearchCard({
					hid: 2,
					hotel: {
						hid: 2,
						name: 'Mid Hotel',
						starRating: 3,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hotel',
						latitude: null,
						longitude: null,
						amenities: []
					}
				}),
				createSearchCard({
					hid: 3,
					hotel: {
						hid: 3,
						name: 'Luxury Resort',
						starRating: 5,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hotel',
						latitude: null,
						longitude: null,
						amenities: []
					}
				}),
				createSearchCard({
					hid: 4,
					hotel: {
						hid: 4,
						name: 'Four Star',
						starRating: 4,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hotel',
						latitude: null,
						longitude: null,
						amenities: []
					}
				})
			];
			const response = createSearchResponse(hotels);
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(response);
			await store.search(createSearchRequest());
		}

		it('should filter by single star rating', async () => {
			await searchWithStars();

			flushSync(() => {
				store.filterByStars([5]);
			});

			const visible = store.visibleResults;
			expect(visible).toHaveLength(1);
			expect(visible[0].hid).toBe(3);
		});

		it('should filter by multiple star ratings', async () => {
			await searchWithStars();

			flushSync(() => {
				store.filterByStars([3, 5]);
			});

			const visible = store.visibleResults;
			expect(visible).toHaveLength(2);
			expect(visible.map((h) => h.hid)).toEqual(expect.arrayContaining([2, 3]));
		});

		it('should show all results when star filter is empty', async () => {
			await searchWithStars();

			flushSync(() => {
				store.filterByStars([5]);
			});
			expect(store.visibleResults).toHaveLength(1);

			flushSync(() => {
				store.filterByStars([]);
			});
			expect(store.visibleResults).toHaveLength(4);
		});

		it('should expose starFilter getter', async () => {
			await searchWithStars();

			expect(store.starFilter).toEqual([]);

			flushSync(() => {
				store.filterByStars([3, 4]);
			});

			expect(store.starFilter).toEqual([3, 4]);
		});

		it('should handle hotels with 0/null star rating', async () => {
			const hotels = [
				createSearchCard({
					hid: 1,
					hotel: {
						hid: 1,
						name: 'Unrated',
						starRating: 0,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hostel',
						latitude: null,
						longitude: null,
						amenities: []
					}
				}),
				createSearchCard({
					hid: 2,
					hotel: {
						hid: 2,
						name: 'Three Star',
						starRating: 3,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hotel',
						latitude: null,
						longitude: null,
						amenities: []
					}
				})
			];
			const response = createSearchResponse(hotels);
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(response);
			await store.search(createSearchRequest());

			flushSync(() => {
				store.filterByStars([0]);
			});

			expect(store.visibleResults).toHaveLength(1);
			expect(store.visibleResults[0].hid).toBe(1);
		});
	});

	describe('filterByPriceRange', () => {
		async function searchWithPrices() {
			const hotels = [
				createSearchCard({
					hid: 1,
					rate: { price: 2000, currency: 'RUB', matchHash: 'a', bookHash: 'a', isPackage: false }
				}),
				createSearchCard({
					hid: 2,
					rate: { price: 5000, currency: 'RUB', matchHash: 'b', bookHash: 'b', isPackage: false }
				}),
				createSearchCard({
					hid: 3,
					rate: { price: 10000, currency: 'RUB', matchHash: 'c', bookHash: 'c', isPackage: false }
				}),
				createSearchCard({
					hid: 4,
					rate: { price: null, currency: null, matchHash: 'd', bookHash: 'd', isPackage: true }
				})
			];
			const response = createSearchResponse(hotels);
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(response);
			await store.search(createSearchRequest());
		}

		it('should filter by minimum price', async () => {
			await searchWithPrices();

			flushSync(() => {
				store.filterByPriceRange(3000, Infinity);
			});

			const visible = store.visibleResults;
			// Package-rate (null price) hotels should still be included
			const priceHotels = visible.filter((h) => h.rate.price !== null);
			expect(priceHotels).toHaveLength(2);
			expect(priceHotels.map((h) => h.rate.price)).toEqual(expect.arrayContaining([5000, 10000]));
		});

		it('should filter by maximum price', async () => {
			await searchWithPrices();

			flushSync(() => {
				store.filterByPriceRange(0, 5000);
			});

			const visible = store.visibleResults;
			const priceHotels = visible.filter((h) => h.rate.price !== null);
			expect(priceHotels).toHaveLength(2);
			expect(priceHotels.map((h) => h.rate.price)).toEqual(expect.arrayContaining([2000, 5000]));
		});

		it('should filter by price range (min and max)', async () => {
			await searchWithPrices();

			flushSync(() => {
				store.filterByPriceRange(3000, 8000);
			});

			const visible = store.visibleResults;
			const priceHotels = visible.filter((h) => h.rate.price !== null);
			expect(priceHotels).toHaveLength(1);
			expect(priceHotels[0].rate.price).toBe(5000);
		});

		it('should keep package-rate hotels visible during price filtering', async () => {
			await searchWithPrices();

			flushSync(() => {
				store.filterByPriceRange(3000, 8000);
			});

			const packageHotel = store.visibleResults.find((h) => h.hid === 4);
			expect(packageHotel).toBeDefined();
			expect(packageHotel!.rate.isPackage).toBe(true);
		});

		it('should clear filter when range is [0, Infinity]', async () => {
			await searchWithPrices();

			flushSync(() => {
				store.filterByPriceRange(3000, 8000);
			});
			expect(store.visibleResults.length).toBeLessThan(4);

			flushSync(() => {
				store.filterByPriceRange(0, Infinity);
			});
			expect(store.visibleResults).toHaveLength(4);
		});

		it('should expose priceRange getter', async () => {
			await searchWithPrices();

			expect(store.priceRange).toEqual([0, Infinity]);

			flushSync(() => {
				store.filterByPriceRange(1000, 9000);
			});

			expect(store.priceRange).toEqual([1000, 9000]);
		});
	});

	describe('filterByKind', () => {
		async function searchWithKinds() {
			const hotels = [
				createSearchCard({
					hid: 1,
					hotel: {
						hid: 1,
						name: 'Grand Hotel',
						starRating: 4,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hotel',
						latitude: null,
						longitude: null,
						amenities: []
					}
				}),
				createSearchCard({
					hid: 2,
					hotel: {
						hid: 2,
						name: 'City Apartments',
						starRating: 0,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'apartment',
						latitude: null,
						longitude: null,
						amenities: []
					}
				}),
				createSearchCard({
					hid: 3,
					hotel: {
						hid: 3,
						name: 'Youth Hostel',
						starRating: 0,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hostel',
						latitude: null,
						longitude: null,
						amenities: []
					}
				}),
				createSearchCard({
					hid: 4,
					hotel: {
						hid: 4,
						name: 'Resort Palace',
						starRating: 5,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hotel',
						latitude: null,
						longitude: null,
						amenities: []
					}
				})
			];
			const response = createSearchResponse(hotels);
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(response);
			await store.search(createSearchRequest());
		}

		it('should filter by single kind', async () => {
			await searchWithKinds();

			flushSync(() => {
				store.filterByKind(['hotel']);
			});

			const visible = store.visibleResults;
			expect(visible).toHaveLength(2);
			expect(visible.map((h) => h.hid)).toEqual(expect.arrayContaining([1, 4]));
		});

		it('should filter by multiple kinds', async () => {
			await searchWithKinds();

			flushSync(() => {
				store.filterByKind(['apartment', 'hostel']);
			});

			const visible = store.visibleResults;
			expect(visible).toHaveLength(2);
			expect(visible.map((h) => h.hid)).toEqual(expect.arrayContaining([2, 3]));
		});

		it('should show all results when kind filter is empty', async () => {
			await searchWithKinds();

			flushSync(() => {
				store.filterByKind(['hotel']);
			});
			expect(store.visibleResults).toHaveLength(2);

			flushSync(() => {
				store.filterByKind([]);
			});
			expect(store.visibleResults).toHaveLength(4);
		});

		it('should expose kindFilter getter', async () => {
			await searchWithKinds();

			expect(store.kindFilter).toEqual([]);

			flushSync(() => {
				store.filterByKind(['apartment']);
			});

			expect(store.kindFilter).toEqual(['apartment']);
		});

		it('should match kinds case-insensitively', async () => {
			const hotels = [
				createSearchCard({
					hid: 1,
					hotel: {
						hid: 1,
						name: 'Uppercase Hotel',
						starRating: 4,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'Hotel',
						latitude: null,
						longitude: null,
						amenities: []
					}
				}),
				createSearchCard({
					hid: 2,
					hotel: {
						hid: 2,
						name: 'Lowercase Apartment',
						starRating: 0,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'apartment',
						latitude: null,
						longitude: null,
						amenities: []
					}
				})
			];
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(createSearchResponse(hotels));

			await store.search(createSearchRequest());

			flushSync(() => {
				store.filterByKind(['hotel']);
			});

			expect(store.visibleResults).toHaveLength(1);
			expect(store.visibleResults[0].hid).toBe(1);
		});
	});

	describe('sortBy stars', () => {
		it('should sort by star rating ascending', async () => {
			const hotels = [
				createSearchCard({
					hid: 1,
					hotel: {
						hid: 1,
						name: 'A',
						starRating: 4,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hotel',
						latitude: null,
						longitude: null,
						amenities: []
					}
				}),
				createSearchCard({
					hid: 2,
					hotel: {
						hid: 2,
						name: 'B',
						starRating: 2,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hotel',
						latitude: null,
						longitude: null,
						amenities: []
					}
				}),
				createSearchCard({
					hid: 3,
					hotel: {
						hid: 3,
						name: 'C',
						starRating: 5,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hotel',
						latitude: null,
						longitude: null,
						amenities: []
					}
				})
			];
			const response = createSearchResponse(hotels);
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(response);

			await store.search(createSearchRequest());

			flushSync(() => {
				store.sortBy('stars', 'asc');
			});

			const stars = store.visibleResults.map((h) => h.hotel?.starRating);
			expect(stars).toEqual([2, 4, 5]);
		});

		it('should sort by star rating descending', async () => {
			const hotels = [
				createSearchCard({
					hid: 1,
					hotel: {
						hid: 1,
						name: 'A',
						starRating: 4,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hotel',
						latitude: null,
						longitude: null,
						amenities: []
					}
				}),
				createSearchCard({
					hid: 2,
					hotel: {
						hid: 2,
						name: 'B',
						starRating: 2,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hotel',
						latitude: null,
						longitude: null,
						amenities: []
					}
				}),
				createSearchCard({
					hid: 3,
					hotel: {
						hid: 3,
						name: 'C',
						starRating: 5,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hotel',
						latitude: null,
						longitude: null,
						amenities: []
					}
				})
			];
			const response = createSearchResponse(hotels);
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(response);

			await store.search(createSearchRequest());

			flushSync(() => {
				store.sortBy('stars', 'desc');
			});

			const stars = store.visibleResults.map((h) => h.hotel?.starRating);
			expect(stars).toEqual([5, 4, 2]);
		});

		it('should expose sortField and sortOrder getters', async () => {
			const response = createSearchResponse([createSearchCard()]);
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(response);
			await store.search(createSearchRequest());

			// Default values
			expect(store.sortField).toBe('price');
			expect(store.sortOrder).toBe('asc');

			flushSync(() => {
				store.sortBy('stars', 'desc');
			});

			expect(store.sortField).toBe('stars');
			expect(store.sortOrder).toBe('desc');
		});
	});

	describe('combined filters', () => {
		it('should apply multiple filters together', async () => {
			const hotels = [
				createSearchCard({
					hid: 1,
					hotel: {
						hid: 1,
						name: 'Cheap Hotel',
						starRating: 3,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hotel',
						latitude: null,
						longitude: null,
						amenities: [amenity('wifi')]
					},
					rate: { price: 2000, currency: 'RUB', matchHash: 'a', bookHash: 'a', isPackage: false }
				}),
				createSearchCard({
					hid: 2,
					hotel: {
						hid: 2,
						name: 'Luxury Hotel',
						starRating: 5,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hotel',
						latitude: null,
						longitude: null,
						amenities: [amenity('wifi'), amenity('pool')]
					},
					rate: { price: 15000, currency: 'RUB', matchHash: 'b', bookHash: 'b', isPackage: false }
				}),
				createSearchCard({
					hid: 3,
					hotel: {
						hid: 3,
						name: 'Nice Apartment',
						starRating: 0,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'apartment',
						latitude: null,
						longitude: null,
						amenities: [amenity('wifi')]
					},
					rate: { price: 4000, currency: 'RUB', matchHash: 'c', bookHash: 'c', isPackage: false }
				}),
				createSearchCard({
					hid: 4,
					hotel: {
						hid: 4,
						name: 'Mid Hotel',
						starRating: 4,
						primaryPhoto: null,
						images: [],
						address: null,
						kind: 'hotel',
						latitude: null,
						longitude: null,
						amenities: [amenity('wifi'), amenity('pool')]
					},
					rate: { price: 6000, currency: 'RUB', matchHash: 'd', bookHash: 'd', isPackage: false }
				})
			];
			const response = createSearchResponse(hotels);
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(response);
			await store.search(createSearchRequest());

			// Apply: kind=hotel, stars=3+4, price range 1000-7000, has wifi
			flushSync(() => {
				store.filterByKind(['hotel']);
				store.filterByStars([3, 4]);
				store.filterByPriceRange(1000, 7000);
				store.filterByAmenities(['wifi']);
			});

			const visible = store.visibleResults;
			// hid=1: hotel, 3-star, 2000, wifi → matches
			// hid=2: hotel, 5-star → excluded by stars
			// hid=3: apartment → excluded by kind
			// hid=4: hotel, 4-star, 6000, wifi+pool → matches
			expect(visible).toHaveLength(2);
			expect(visible.map((h) => h.hid)).toEqual(expect.arrayContaining([1, 4]));
		});
	});

	describe('reset clears filter state', () => {
		it('should reset all filter and sort state to defaults', async () => {
			const response = createSearchResponse([createSearchCard()]);
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(response);
			await store.search(createSearchRequest());

			flushSync(() => {
				store.filterByStars([3, 4]);
				store.filterByPriceRange(1000, 5000);
				store.filterByKind(['hotel']);
				store.filterByAmenities(['wifi']);
				store.sortBy('rating', 'desc');
			});

			// Verify filters are set
			expect(store.starFilter).toEqual([3, 4]);
			expect(store.priceRange).toEqual([1000, 5000]);
			expect(store.kindFilter).toEqual(['hotel']);
			expect(store.amenityFilter).toEqual(['wifi']);
			expect(store.sortField).toBe('rating');
			expect(store.sortOrder).toBe('desc');

			flushSync(() => {
				store.reset();
			});

			// All should be cleared
			expect(store.starFilter).toEqual([]);
			expect(store.priceRange).toEqual([0, Infinity]);
			expect(store.kindFilter).toEqual([]);
			expect(store.amenityFilter).toEqual([]);
			expect(store.sortField).toBe('price');
			expect(store.sortOrder).toBe('asc');
		});
	});

	describe('new search resets filters', () => {
		it('should clear all filters when a new search is initiated', async () => {
			const response1 = createSearchResponse([createSearchCard()]);
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(response1);
			await store.search(createSearchRequest());

			flushSync(() => {
				store.filterByStars([5]);
				store.filterByPriceRange(1000, 9000);
				store.filterByKind(['hotel']);
				store.sortBy('stars', 'desc');
			});

			// Verify filters are active
			expect(store.starFilter).toEqual([5]);

			// New search
			const response2 = createSearchResponse([createSearchCard({ hid: 99 })]);
			(mockClient.search as ReturnType<typeof vi.fn>).mockResolvedValueOnce(response2);
			await store.search(createSearchRequest({ cityCode: 'LED' }));

			// Filters should be reset
			expect(store.starFilter).toEqual([]);
			expect(store.priceRange).toEqual([0, Infinity]);
			expect(store.kindFilter).toEqual([]);
			expect(store.sortField).toBe('price');
			expect(store.sortOrder).toBe('asc');
		});
	});
});
