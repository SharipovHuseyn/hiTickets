// cms/src/integrations/etg/providers/hotel/search-methods.ts
// Additional search methods for HotelProvider — merged in index.ts

import { cacheManager } from '@/integrations/travelpayouts/core/cache-manager';
import { transformSerpResponse } from './transformers';
import type {
  HotelSearchResult,
  SearchByHotelIdsParams,
  SortResultsParams,
  RawSerpResponse,
} from './types';
import type { EtgHttpClient } from '../../core/http-client';

const SERP_TTL = 900; // 15 min — same as region SERP

/**
 * Search hotels by specific IDs (up to 200).
 * ETG endpoint: POST /api/b2b/v3/search/serp/hotels/
 * Use cases: similar hotels, recently viewed, re-check prices.
 */
export async function searchByHotelIds(
  client: EtgHttpClient,
  params: SearchByHotelIdsParams,
): Promise<HotelSearchResult[]> {
  if (params.ids.length === 0) return [];
  if (params.ids.length > 200) {
    throw new Error(`searchByHotelIds: max 200 IDs allowed, got ${params.ids.length}`);
  }

  const cacheKey = cacheManager.generateKey('etg', 'serp-ids', params as unknown as Record<string, unknown>);
  const cached = await cacheManager.get<HotelSearchResult[]>({ key: cacheKey, ttl: SERP_TTL, disableL2: true });
  if (cached) return cached.data;

  const resp = await client.request<RawSerpResponse>(
    '/api/b2b/v3/search/serp/hotels/',
    { body: params },
  );
  const results = transformSerpResponse(resp.data);

  await cacheManager.set({ key: cacheKey, ttl: SERP_TTL, disableL2: true }, results);
  return results;
}

/**
 * Sort SERP results by server-side criteria.
 * ETG endpoint: POST /api/b2b/v3/search/serp/region/sort/
 * Supported sort types: price, popularity, star_rating, review_score.
 */
export async function sortResults(
  client: EtgHttpClient,
  params: SortResultsParams,
): Promise<HotelSearchResult[]> {
  const cacheKey = cacheManager.generateKey('etg', 'serp-sort', params as unknown as Record<string, unknown>);
  const cached = await cacheManager.get<HotelSearchResult[]>({ key: cacheKey, ttl: SERP_TTL, disableL2: true });
  if (cached) return cached.data;

  const resp = await client.request<RawSerpResponse>(
    '/api/b2b/v3/search/serp/region/sort/',
    { body: params },
  );
  const results = transformSerpResponse(resp.data);

  await cacheManager.set({ key: cacheKey, ttl: SERP_TTL, disableL2: true }, results);
  return results;
}
