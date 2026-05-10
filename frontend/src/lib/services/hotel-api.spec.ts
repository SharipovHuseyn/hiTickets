import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { HotelApiClient, HotelApiError } from './hotel-api';
import type { HotelSearchRequest, HotelPageRequest, ResolvedAmenity } from '$lib/types/hotels';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

function amenity(code: string, label = code): ResolvedAmenity {
	return { code, label, iconUrl: null };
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

function createSearchResponse() {
	return {
		success: true,
		meta: { total: 1, regionId: 123 },
		data: {
			hotels: [
				{
					hid: 1,
					hotel: {
						hid: 1,
						name: 'Test Hotel',
						starRating: 4,
						primaryPhoto: 'photo.jpg',
						images: ['photo.jpg'],
						address: '123 Main St',
						kind: 'hotel',
						latitude: 55.75,
						longitude: 37.61,
						amenities: [amenity('wifi'), amenity('pool')]
					},
					rate: {
						price: 5000,
						currency: 'RUB',
						matchHash: 'abc',
						bookHash: 'def',
						isPackage: false
					},
					reviews: { averageRating: 8.5, reviewCount: 100 },
					pois: [{ name: 'Airport', type: 'airport', distance: 5000 }]
				}
			],
			currency: 'RUB'
		}
	};
}

function createPageResponse() {
	return {
		success: true,
		meta: { hid: '12345' },
		data: {
			hid: '12345',
			name: 'Test Hotel',
			starRating: 4,
			images: ['img1.jpg', 'img2.jpg'],
			address: '123 Main St',
			kind: 'hotel',
			description: [{ title: 'Overview', paragraphs: ['Nice hotel'] }],
			amenities: [amenity('wifi')],
			checkInTime: '14:00',
			checkOutTime: '12:00',
			latitude: 55.75,
			longitude: 37.61,
			soldOut: false,
			rates: [
				{
					roomName: 'Standard',
					boardType: 'bb',
					price: 5000,
					currency: 'RUB',
					taxesIncluded: true,
					cancellationPolicy: 'refundable',
					freeCancellationBefore: '2026-05-30',
					matchHash: 'abc',
					bookHash: 'def',
					isPackage: false
				}
			],
			affiliateUrl: 'https://example.com',
			bookHash: 'abc123',
			reviews: [{ author: 'John', date: '2026-01-01', rating: 9, text: 'Great!' }],
			pois: [{ name: 'Airport', type: 'airport', distance: 5000 }],
			roomGroups: [{ id: 1, name: 'Standard', images: ['room.jpg'], amenities: ['wifi'] }]
		}
	};
}

describe('HotelApiClient', () => {
	beforeEach(() => {
		mockFetch.mockClear();
	});

	afterEach(() => {
		vi.clearAllMocks();
	});

	it('should send search request with correct body and headers', async () => {
		const response = createSearchResponse();
		mockFetch.mockResolvedValueOnce({
			ok: true,
			json: async () => response
		});

		const client = new HotelApiClient('/test/hotels');
		const params = createSearchRequest();
		const result = await client.search(params);

		expect(mockFetch).toHaveBeenCalledTimes(1);

		const [url, options] = mockFetch.mock.calls[0];
		expect(url).toBe('/test/hotels/search');
		expect(options.method).toBe('POST');
		expect(options.headers['Content-Type']).toBe('application/json');

		const sentBody = JSON.parse(options.body);
		expect(sentBody.cityCode).toBe('MOW');
		expect(sentBody.checkin).toBe('2026-06-01');
		expect(sentBody.checkout).toBe('2026-06-05');
		expect(sentBody.guests).toEqual([{ adults: 2 }]);

		expect(result).toEqual(response);
	});

	it('should send page request correctly', async () => {
		const response = createPageResponse();
		mockFetch.mockResolvedValueOnce({
			ok: true,
			json: async () => response
		});

		const client = new HotelApiClient();
		const pageParams: HotelPageRequest = {
			checkin: '2026-06-01',
			checkout: '2026-06-05',
			adults: 2
		};
		const result = await client.getPage('12345', pageParams);

		const [url, options] = mockFetch.mock.calls[0];
		expect(url).toBe('/api/v1/hotels/12345');
		expect(options.method).toBe('POST');
		expect(result.data.hid).toBe('12345');
	});

	it('should throw HotelApiError on network error', async () => {
		mockFetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));

		const client = new HotelApiClient();
		const params = createSearchRequest();

		try {
			await client.search(params);
			expect.unreachable('Should have thrown');
		} catch (err) {
			expect(err).toBeInstanceOf(HotelApiError);
			const apiErr = err as HotelApiError;
			expect(apiErr.status).toBe(0);
			expect(apiErr.message).toContain('Failed to fetch');
		}
	});

	it('should throw HotelApiError on timeout', async () => {
		mockFetch.mockRejectedValueOnce(new DOMException('The operation was aborted', 'TimeoutError'));

		const client = new HotelApiClient('/api/v1/hotels', { timeout: 1 });
		const params = createSearchRequest();

		try {
			await client.search(params);
			expect.unreachable('Should have thrown');
		} catch (err) {
			expect(err).toBeInstanceOf(HotelApiError);
			const apiErr = err as HotelApiError;
			expect(apiErr.status).toBe(0);
			expect(apiErr.message.toLowerCase()).toContain('timeout');
		}
	});

	it('should throw HotelApiError on 4xx without retry', async () => {
		mockFetch.mockResolvedValueOnce({
			ok: false,
			status: 400,
			json: async () => ({ error: { message: 'Bad request', code: 'INVALID_PARAMS' } })
		});

		const client = new HotelApiClient();
		const params = createSearchRequest();

		try {
			await client.search(params);
			expect.unreachable('Should have thrown');
		} catch (err) {
			expect(err).toBeInstanceOf(HotelApiError);
			const apiErr = err as HotelApiError;
			expect(apiErr.status).toBe(400);
			expect(apiErr.code).toBe('INVALID_PARAMS');
			expect(mockFetch).toHaveBeenCalledTimes(1);
		}
	});

	it('should retry once on 5xx then throw', async () => {
		mockFetch.mockResolvedValue({
			ok: false,
			status: 502,
			json: async () => ({ error: { message: 'Bad gateway' } })
		});

		const client = new HotelApiClient('/api/v1/hotels', { maxRetries: 1 });
		const params = createSearchRequest();

		try {
			await client.search(params);
			expect.unreachable('Should have thrown');
		} catch (err) {
			expect(mockFetch).toHaveBeenCalledTimes(2);
			expect(err).toBeInstanceOf(HotelApiError);
			const apiErr = err as HotelApiError;
			expect(apiErr.status).toBe(502);
		}
	});

	it('should throw on response with success: false', async () => {
		mockFetch.mockResolvedValueOnce({
			ok: true,
			json: async () => ({
				success: false,
				error: { message: 'Invalid data', code: 'VALIDATION_ERROR' }
			})
		});

		const client = new HotelApiClient();
		const params = createSearchRequest();

		try {
			await client.search(params);
			expect.unreachable('Should have thrown');
		} catch (err) {
			expect(err).toBeInstanceOf(HotelApiError);
			const apiErr = err as HotelApiError;
			expect(apiErr.status).toBe(422);
			expect(apiErr.message).toBe('Invalid data');
		}
	});
});
