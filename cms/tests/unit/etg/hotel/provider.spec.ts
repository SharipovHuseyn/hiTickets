import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock redisCache BEFORE importing HotelProvider
vi.mock('@/integrations/travelpayouts/core/redis-client', () => ({
  redisCache: {
    get: vi.fn(),
    set: vi.fn().mockResolvedValue(true),
  },
}));

// Mock etgConfig singleton to avoid requiring ETG env vars in tests
vi.mock('@/integrations/etg/config', () => ({
  etgConfig: {
    keyId: 'test-key',
    apiKey: 'test-secret',
    baseUrl: 'https://api-sandbox.worldota.net',
    marker: 'test-marker',
    timeout: 5_000,
  },
}));

import { HotelProvider } from '@/integrations/etg/providers/hotel/index';
import { redisCache } from '@/integrations/travelpayouts/core/redis-client';

const mockSerpResult = [{ hid: 'test_hotel', name: 'Test Hotel', stars: 4, price: 200, currency: 'USD', matchHash: 'abc' }];
const mockHpResult = { hid: 'test_hotel', rates: [], soldOut: true };

describe('HotelProvider (ETG-03, ETG-04)', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('searchSerp', () => {
    it('returns cached value without calling ETG on cache hit (ETG-03)', async () => {
      (redisCache.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ data: mockSerpResult });

      const provider = new HotelProvider();
      const serpParams = { checkin: '2026-06-01', checkout: '2026-06-03', residency: 'ru', language: 'ru', guests: [{ adults: 2, children: [] }], region_id: 2395, currency: 'USD' };
      const result = await provider.searchSerp(serpParams);

      expect(result).toEqual(mockSerpResult);
      expect(fetch).not.toHaveBeenCalled();
      expect(redisCache.set).not.toHaveBeenCalled();
    });

    it('calls ETG and caches result on cache miss (ETG-03)', async () => {
      (redisCache.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce(null);
      (fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
        new Response(JSON.stringify({ status: 'ok', data: { hotels: [{ id: 'test_hotel', name: 'Test Hotel', star_rating: 4, rates: [{ daily_prices: [100], currency_code: 'USD', match_hash: 'abc', payment_options: { payment_types: [{ show_amount: 200, currency_code: 'USD' }] } }] }] } }), { status: 200 })
      );

      const provider = new HotelProvider();
      const serpParams = { checkin: '2026-06-01', checkout: '2026-06-03', residency: 'ru', language: 'ru', guests: [{ adults: 2, children: [] }], region_id: 2395, currency: 'USD' };
      const result = await provider.searchSerp(serpParams);

      expect(fetch).toHaveBeenCalledOnce();
      expect(redisCache.set).toHaveBeenCalledWith(
        expect.stringMatching(/^etg:serp:/),
        expect.any(Array),
        900  // 15 min TTL
      );
      expect(result[0].hid).toBe('test_hotel');
    });
  });

  describe('getHotelPage', () => {
    it('returns cached value without calling ETG on cache hit (ETG-04)', async () => {
      (redisCache.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ data: mockHpResult });

      const provider = new HotelProvider();
      const hpParams = { checkin: '2026-06-01', checkout: '2026-06-03', residency: 'ru', language: 'ru', guests: [{ adults: 2, children: [] }], id: 'test_hotel', currency: 'USD' };
      const result = await provider.getHotelPage(hpParams);

      expect(result).toEqual(mockHpResult);
      expect(fetch).not.toHaveBeenCalled();
    });

    it('calls ETG and caches result on cache miss (ETG-04)', async () => {
      (redisCache.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce(null);
      (fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
        new Response(JSON.stringify({ status: 'ok', data: { id: 'test_hotel', rates: [] } }), { status: 200 })
      );

      const provider = new HotelProvider();
      const hpParams = { checkin: '2026-06-01', checkout: '2026-06-03', residency: 'ru', language: 'ru', guests: [{ adults: 2, children: [] }], id: 'test_hotel', currency: 'USD' };
      const result = await provider.getHotelPage(hpParams);

      expect(fetch).toHaveBeenCalledOnce();
      expect(redisCache.set).toHaveBeenCalledWith(
        expect.stringMatching(/^etg:hp:/),
        expect.any(Object),
        600  // 10 min TTL
      );
      expect(result.hid).toBe('test_hotel');
      expect(result.soldOut).toBe(true);
    });
  });
});
