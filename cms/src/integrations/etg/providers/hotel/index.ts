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
  SortResultsParams,
  RawSerpResponse,
  RawHotelPageResponse,
} from './types';

const SERP_TTL = 900; // 15 min (ETG-03)
const HP_TTL = 600; // 10 min (ETG-04)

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
    if (params.ids.length === 0) return [];
    if (params.ids.length > 200) {
      throw new Error(`searchByHotelIds: max 200 IDs allowed, got ${params.ids.length}`);
    }

    const cacheKey = cacheManager.generateKey('etg', 'serp-ids', params as unknown as Record<string, unknown>);
    const cached = await cacheManager.get<HotelSearchResult[]>({ key: cacheKey, ttl: SERP_TTL, disableL2: true });
    if (cached) return cached.data;

    const resp = await this.client.request<RawSerpResponse>(
      '/api/b2b/v3/search/serp/hotels/',
      { body: params },
    );
    const results = transformSerpResponse(resp.data);

    await cacheManager.set({ key: cacheKey, ttl: SERP_TTL, disableL2: true }, results);
    return results;
  }

  /** Sort SERP results server-side. ETG endpoint: POST /api/b2b/v3/search/serp/region/sort/ */
  async sortResults(params: SortResultsParams): Promise<HotelSearchResult[]> {
    const cacheKey = cacheManager.generateKey('etg', 'serp-sort', params as unknown as Record<string, unknown>);
    const cached = await cacheManager.get<HotelSearchResult[]>({ key: cacheKey, ttl: SERP_TTL, disableL2: true });
    if (cached) return cached.data;

    const resp = await this.client.request<RawSerpResponse>(
      '/api/b2b/v3/search/serp/region/sort/',
      { body: params },
    );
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
}

export const hotelProvider = new HotelProvider();
