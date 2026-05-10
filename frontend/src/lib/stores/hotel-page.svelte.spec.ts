import { describe, it, expect, vi, beforeEach } from 'vitest';
import { flushSync } from 'svelte';
import { createHotelPageStore } from './hotel-page.svelte';
import type { HotelApiClient } from '$lib/services/hotel-api';
import type {
	HotelPageData,
	HotelPageRequest,
	HotelPageResponse,
	ResolvedAmenity,
	RoomRate
} from '$lib/types/hotels';

// --- Factory helpers ---

function amenity(code: string, label = code): ResolvedAmenity {
	return { code, label, iconUrl: null };
}

function createRoomRate(overrides: Partial<RoomRate> = {}): RoomRate {
	return {
		roomName: 'Standard',
		boardType: 'bb',
		price: 5000,
		currency: 'RUB',
		taxesIncluded: true,
		cancellationPolicy: 'refundable',
		freeCancellationBefore: '2026-05-30',
		matchHash: 'abc',
		bookHash: 'def',
		isPackage: false,
		...overrides
	};
}

function createPageData(overrides: Partial<HotelPageData> = {}): HotelPageData {
	return {
		hid: '12345',
		name: 'Test Hotel',
		starRating: 4,
		images: ['img1.jpg'],
		address: '123 St',
		kind: 'hotel',
		description: [{ title: 'Overview', paragraphs: ['Nice'] }],
		amenities: [amenity('wifi')],
		checkInTime: '14:00',
		checkOutTime: '12:00',
		latitude: 55.75,
		longitude: 37.61,
		soldOut: false,
		rates: [createRoomRate()],
		affiliateUrl: 'https://example.com',
		bookHash: 'abc123',
		reviews: [],
		pois: [],
		roomGroups: [],
		...overrides
	};
}

function createPageResponse(data: HotelPageData = createPageData()): HotelPageResponse {
	return {
		success: true as const,
		meta: { hid: data.hid },
		data
	};
}

function createPageRequest(overrides: Partial<HotelPageRequest> = {}): HotelPageRequest {
	return {
		checkin: '2026-06-01',
		checkout: '2026-06-05',
		adults: 2,
		...overrides
	};
}

// --- Tests ---

