import { describe, expect, it, vi, beforeEach } from 'vitest';

const { mockGetCalendarPrices } = vi.hoisted(() => ({
	mockGetCalendarPrices: vi.fn()
}));

vi.mock('$lib/server/cms/flights', () => ({
	getCalendarPrices: mockGetCalendarPrices
}));

import { GET } from './+server';

type GetEvent = Parameters<typeof GET>[0];

function createEvent(urlString: string): GetEvent {
	return {
		url: new URL(urlString),
		cookies: {
			get: () => undefined
		}
	} as unknown as GetEvent;
}

describe('/api/flights/calendar +server', () => {
	beforeEach(() => {
		mockGetCalendarPrices.mockReset();
	});

	it('returns 400 when required params are missing', async () => {
		const response = await GET(createEvent('https://example.com/api/flights/calendar?origin=MOW'));
		const body = (await response.json()) as {
			success: boolean;
			error?: { message?: string };
		};

		expect(response.status).toBe(400);
		expect(body.success).toBe(false);
		expect(body.error?.message).toContain('origin and destination');
	});

	it('uses year/monthNumber to build departure_at', async () => {
		mockGetCalendarPrices.mockResolvedValueOnce({
			success: true,
			data: [],
			stats: { minPrice: null, maxPrice: null, avgPrice: null }
		});

		const response = await GET(
			createEvent(
				'https://example.com/api/flights/calendar?origin=MOW&destination=LED&year=2026&monthNumber=3'
			)
		);
		const body = (await response.json()) as {
			success: boolean;
			data: unknown[];
		};

		expect(response.status).toBe(200);
		expect(body.success).toBe(true);
		expect(mockGetCalendarPrices).toHaveBeenCalledWith(
			expect.objectContaining({
				origin: 'MOW',
				destination: 'LED',
				departure_at: '2026-03'
			})
		);
	});

	it('normalizes nested upstream data contract', async () => {
		mockGetCalendarPrices.mockResolvedValueOnce({
			success: true,
			data: {
				success: true,
				data: [
					{
						date: '2026-03-01',
						price: 3000,
						currency: 'RUB',
						origin: 'MOW',
						destination: 'LED',
						transfers: 0,
						tripClass: 0,
						returnDate: null,
						actual: true,
						fetchedAt: '2026-02-01T00:00:00Z'
					}
				],
				stats: { minPrice: 3000, maxPrice: 3000, avgPrice: 3000 },
				meta: { source: 'cms' }
			}
		});

		const response = await GET(
			createEvent(
				'https://example.com/api/flights/calendar?origin=MOW&destination=LED&month=2026-03'
			)
		);
		const body = (await response.json()) as {
			success: boolean;
			data: Array<{ date: string; price: number }>;
			stats?: { minPrice: number };
			meta?: { source: string };
		};

		expect(response.status).toBe(200);
		expect(body.success).toBe(true);
		expect(body.data).toHaveLength(1);
		expect(body.data[0]?.date).toBe('2026-03-01');
		expect(body.stats?.minPrice).toBe(3000);
		expect(body.meta?.source).toBe('cms');
	});
});
