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
  RawSerpResponse,
  RawHotelPageResponse,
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

    await cacheManager.set({ key: cacheKey, ttl: SERP_TTL, disableL2: true }, results);
    return results;
  }

  /** Search hotels by specific IDs (max 200). ETG endpoint: POST /api/b2b/v3/search/serp/hotels/ */
  async searchByHotelIds(params: SearchByHotelIdsParams): Promise<HotelSearchResult[]> {
    if (params.hids.length === 0) return [];
    if (params.hids.length > 200) {
      throw new Error(`searchByHotelIds: max 200 IDs allowed, got ${params.hids.length}`);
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

    await cacheManager.set({ key: cacheKey, ttl: SERP_TTL, disableL2: true }, results);
    return results;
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
