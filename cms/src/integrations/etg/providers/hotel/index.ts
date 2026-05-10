// cms/src/integrations/etg/providers/hotel/index.ts
import { EtgHttpClient } from '../../core/http-client';
import { getEtgConfig } from '../../config';
import { cacheManager } from '@/integrations/travelpayouts/core/cache-manager';
import { transformSerpResponse, transformHotelPageResponse } from './transformers';
import type {
  HotelSearchResult,
  HotelPageResult,
  SerpRequestParams,
  HotelPageRequestParams,
  SearchByHotelIdsParams,
  SortHotelsParams,
  RawSerpResponse,
  RawHotelPageResponse,
  RawSortHotelsResponse,
} from './types';

// ── Multicomplete types ───────────────────────────────────────────────────────

export interface MultiCompleteRequest {
  query: string;
  language?: string;
}

export interface MultiCompleteHotel {
  id: string;
  hid: number;
  name: string;
  region_id: number;
}

export interface MultiCompleteRegion {
  id: string;
  name: string;
  type: string;
  country_code: string;
}

export interface MultiCompleteResult {
  hotels: MultiCompleteHotel[] | null;
  regions: MultiCompleteRegion[] | null;
}

interface RawMultiCompleteResponse {
  data: MultiCompleteResult;
  debug?: unknown;
  error?: string | null;
  status?: string;
}

const SERP_TTL = 900; // 15 min (ETG-03)
const HP_TTL = 600; // 10 min (ETG-04)
const MULTI_TTL = 300; // 5 min — autocomplete results
const SORT_TTL = 900; // 15 min — sort-hotels ranking

function shouldCacheHotelSearchResults(results: HotelSearchResult[]): boolean {
	return results.length > 0;
}

export class HotelProvider {
  constructor(private client: EtgHttpClient = new EtgHttpClient(getEtgConfig())) {}

  /** Search hotels by region ID. ETG endpoint: POST /api/b2b/v3/search/serp/region/ */
  async searchByRegion(params: SerpRequestParams): Promise<HotelSearchResult[]> {
    const cacheKey = cacheManager.generateKey('etg', 'serp', params as unknown as Record<string, unknown>);
    const cached = await cacheManager.get<HotelSearchResult[]>({ key: cacheKey, ttl: SERP_TTL, disableL2: true });
    if (cached) return cached.data;

    const resp = await this.client.request<RawSerpResponse>(
      '/api/b2b/v3/search/serp/region/',
      { body: params },
    );
    const results = transformSerpResponse(resp.data);

    if (shouldCacheHotelSearchResults(results)) {
      await cacheManager.set({ key: cacheKey, ttl: SERP_TTL, disableL2: true }, results);
    }
    return results;
  }

  /** Search hotels by specific IDs (max 200). ETG endpoint: POST /api/b2b/v3/search/serp/hotels/ */
  async searchByHotelIds(params: SearchByHotelIdsParams): Promise<HotelSearchResult[]> {
    const inputIds = 'hids' in params ? params.hids : params.ids;
    if (inputIds.length === 0) return [];
    if (inputIds.length > 200) {
      throw new Error(`searchByHotelIds: max 200 IDs allowed, got ${inputIds.length}`);
    }

    const cacheKey = cacheManager.generateKey('etg', 'serp-ids', params as unknown as Record<string, unknown>);
    const cached = await cacheManager.get<HotelSearchResult[]>({ key: cacheKey, ttl: SERP_TTL, disableL2: true });
    if (cached) return cached.data;

    const resp = await this.client.request<RawSerpResponse>(
      '/api/b2b/v3/search/serp/hotels/',
      { body: params },
    );

    // Debug: log raw ETG SERP response structure for first hotel
    const firstHotel = resp.data?.data?.hotels?.[0];
    if (firstHotel) {
      console.log('[HotelProvider.searchByHotelIds] RAW first hotel:', JSON.stringify(firstHotel, null, 2));
      if (firstHotel.rates?.[0]) {
        console.log('[HotelProvider.searchByHotelIds] RAW first rate keys:', Object.keys(firstHotel.rates[0]));
      }
    }

    const results = transformSerpResponse(resp.data);

    if (shouldCacheHotelSearchResults(results)) {
      await cacheManager.set({ key: cacheKey, ttl: SERP_TTL, disableL2: true }, results);
    }
    return results;
  }

