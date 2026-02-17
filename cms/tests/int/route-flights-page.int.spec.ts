import { beforeEach, describe, expect, it, vi } from 'vitest';

type CacheStore = Map<string, unknown>;

const cacheStore: CacheStore = new Map();

vi.mock('@/integrations/travelpayouts/core/cache-manager', () => ({
	cacheManager: {
		get: vi.fn(async ({ key }: { key: string }) => {
			if (!cacheStore.has(key)) return null;
			return { data: cacheStore.get(key) };
		}),
		set: vi.fn(async ({ key }: { key: string }, value: unknown) => {
			cacheStore.set(key, value);
		}),
	},
}));

vi.mock('@/integrations/travelpayouts/providers/aviasales', () => ({
	aviasalesProvider: {
		getGroupedPrices: vi.fn(async () => ({
			success: true,
			data: [
				{
					date: '2026-02-20',
					price: 12000,
					currency: 'RUB',
					origin: 'IST',
					destination: 'ATH',
					transfers: 0,
					tripClass: 0,
					returnDate: null,
					actual: true,
					fetchedAt: '2026-02-17T10:00:00.000Z',
				},
			],
		})),
		getPricesForDates: vi.fn(async () => ({
			success: true,
			data: [
				{
					id: 'f1',
					origin: 'IST',
					destination: 'ATH',
					originAirport: 'IST',
					destinationAirport: 'ATH',
					departDate: '2026-02-20',
					returnDate: null,
					price: 12000,
					currency: 'RUB',
					tripClass: 0,
					airline: 'TK',
					transfers: 0,
					duration: 95,
					actual: true,
					foundAt: '2026-02-17T10:00:00.000Z',
					fetchedAt: '2026-02-17T10:00:00.000Z',
					badges: [],
				},
			],
		})),
		getCityDirections: vi.fn(async () => ({
			success: true,
			data: {
				LED: { origin: 'IST', destination: 'LED', price: 15000 },
				MOW: { origin: 'IST', destination: 'MOW', price: 11000 },
			},
		})),
	},
}));

vi.mock('@/integrations/travelpayouts/enrichment', () => ({
	enrichFlights: vi.fn(async (_payload: unknown, flights: any[]) =>
		flights.map((flight) => ({
			...flight,
			origin: { iataCode: flight.origin, name: 'Istanbul', slug: 'istanbul' },
			destination: { iataCode: flight.destination, name: 'Athens', slug: 'athens' },
			originAirport: { iataCode: flight.originAirport, name: 'IST Airport', slug: 'ist' },
			destinationAirport: {
				iataCode: flight.destinationAirport,
				name: 'ATH Airport',
				slug: 'ath',
			},
			airline: { iataCode: flight.airline, name: 'Turkish Airlines', slug: 'turkish-airlines' },
		})),
	),
}));

vi.mock('payload', () => {
	const find = vi.fn(async (args: any) => {
		if (args.collection === 'cities') {
			const requested = args.where?.iataCode?.in || (args.where?.iataCode?.equals ? [args.where.iataCode.equals] : []);
			const docs = requested.map((code: string) => ({
				iataCode: code,
				name: code === 'IST' ? 'Стамбул' : code === 'ATH' ? 'Афины' : code,
				slug: code.toLowerCase(),
			}));
			return { docs };
		}

		if (args.collection === 'airlines') {
			return {
				docs: [{ iataCode: 'TK', name: 'Turkish Airlines', slug: 'turkish-airlines' }],
			};
		}

		if (args.collection === 'airports') {
			return {
				docs: [
					{
						name: 'Istanbul Airport',
						iataCode: 'IST',
						slug: 'ist',
						distanceToCityCenter: 30,
						city: { name: 'Стамбул', iataCode: 'IST', slug: 'istanbul' },
					},
					{
						name: 'Athens Airport',
						iataCode: 'ATH',
						slug: 'ath',
						distanceToCityCenter: 20,
						city: { name: 'Афины', iataCode: 'ATH', slug: 'athens' },
					},
				],
			};
		}

		return { docs: [] };
	});

	const findGlobal = vi.fn(async () => ({
		hero: { title: 'Route details' },
	}));

	return {
		getPayload: vi.fn(async () => ({
			config: {
				localization: { locales: [{ code: 'ru' }, { code: 'en' }] },
			},
			find,
			findGlobal,
		})),
	};
});

vi.mock('@payload-config', () => ({ default: {} }));

describe('GET /api/v1/routes/flights/page (int)', () => {
	beforeEach(() => {
		cacheStore.clear();
	});

	it('returns 400 when origin is missing', async () => {
		const { GET } = await import('@/app/api/v1/routes/flights/page/route');
		const req = new Request('http://localhost/api/v1/routes/flights/page?destination=ATH&locale=ru&currency=RUB');
		const res = await GET(req as any);

		expect(res.status).toBe(400);
		const body = await res.json();
		expect(body.success).toBe(false);
	});

	it('returns route page data in success/meta/data contract', async () => {
		const { GET } = await import('@/app/api/v1/routes/flights/page/route');
		const req = new Request('http://localhost/api/v1/routes/flights/page?origin=IST&destination=ATH&locale=ru&currency=RUB');
		const res = await GET(req as any);

		expect(res.status).toBe(200);
		const body = await res.json();

		expect(body.success).toBe(true);
		expect(body.meta.origin.iataCode).toBe('IST');
		expect(body.meta.destination.iataCode).toBe('ATH');
		expect(Array.isArray(body.data.flights)).toBe(true);
		expect(Array.isArray(body.data.airlines)).toBe(true);
		expect(Array.isArray(body.data.airports)).toBe(true);
		expect(Array.isArray(body.data.popularRoutes)).toBe(true);
		expect(body.data.calendar).toHaveProperty('data');
		expect(body.data.calendar).toHaveProperty('stats');
		expect(body.data.facts).toHaveProperty('minPrice');
	});

	it('returns cache headers', async () => {
		const { GET } = await import('@/app/api/v1/routes/flights/page/route');
		const req = new Request('http://localhost/api/v1/routes/flights/page?origin=IST&destination=ATH&locale=ru&currency=RUB');
		const res = await GET(req as any);

		expect(res.headers.get('Cache-Control')).toContain('s-maxage');
		expect(res.headers.get('X-Cache-Status')).toBeTruthy();
	});
});
