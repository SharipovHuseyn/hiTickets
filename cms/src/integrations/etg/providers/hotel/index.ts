// cms/src/integrations/etg/providers/hotel/index.ts
import { EtgHttpClient } from '../../core/http-client';
import { etgConfig } from '../../config';
import { redisCache } from '@/integrations/travelpayouts/core/redis-client';
import { transformSerpResponse, transformHotelPageResponse } from './transformers';
import type {
  HotelSearchResult,
  HotelPageResult,
  SerpRequestParams,
  HotelPageRequestParams,
  RawSerpResponse,
  RawHotelPageResponse,
} from './types';

const SERP_TTL = 900; // 15 min (ETG-03)
const HP_TTL = 600; // 10 min (ETG-04)

export class HotelProvider {
  // Constructor injection for testability (avoids etgConfig singleton in tests)
  constructor(private client: EtgHttpClient = new EtgHttpClient(etgConfig)) {}

  async searchSerp(params: SerpRequestParams): Promise<HotelSearchResult[]> {
    const cacheKey = this.buildKey('etg:serp:', params);
    const cached = await redisCache.get<HotelSearchResult[]>(cacheKey);
    if (cached) return cached.data;

    const resp = await this.client.request<RawSerpResponse>(
      '/api/b2b/v3/search/serp/region/',
      { body: params }
    );
    const results = transformSerpResponse(resp.data);

    await redisCache.set(cacheKey, results, SERP_TTL);
    return results;
  }

  async getHotelPage(params: HotelPageRequestParams): Promise<HotelPageResult> {
    const cacheKey = this.buildKey('etg:hp:', params);
    const cached = await redisCache.get<HotelPageResult>(cacheKey);
    if (cached) return cached.data;

    const resp = await this.client.request<RawHotelPageResponse>(
      '/api/b2b/v3/hotel/page/',
      { body: params }
    );
    const result = transformHotelPageResponse(resp.data);

    await redisCache.set(cacheKey, result, HP_TTL);
    return result;
  }

  private buildKey(prefix: string, params: object): string {
    const sorted = JSON.stringify(
      Object.fromEntries(Object.entries(params).sort())
    );
    return `${prefix}${Buffer.from(sorted).toString('base64').slice(0, 24)}`;
  }
}

export const hotelProvider = new HotelProvider();