  /** Rank hotels in a region. ETG endpoint: POST /api/b2b/v3/search/hotelsort/ */
  async sortHotels(params: SortHotelsParams): Promise<string[]> {
    const cacheKey = cacheManager.generateKey('etg', 'hotel-sort', params as unknown as Record<string, unknown>);
    const cached = await cacheManager.get<string[]>({ key: cacheKey, ttl: SORT_TTL, disableL2: true });
    if (cached) return cached.data;

    const resp = await this.client.request<RawSortHotelsResponse>(
      '/api/b2b/v3/search/hotelsort/',
      {
        body: {
          ...params,
          sort_type: params.sort_type ?? 'b2b',
        },
      },
    );
    const hotels = Array.isArray(resp.data?.data?.hotels)
      ? resp.data.data.hotels.filter((hotelId): hotelId is string => typeof hotelId === 'string' && hotelId.length > 0)
      : [];

    await cacheManager.set({ key: cacheKey, ttl: SORT_TTL, disableL2: true }, hotels);
    return hotels;
  }

  /** Get hotel page with rates. ETG endpoint: POST /api/b2b/v3/hotel/page/ */
  async getHotelPage(params: HotelPageRequestParams): Promise<HotelPageResult> {
    const cacheKey = cacheManager.generateKey('etg', 'hp', params as unknown as Record<string, unknown>);
    const cached = await cacheManager.get<HotelPageResult>({ key: cacheKey, ttl: HP_TTL, disableL2: true });
    if (cached) return cached.data;

    const resp = await this.client.request<RawHotelPageResponse>(
      '/api/b2b/v3/hotel/page/',
      { body: params },
    );
    const result = transformHotelPageResponse(resp.data);

    await cacheManager.set({ key: cacheKey, ttl: HP_TTL, disableL2: true }, result);
    return result;
  }

  /**
   * Autocomplete for hotels and regions. ETG endpoint: POST /api/b2b/v3/search/multicomplete/
   * Returns up to 5 hotels and up to 5 regions matching the query prefix.
   */
  async multicomplete(params: MultiCompleteRequest): Promise<MultiCompleteResult> {
    const cacheKey = cacheManager.generateKey('etg', 'multi', params as unknown as Record<string, unknown>);
    const cached = await cacheManager.get<MultiCompleteResult>({ key: cacheKey, ttl: MULTI_TTL, disableL2: true });
    if (cached) {
      console.log(`[HotelProvider.multicomplete] cache hit for query="${params.query}"`);
      return cached.data;
    }

    console.log(`[HotelProvider.multicomplete] calling ETG multicomplete, query="${params.query}", language="${params.language ?? 'ru'}"`);
    const resp = await this.client.request<RawMultiCompleteResponse>(
      '/api/b2b/v3/search/multicomplete/',
      { body: { query: params.query, language: params.language ?? 'ru' }, timeout: 5_000 },
    );

    if (!resp.ok) {
      console.error(`[HotelProvider.multicomplete] ETG error ${resp.status}:`, resp.data);
      throw new Error(`ETG multicomplete failed with status ${resp.status}`);
    }

    const result: MultiCompleteResult = {
      hotels: resp.data?.data?.hotels ?? null,
      regions: resp.data?.data?.regions ?? null,
    };

    console.log(`[HotelProvider.multicomplete] got ${result.hotels?.length ?? 0} hotels, ${result.regions?.length ?? 0} regions`);
    await cacheManager.set({ key: cacheKey, ttl: MULTI_TTL, disableL2: true }, result);
    return result;
  }
}

export const hotelProvider = new HotelProvider();
