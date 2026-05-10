import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock cacheManager BEFORE importing HotelProvider
vi.mock('@/integrations/travelpayouts/core/cache-manager', () => ({
  cacheManager: {
    generateKey: vi.fn().mockReturnValue('test-cache-key'),
    get: vi.fn(),
    set: vi.fn().mockResolvedValue(undefined),
  },
}));

// Mock getEtgConfig as a function to avoid requiring ETG env vars in tests
vi.mock('@/integrations/etg/config', () => ({
  getEtgConfig: vi.fn().mockReturnValue({
    keyId: 'test-key',
    apiKey: 'test-secret',
    baseUrl: 'https://api-sandbox.worldota.net',
    marker: 'test-marker',
    timeout: 5_000,
  }),
}));

import { HotelProvider } from '@/integrations/etg/providers/hotel/index';
import { cacheManager } from '@/integrations/travelpayouts/core/cache-manager';

const mockSerpResult = [
  {
    hid: 12345,
    name: 'Test Hotel',
    stars: 4,
    price: 200,
    currency: 'USD',
    matchHash: 'abc',
    bookHash: 'bh_test',
    isPackage: false,
  },
];
const mockHpResult = { hid: 'test_hotel', rates: [], soldOut: true };

// Shared raw SERP API response used for cache-miss tests
const rawSerpApiResponse = {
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
            daily_prices: [100],
            currency_code: 'USD',
            match_hash: 'abc',
            book_hash: 'bh_test',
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

const rawSortApiResponse = {
  status: 'ok',
  data: {
    hotels: ['concorde_am_studio', 'berlin_marriott_hotel_2'],
  },
};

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

const searchByIdsParams = {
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

describe('HotelProvider (ETG-03, ETG-04)', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('searchByRegion', () => {
    it('returns cached value without calling ETG on cache hit (ETG-03)', async () => {
      (cacheManager.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ data: mockSerpResult });

      const provider = new HotelProvider();
      const result = await provider.searchByRegion(serpParams);

      expect(result).toEqual(mockSerpResult);
      expect(fetch).not.toHaveBeenCalled();
      expect(cacheManager.set).not.toHaveBeenCalled();
    });

    it('calls ETG and caches result on cache miss (ETG-03)', async () => {
      (cacheManager.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce(null);
      (fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
        new Response(JSON.stringify(rawSerpApiResponse), { status: 200 }),
      );

      const provider = new HotelProvider();
      const result = await provider.searchByRegion(serpParams);

      expect(fetch).toHaveBeenCalledOnce();
      expect(cacheManager.set).toHaveBeenCalledWith(
        { key: 'test-cache-key', ttl: 900, disableL2: true },
        expect.any(Array),
      );
      expect(result[0].hid).toBe(12345);
      expect(result[0].bookHash).toBe('bh_test');
      expect(result[0].isPackage).toBe(false);
    });

    it('does not cache empty transformed results on cache miss', async () => {
      (cacheManager.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce(null);
      (fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
        new Response(JSON.stringify({ status: 'ok', data: { hotels: [] } }), { status: 200 }),
      );

      const provider = new HotelProvider();
      const result = await provider.searchByRegion(serpParams);

      expect(result).toEqual([]);
      expect(cacheManager.set).not.toHaveBeenCalled();
    });
  });

  describe('searchByHotelIds', () => {
    it('returns empty array when hids is empty without calling cache or fetch', async () => {
      const provider = new HotelProvider();
      const result = await provider.searchByHotelIds({ ...searchByIdsParams, hids: [] });

      expect(result).toEqual([]);
      expect(cacheManager.generateKey).not.toHaveBeenCalled();
      expect(cacheManager.get).not.toHaveBeenCalled();
      expect(fetch).not.toHaveBeenCalled();
    });

    it('throws error when more than 200 IDs provided', async () => {
      const provider = new HotelProvider();
      const tooManyIds = Array.from({ length: 201 }, (_, i) => i);

      await expect(
        provider.searchByHotelIds({ ...searchByIdsParams, hids: tooManyIds }),
      ).rejects.toThrow('searchByHotelIds: max 200 IDs allowed, got 201');

      expect(cacheManager.generateKey).not.toHaveBeenCalled();
      expect(fetch).not.toHaveBeenCalled();
    });

    it('returns cached value on cache hit', async () => {
      (cacheManager.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ data: mockSerpResult });

      const provider = new HotelProvider();
      const result = await provider.searchByHotelIds(searchByIdsParams);

      expect(result).toEqual(mockSerpResult);
      expect(fetch).not.toHaveBeenCalled();
      expect(cacheManager.set).not.toHaveBeenCalled();
    });

    it('calls ETG /api/b2b/v3/search/serp/hotels/ and caches on miss', async () => {
      (cacheManager.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce(null);
      (fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
        new Response(JSON.stringify(rawSerpApiResponse), { status: 200 }),
      );

      const provider = new HotelProvider();
      const result = await provider.searchByHotelIds(searchByIdsParams);

      expect(fetch).toHaveBeenCalledOnce();
      // Verify the correct endpoint was called
      const fetchCall = (fetch as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(fetchCall[0]).toContain('/api/b2b/v3/search/serp/hotels/');
      expect(cacheManager.set).toHaveBeenCalledWith(
        { key: 'test-cache-key', ttl: 900, disableL2: true },
        expect.any(Array),
      );
      expect(result[0].hid).toBe(12345);
    });

    it('does not cache empty transformed hotel-id results on cache miss', async () => {
      (cacheManager.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce(null);
      (fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
        new Response(JSON.stringify({ status: 'ok', data: { hotels: [] } }), { status: 200 }),
      );

      const provider = new HotelProvider();
      const result = await provider.searchByHotelIds(searchByIdsParams);

      expect(result).toEqual([]);
      expect(cacheManager.set).not.toHaveBeenCalled();
    });
  });

  describe('getHotelPage', () => {
    it('returns cached value without calling ETG on cache hit (ETG-04)', async () => {
      (cacheManager.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ data: mockHpResult });

      const provider = new HotelProvider();
      const result = await provider.getHotelPage(hpParams);

      expect(result).toEqual(mockHpResult);
      expect(fetch).not.toHaveBeenCalled();
      expect(cacheManager.set).not.toHaveBeenCalled();
    });

    it('calls ETG and caches result on cache miss (ETG-04)', async () => {
      (cacheManager.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce(null);
      (fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
        new Response(JSON.stringify({ status: 'ok', data: { id: 'test_hotel', rates: [] } }), { status: 200 }),
      );

      const provider = new HotelProvider();
      const result = await provider.getHotelPage(hpParams);

      expect(fetch).toHaveBeenCalledOnce();
      expect(cacheManager.set).toHaveBeenCalledWith(
        { key: 'test-cache-key', ttl: 600, disableL2: true },
        expect.any(Object),
      );
      expect(result.hid).toBe('test_hotel');
      expect(result.soldOut).toBe(true);
    });
  });

  describe('sortHotels', () => {
    it('returns cached value without calling ETG on cache hit', async () => {
      (cacheManager.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
        data: ['concorde_am_studio'],
      });

      const provider = new HotelProvider();
      const result = await provider.sortHotels(sortParams);

      expect(result).toEqual(['concorde_am_studio']);
      expect(fetch).not.toHaveBeenCalled();
      expect(cacheManager.set).not.toHaveBeenCalled();
    });

    it('calls ETG /api/b2b/v3/search/hotelsort/ and caches on miss', async () => {
      (cacheManager.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce(null);
      (fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
        new Response(JSON.stringify(rawSortApiResponse), { status: 200 }),
      );

      const provider = new HotelProvider();
      const result = await provider.sortHotels(sortParams);

      expect(fetch).toHaveBeenCalledOnce();
      const fetchCall = (fetch as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(fetchCall[0]).toContain('/api/b2b/v3/search/hotelsort/');
      expect(cacheManager.set).toHaveBeenCalledWith(
        { key: 'test-cache-key', ttl: 900, disableL2: true },
        ['concorde_am_studio', 'berlin_marriott_hotel_2'],
      );
      expect(result).toEqual(['concorde_am_studio', 'berlin_marriott_hotel_2']);
    });
  });
});
