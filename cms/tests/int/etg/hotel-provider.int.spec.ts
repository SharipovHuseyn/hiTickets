import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// ---------------------------------------------------------------------------
// Mocks — vi.hoisted ensures these are available when vi.mock factories run
// ---------------------------------------------------------------------------

const { mockCacheManager } = vi.hoisted(() => ({
  mockCacheManager: {
    generateKey: vi.fn().mockReturnValue('test-key'),
    get: vi.fn().mockResolvedValue(null),
    set: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock('@/integrations/travelpayouts/core/cache-manager', () => ({
  cacheManager: mockCacheManager,
}));

vi.mock('@/integrations/etg/config', () => ({
  getEtgConfig: () => ({
    keyId: 'test-key-id',
    apiKey: 'test-api-key',
    baseUrl: 'https://test.worldota.net',
    marker: null,
    timeout: 10_000,
  }),
}));

// Import module under test AFTER mocks
import { HotelProvider } from '@/integrations/etg/providers/hotel/index';

// ---------------------------------------------------------------------------
// Shared test data
// ---------------------------------------------------------------------------

const serpParams = {
  checkin: '2026-06-01',
  checkout: '2026-06-03',
  residency: 'ru',
  language: 'ru',
  guests: [{ adults: 2, children: [] }],
  region_id: 2395,
  currency: 'USD',
};

const hpParams = {
  checkin: '2026-06-01',
  checkout: '2026-06-03',
  residency: 'ru',
  language: 'ru',
  guests: [{ adults: 2, children: [] }],
  id: 'test_hotel',
  currency: 'USD',
};

const hotelIdsParams = {
  checkin: '2026-06-01',
  checkout: '2026-06-03',
  residency: 'ru',
  language: 'ru',
  guests: [{ adults: 2, children: [] }],
  hids: [12345, 67890],
  currency: 'USD',
};

const sortParams = {
  region_id: 2395,
  sort_type: 'b2b' as const,
  hotels_limit: 5,
};

const rawSerpResponse = {
  status: 'ok',
  data: {
    hotels: [
      {
        id: 'test_hotel',
        hid: 12345,
        name: 'Test Hotel',
        star_rating: 4,
        rates: [
          {
            daily_prices: [100, 100],
            currency_code: 'USD',
            match_hash: 'mh_abc',
            book_hash: 'bh_123',
            is_package: false,
            payment_options: {
              payment_types: [{ show_amount: 200, currency_code: 'USD' }],
            },
          },
        ],
      },
    ],
  },
};

const rawHpResponse = {
  status: 'ok',
  data: {
    id: 'test_hotel',
    rates: [
      {
        room_name: 'Standard Room',
        meal: 'breakfast',
        book_hash: 'bh_hp_456',
        payment_options: {
          payment_types: [{ show_amount: 300, currency_code: 'USD' }],
        },
        cancellation_policy: {
          free_cancellation_before: '2026-05-28T23:59:00',
        },
      },
    ],
  },
};

const rawSortResponse = {
  status: 'ok',
  data: {
    hotels: ['concorde_am_studio', 'berlin_marriott_hotel_2'],
  },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function stubFetchWith(body: unknown): void {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify(body), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    ),
  );
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('HotelProvider integration (ETG-03 to ETG-09)', () => {
  let provider: HotelProvider;

  beforeEach(() => {
    vi.clearAllMocks();
    stubFetchWith(rawSerpResponse);
    provider = new HotelProvider();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // -----------------------------------------------------------------------
  // Cache behaviour
  // -----------------------------------------------------------------------

  describe('cache behaviour', () => {
    it('searchByRegion: second identical call returns cached data without ETG request', async () => {
      // First call — cache miss
      mockCacheManager.get.mockResolvedValueOnce(null);
      const firstResult = await provider.searchByRegion(serpParams);
      expect(firstResult).toHaveLength(1);
      expect(mockCacheManager.set).toHaveBeenCalledTimes(1);

      // Second call — cache hit
      mockCacheManager.get.mockResolvedValueOnce({ data: firstResult });
      const secondResult = await provider.searchByRegion(serpParams);
      expect(secondResult).toEqual(firstResult);

      // fetch called only once (first call)
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    it('getHotelPage: second identical call returns cached data without ETG request', async () => {
      stubFetchWith(rawHpResponse);

      // First call — cache miss
      mockCacheManager.get.mockResolvedValueOnce(null);
      const firstResult = await provider.getHotelPage(hpParams);
      expect(firstResult.hid).toBe('test_hotel');
      expect(mockCacheManager.set).toHaveBeenCalledTimes(1);

      // Second call — cache hit
      mockCacheManager.get.mockResolvedValueOnce({ data: firstResult });
      const secondResult = await provider.getHotelPage(hpParams);
      expect(secondResult).toEqual(firstResult);

      expect(fetch).toHaveBeenCalledTimes(1);
    });

    it('cacheManager.set is called with disableL2: true for all methods', async () => {
      // searchByRegion
      mockCacheManager.get.mockResolvedValueOnce(null);
      await provider.searchByRegion(serpParams);

      // searchByHotelIds
      mockCacheManager.get.mockResolvedValueOnce(null);
      await provider.searchByHotelIds(hotelIdsParams);

      // getHotelPage
      stubFetchWith(rawHpResponse);
      mockCacheManager.get.mockResolvedValueOnce(null);
      await provider.getHotelPage(hpParams);

      // sortHotels
      stubFetchWith(rawSortResponse);
      mockCacheManager.get.mockResolvedValueOnce(null);
      await provider.sortHotels(sortParams);

      expect(mockCacheManager.set).toHaveBeenCalledTimes(4);
      for (const call of mockCacheManager.set.mock.calls) {
        expect(call[0]).toEqual(
          expect.objectContaining({
            key: expect.any(String),
            ttl: expect.any(Number),
            disableL2: true,
          }),
        );
      }
    });
  });

  // -----------------------------------------------------------------------
  // Contract tests — correct endpoints
  // -----------------------------------------------------------------------

  describe('contract tests', () => {
    it('searchByRegion passes correct endpoint and body to ETG', async () => {
      mockCacheManager.get.mockResolvedValueOnce(null);
      await provider.searchByRegion(serpParams);

      const [url, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(url).toContain('/api/b2b/v3/search/serp/region/');
      const body = JSON.parse(init.body as string);
      expect(body).toMatchObject(serpParams);
    });

    it('searchByHotelIds passes correct endpoint: /api/b2b/v3/search/serp/hotels/', async () => {
      mockCacheManager.get.mockResolvedValueOnce(null);
      await provider.searchByHotelIds(hotelIdsParams);

      const [url] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(url).toContain('/api/b2b/v3/search/serp/hotels/');
    });

    it('getHotelPage passes correct endpoint: /api/b2b/v3/hotel/page/', async () => {
      stubFetchWith(rawHpResponse);
      mockCacheManager.get.mockResolvedValueOnce(null);
      await provider.getHotelPage(hpParams);

      const [url] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(url).toContain('/api/b2b/v3/hotel/page/');
    });

    it('sortHotels passes correct endpoint and body to ETG', async () => {
      stubFetchWith(rawSortResponse);
      mockCacheManager.get.mockResolvedValueOnce(null);
      await provider.sortHotels(sortParams);

      const [url, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(url).toContain('/api/b2b/v3/search/hotelsort/');
      const body = JSON.parse(init.body as string);
      expect(body).toMatchObject(sortParams);
    });
  });

  // -----------------------------------------------------------------------
  // Transformer integration
  // -----------------------------------------------------------------------

  describe('transformer integration', () => {
    it('searchByRegion returns transformed HotelSearchResult[] with bookHash and isPackage', async () => {
      mockCacheManager.get.mockResolvedValueOnce(null);
      const results = await provider.searchByRegion(serpParams);

      expect(results).toHaveLength(1);
      const hotel = results[0];
      expect(hotel).toMatchObject({
        hid: 12345,
        name: 'Test Hotel',
        stars: 4,
        price: 200,
        currency: 'USD',
        matchHash: 'mh_abc',
        bookHash: 'bh_123',
        isPackage: false,
      });
    });

    it('getHotelPage returns transformed HotelPageResult with bookHash in rates', async () => {
      stubFetchWith(rawHpResponse);
      mockCacheManager.get.mockResolvedValueOnce(null);
      const result = await provider.getHotelPage(hpParams);

      expect(result.hid).toBe('test_hotel');
      expect(result.soldOut).toBe(false);
      expect(result.rates).toHaveLength(1);
      expect(result.rates[0].bookHash).toBe('bh_hp_456');
      expect(result.rates[0]).toMatchObject({
        roomName: 'Standard Room',
        boardType: 'bb',
        price: 300,
        currency: 'USD',
        bookHash: 'bh_hp_456',
        cancellationPolicy: 'refundable',
        freeCancellationBefore: '2026-05-28T23:59:00',
      });
    });

    it('sortHotels returns ordered hotel ids', async () => {
      stubFetchWith(rawSortResponse);
      mockCacheManager.get.mockResolvedValueOnce(null);

      const results = await provider.sortHotels(sortParams);
      expect(results).toEqual(['concorde_am_studio', 'berlin_marriott_hotel_2']);
    });
  });

  // -----------------------------------------------------------------------
  // Error handling
  // -----------------------------------------------------------------------

  describe('error handling', () => {
    it('searchByHotelIds returns [] for empty hids without calling cache or ETG', async () => {
      const result = await provider.searchByHotelIds({
        ...hotelIdsParams,
        hids: [],
      });

      expect(result).toEqual([]);
      expect(mockCacheManager.generateKey).not.toHaveBeenCalled();
      expect(fetch).not.toHaveBeenCalled();
    });

    it('searchByHotelIds throws for > 200 IDs', async () => {
      const tooManyIds = Array.from({ length: 201 }, (_, i) => i);

      await expect(
        provider.searchByHotelIds({ ...hotelIdsParams, hids: tooManyIds }),
      ).rejects.toThrow('max 200');
    });

    it('searchByRegion returns [] when ETG responds with hotels_not_found', async () => {
      stubFetchWith({ status: 'hotels_not_found' });
      mockCacheManager.get.mockResolvedValueOnce(null);

      const results = await provider.searchByRegion(serpParams);
      expect(results).toEqual([]);
    });

    it('sortHotels returns [] when ETG responds with hotels_not_found', async () => {
      stubFetchWith({ status: 'hotels_not_found' });
      mockCacheManager.get.mockResolvedValueOnce(null);

      const results = await provider.sortHotels(sortParams);
      expect(results).toEqual([]);
    });
  });

  // -----------------------------------------------------------------------
  // Residency contract (ETG-07)
  // -----------------------------------------------------------------------

  describe('residency contract (ETG-07)', () => {
    it('residency is included in request body for all methods', async () => {
      const fetchMock = vi.fn();

      // Helper to set up fetch mock and call a method, then return the parsed body
      async function callAndGetBody(
        method: () => Promise<unknown>,
        response: unknown,
      ): Promise<Record<string, unknown>> {
        fetchMock.mockImplementationOnce(() =>
          Promise.resolve(
            new Response(JSON.stringify(response), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }),
          ),
        );
        mockCacheManager.get.mockResolvedValueOnce(null);
        await method();
        const lastCall = fetchMock.mock.calls[fetchMock.mock.calls.length - 1];
        return JSON.parse(lastCall[1].body as string);
      }

      vi.stubGlobal('fetch', fetchMock);

      // Re-create provider after re-stubbing fetch
      const p = new HotelProvider();

      const serpBody = await callAndGetBody(
        () => p.searchByRegion(serpParams),
        rawSerpResponse,
      );
      expect(serpBody).toHaveProperty('residency', 'ru');

      const idsBody = await callAndGetBody(
        () => p.searchByHotelIds(hotelIdsParams),
        rawSerpResponse,
      );
      expect(idsBody).toHaveProperty('residency', 'ru');

      const hpBody = await callAndGetBody(
        () => p.getHotelPage(hpParams),
        rawHpResponse,
      );
      expect(hpBody).toHaveProperty('residency', 'ru');
    });
  });
});