describe('createHotelPageStore', () => {
	let mockClient: HotelApiClient;

	beforeEach(() => {
		mockClient = {
			search: vi.fn(),
			getPage: vi.fn()
		} as unknown as HotelApiClient;
	});

	it('should have correct initial state', () => {
		const store = createHotelPageStore(mockClient);

		expect(store.status).toBe('idle');
		expect(store.hid).toBeNull();
		expect(store.data).toBeNull();
		expect(store.error).toBeNull();
		expect(store.isLoading).toBe(false);
		expect(store.hasError).toBe(false);
		expect(store.isSoldOut).toBe(false);
		expect(store.cheapestRate).toBeNull();
		expect(store.visibleRates).toEqual([]);
	});

	it('should load data successfully and transition to success status', async () => {
		const pageData = createPageData();
		const response = createPageResponse(pageData);
		vi.mocked(mockClient.getPage).mockResolvedValue(response);

		const store = createHotelPageStore(mockClient);
		const params = createPageRequest();

		await store.load('12345', params);

		expect(store.status).toBe('success');
		expect(store.hid).toBe('12345');
		expect(store.data).toEqual(pageData);
		expect(store.error).toBeNull();
		expect(store.isLoading).toBe(false);
		expect(store.hasError).toBe(false);
		expect(mockClient.getPage).toHaveBeenCalledWith('12345', params);
	});

	it('should set error state when load fails', async () => {
		vi.mocked(mockClient.getPage).mockRejectedValue(new Error('Network failure'));

		const store = createHotelPageStore(mockClient);

		await store.load('12345', createPageRequest());

		expect(store.status).toBe('error');
		expect(store.error).toBe('Network failure');
		expect(store.hasError).toBe(true);
		expect(store.data).toBeNull();
		expect(store.isLoading).toBe(false);
	});

	it('should handle non-Error rejection with "Unknown error"', async () => {
		vi.mocked(mockClient.getPage).mockRejectedValue('string rejection');

		const store = createHotelPageStore(mockClient);

		await store.load('12345', createPageRequest());

		expect(store.status).toBe('error');
		expect(store.error).toBe('Unknown error');
	});

	it('should reset all state to initial values', async () => {
		const response = createPageResponse();
		vi.mocked(mockClient.getPage).mockResolvedValue(response);

		const store = createHotelPageStore(mockClient);
		await store.load('12345', createPageRequest());

		// Verify loaded state first
		expect(store.status).toBe('success');
		expect(store.data).not.toBeNull();

		flushSync(() => {
			store.reset();
		});

		expect(store.status).toBe('idle');
		expect(store.hid).toBeNull();
		expect(store.data).toBeNull();
		expect(store.error).toBeNull();
		expect(store.isLoading).toBe(false);
		expect(store.hasError).toBe(false);
	});

	it('should report isSoldOut when hotel is sold out', async () => {
		const pageData = createPageData({ soldOut: true, rates: [] });
		vi.mocked(mockClient.getPage).mockResolvedValue(createPageResponse(pageData));

		const store = createHotelPageStore(mockClient);
		await store.load('12345', createPageRequest());

		expect(store.isSoldOut).toBe(true);
	});

	it('should return the cheapest non-package rate', async () => {
		const rates = [
			createRoomRate({ roomName: 'Expensive', price: 5000, isPackage: false }),
			createRoomRate({ roomName: 'Cheapest', price: 3000, isPackage: false }),
			createRoomRate({ roomName: 'Pricey', price: 7000, isPackage: false }),
			createRoomRate({ roomName: 'Package Deal', price: 1000, isPackage: true })
		];
		const pageData = createPageData({ rates });
		vi.mocked(mockClient.getPage).mockResolvedValue(createPageResponse(pageData));

		const store = createHotelPageStore(mockClient);
		await store.load('12345', createPageRequest());

		expect(store.cheapestRate).not.toBeNull();
		expect(store.cheapestRate!.roomName).toBe('Cheapest');
		expect(store.cheapestRate!.price).toBe(3000);
	});

	it('should return null cheapestRate when all rates are packages', async () => {
		const rates = [
			createRoomRate({ price: 1000, isPackage: true }),
			createRoomRate({ price: 2000, isPackage: true })
		];
		const pageData = createPageData({ rates });
		vi.mocked(mockClient.getPage).mockResolvedValue(createPageResponse(pageData));

		const store = createHotelPageStore(mockClient);
		await store.load('12345', createPageRequest());

		expect(store.cheapestRate).toBeNull();
	});

	it('should filter out package rates from visibleRates', async () => {
		const rates = [
			createRoomRate({ roomName: 'Room A', isPackage: false }),
			createRoomRate({ roomName: 'Room B', isPackage: false }),
			createRoomRate({ roomName: 'Package', isPackage: true })
		];
		const pageData = createPageData({ rates });
		vi.mocked(mockClient.getPage).mockResolvedValue(createPageResponse(pageData));

		const store = createHotelPageStore(mockClient);
		await store.load('12345', createPageRequest());

		expect(store.visibleRates).toHaveLength(2);
		expect(store.visibleRates.every((r) => !r.isPackage)).toBe(true);
	});

	it('should return empty visibleRates when there are no rates', async () => {
		const pageData = createPageData({ rates: [] });
		vi.mocked(mockClient.getPage).mockResolvedValue(createPageResponse(pageData));

		const store = createHotelPageStore(mockClient);
		await store.load('12345', createPageRequest());

		expect(store.visibleRates).toEqual([]);
	});

	it('should handle null data gracefully for computed properties', () => {
		const store = createHotelPageStore(mockClient);

		// data is null before any load
		expect(store.data).toBeNull();
		expect(store.isSoldOut).toBe(false);
		expect(store.cheapestRate).toBeNull();
		expect(store.visibleRates).toEqual([]);
	});
});
