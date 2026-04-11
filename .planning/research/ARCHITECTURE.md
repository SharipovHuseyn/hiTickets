# Architecture Patterns: ETG Hotel Integration

**Domain:** Hotel search API integration (ETG / Emerging Travel Group)
**Researched:** 2026-03-08
**Based on:** Direct codebase analysis of existing Aviasales/Travelpayouts integration

---

## 1. Directory Structure

```
cms/src/integrations/
  travelpayouts/                      ← EXISTING (flights) — do not modify
    core/
      cache-manager.ts                ← CacheManager singleton (shared)
      redis-client.ts
      rate-limiter.ts
      http-client.ts                  ← Existing GET+token-in-query client
      provider-registry.ts
    providers/
      base-provider.ts                ← Existing GET-based abstract base
      aviasales/
        index.ts
        endpoints.ts
        transformers.ts
        types.ts
    config.ts
    enrichment.ts
    types.ts
    index.ts

  etg/                                ← NEW (hotels)
    core/
      http-client.ts                  ← EtgHttpClient (Basic Auth + POST JSON)
      config.ts                       ← ETG env config
      types.ts                        ← ETG-specific shared types + ApiResponse
    providers/
      base-provider.ts                ← EtgBaseProvider (POST-aware cachedRequest)
      hotel/
        index.ts                      ← HotelProvider class + singleton export
        endpoints.ts                  ← ETG endpoint constants + body builders
        transformers.ts               ← ETG raw → normalized types
        types.ts                      ← TypeScript types for ETG responses

cms/src/seed/
  etg/                                ← NEW dump scripts
    run-hotel-dump.ts                 ← Full hotel dump runner (tsx entry)
    run-region-dump.ts                ← Region dump + City mapping runner
    run-region-match.ts               ← Manual curation / match review script
    lib/
      hotel-dump-processor.ts         ← Core dump streaming + upsert logic
      region-dump-processor.ts        ← Region data fetching + matching logic
      region-matcher.ts               ← Coordinate + name matching algorithms
      payload-client.ts               ← Standalone Payload initializer (shared)

cms/src/app/api/v1/
  hotels/
    serp/
      route.ts                        ← POST /api/v1/hotels/serp
    page/
      route.ts                        ← POST /api/v1/hotels/page
    [hotelId]/
      route.ts                        ← GET /api/v1/hotels/:hotelId (static page data)

cms/src/collections/
  Hotels/
    config.ts                         ← Hotels Payload collection
  Cities/
    config.ts                         ← ADD etgRegionId field here (existing file)
```

---

## 2. EtgHttpClient Design

### Why a separate client (not a subclass of HttpClient)

The existing `HttpClient` hardcodes `X-Access-Token` header and builds query-param URLs (including `marker`). ETG uses HTTP Basic Auth and sends all data in POST bodies. The auth mechanism and URL building are fundamentally different — subclassing would require overriding both methods plus the constructor signature would diverge (`ProviderConfig` has `token: string` but ETG needs `keyId + apiKey`).

**Decision: Create `EtgHttpClient` as a standalone class** following the same structural conventions as `HttpClient` but without inheriting it. It implements the same `request<T>()` interface so it can be used transparently by `EtgBaseProvider`.

### EtgHttpClient implementation

```typescript
// cms/src/integrations/etg/core/http-client.ts

export interface EtgClientConfig {
  name: string;
  baseUrl: string;
  keyId: string;
  apiKey: string;
  timeout?: number;   // default 120_000ms (SERP can take up to 100s)
  retries?: number;   // default 2 (long timeouts, don't retry aggressively)
}

export interface EtgRequestOptions {
  body: unknown;       // Always required — ETG is POST-only
  timeout?: number;    // Override per-request (SERP vs hotel/page differ)
  retries?: number;
}

export interface EtgHttpResponse<T> {
  ok: boolean;
  status: number;
  statusText: string;
  data: T;
  duration: number;
}

export class EtgHttpClient {
  private config: EtgClientConfig;
  private authHeader: string;

  constructor(config: EtgClientConfig) {
    this.config = config;
    // Basic Auth: base64("KEY_ID:API_KEY")
    this.authHeader = `Basic ${Buffer.from(`${config.keyId}:${config.apiKey}`).toString('base64')}`;
  }

  async post<T>(endpoint: string, options: EtgRequestOptions): Promise<EtgHttpResponse<T>> {
    const startTime = Date.now();
    const timeout = options.timeout ?? this.config.timeout ?? 120_000;
    const retries = options.retries ?? this.config.retries ?? 2;

    const url = new URL(endpoint, this.config.baseUrl).toString();

    const headers = new Headers({
      'Authorization': this.authHeader,
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    });

    const body = JSON.stringify(options.body);

    console.log(`[EtgHttpClient] POST ${url}`);

    try {
      const response = await this.fetchWithRetry(url, { method: 'POST', headers, body }, retries, timeout);
      const duration = Date.now() - startTime;

      let data: T;
      const ct = response.headers.get('content-type');
      if (ct?.includes('application/json')) {
        data = await response.json() as T;
      } else {
        data = await response.text() as unknown as T;
      }

      console.log(`[EtgHttpClient] Response ${response.status} in ${duration}ms`);
      return { ok: response.ok, status: response.status, statusText: response.statusText, data, duration };
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error(`[EtgHttpClient] Error after ${duration}ms:`, error);
      throw error;
    }
  }

  // Streaming POST — for dump endpoints that return a download URL, not the file itself
  // The actual file download is handled separately (see dump processor)
  async postForUrl<T>(endpoint: string, body: unknown): Promise<T> {
    const response = await this.post<T>(endpoint, { body, timeout: 30_000 });
    if (!response.ok) {
      throw new Error(`ETG API error ${response.status}: ${response.statusText}`);
    }
    return response.data;
  }

  private async fetchWithRetry(
    url: string,
    init: RequestInit,
    retries: number,
    timeout: number,
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, { ...init, signal: controller.signal });
      clearTimeout(timeoutId);

      // Retry only on 5xx or 429, not on ETG business errors (400 range)
      if (retries > 0 && (response.status >= 500 || response.status === 429)) {
        const delay = Math.pow(2, 2 - retries) * 2000; // 2s, 4s
        console.warn(`[EtgHttpClient] Retry after ${delay}ms (status ${response.status})`);
        await new Promise(r => setTimeout(r, delay));
        return this.fetchWithRetry(url, init, retries - 1, timeout);
      }

      return response;
    } catch (error) {
      clearTimeout(timeoutId);

      if (retries > 0) {
        const delay = Math.pow(2, 2 - retries) * 2000;
        console.warn(`[EtgHttpClient] Retry after ${delay}ms (error)`);
        await new Promise(r => setTimeout(r, delay));
        return this.fetchWithRetry(url, init, retries - 1, timeout);
      }
      throw error;
    }
  }
}
```

### ETG Config

```typescript
// cms/src/integrations/etg/core/config.ts

export interface EtgConfig {
  name: string;
  baseUrl: string;
  keyId: string;
  apiKey: string;
  timeout: number;
  retries: number;
}

function getEnv(name: string, required = true): string {
  const value = process.env[name];
  if (required && !value) throw new Error(`Missing required env: ${name}`);
  return value || '';
}

export function getEtgConfig(): EtgConfig {
  return {
    name: 'etg',
    baseUrl: getEnv('ETG_BASE_URL', false) || 'https://api.worldota.net',
    keyId: getEnv('ETG_KEY_ID'),
    apiKey: getEnv('ETG_API_KEY'),
    timeout: 120_000,  // SERP can take up to 100s
    retries: 2,
  };
}

export const etgConfig = getEtgConfig();
```

**Required env vars:**
```
ETG_KEY_ID=...
ETG_API_KEY=...
ETG_BASE_URL=https://api.worldota.net   # optional
```

---

## 3. EtgBaseProvider: POST-Aware Pattern

The existing `BaseProvider.cachedRequest()` hardcodes `method: 'GET'`. ETG needs `method: 'POST'` with a JSON body as the cache miss path. The cache key is derived from the body params, not query params.

### Key differences vs Aviasales BaseProvider

| Aspect | Aviasales BaseProvider | EtgBaseProvider |
|--------|----------------------|-----------------|
| HTTP method | GET | POST |
| Params location | Query string | JSON body |
| Cache key source | `params` object (query params) | `body` object |
| Cache key format | `provider:endpoint:sha256(params)` | `etg:{type}:{structured-key}` |
| HTTP client | `HttpClient` (token in header) | `EtgHttpClient` (Basic Auth) |
| Timeout | 10s default | 120s default |

### EtgBaseProvider implementation

```typescript
// cms/src/integrations/etg/providers/base-provider.ts

import { EtgHttpClient } from '../core/http-client';
import { cacheManager } from '../../travelpayouts/core/cache-manager'; // REUSE existing
import { rateLimiter } from '../../travelpayouts/core/rate-limiter';   // REUSE existing
import type { EtgConfig } from '../core/config';
import type { ApiResponse } from '../core/types';

// ETG-specific TTLs (in seconds) — decided up front
export const ETG_CACHE_TTL = {
  'hotels.serp':       60 * 15,  // 15 min — SERP results
  'hotels.page':       60 * 10,  // 10 min — hotel page
  'hotels.dump.url':   60 * 60,  // 1 hour — dump download URL
} as const;

export type EtgCacheTTLKey = keyof typeof ETG_CACHE_TTL;

export abstract class EtgBaseProvider {
  protected http: EtgHttpClient;
  protected config: EtgConfig;

  constructor(config: EtgConfig) {
    this.config = config;
    this.http = new EtgHttpClient(config);
  }

  protected abstract getRateLimiterName(): string;

  /**
   * POST with caching. Cache key is derived from body params.
   * Unlike BaseProvider, we accept a pre-built cacheKey (not derived from endpoint+params)
   * because ETG callers already build structured keys like etg:serp:{regionId}:{...}.
   */
  protected async cachedPost<T>(
    endpoint: string,
    body: unknown,
    cacheKey: string,
    ttlKey: EtgCacheTTLKey,
    options?: { skipCache?: boolean; requestTimeout?: number },
  ): Promise<ApiResponse<T>> {
    const requestId = this.generateRequestId();
    const startTime = Date.now();
    const ttl = ETG_CACHE_TTL[ttlKey];

    // L1 cache check (Redis → in-memory)
    if (!options?.skipCache) {
      const cached = await cacheManager.get<T>({ key: cacheKey, ttl, disableL2: true });
      if (cached && !cached.isStale) {
        return {
          success: true,
          data: cached.data,
          meta: { requestId, duration: Date.now() - startTime, fromCache: true, provider: this.config.name },
        };
      }
    }

    // Rate limit check
    const limiterName = this.getRateLimiterName();
    if (!rateLimiter.acquire(limiterName)) {
      const waitTime = rateLimiter.getWaitTime(limiterName);
      // Return stale cache if available
      const stale = await cacheManager.get<T>({ key: cacheKey, ttl, staleWhileRevalidate: true, disableL2: true });
      if (stale) {
        return {
          success: true,
          data: stale.data,
          meta: { requestId, duration: Date.now() - startTime, fromCache: true, provider: this.config.name },
        };
      }
      return {
        success: false,
        error: { code: 'RATE_LIMITED', message: `Rate limit exceeded, retry after ${waitTime}ms`, details: { waitTime } },
        meta: { requestId, duration: Date.now() - startTime, fromCache: false, provider: this.config.name },
      };
    }

    // HTTP POST
    try {
      const response = await this.http.post<T>(endpoint, {
        body,
        timeout: options?.requestTimeout ?? this.config.timeout,
      });

      if (!response.ok) {
        return {
          success: false,
          error: { code: `HTTP_${response.status}`, message: response.statusText, details: response.data },
          meta: { requestId, duration: response.duration, fromCache: false, provider: this.config.name },
        };
      }

      // Save to L1 cache (no L2 — ETG uses Redis-only as decided)
      await cacheManager.set({ key: cacheKey, ttl, disableL2: true }, response.data);

      return {
        success: true,
        data: response.data,
        meta: { requestId, duration: response.duration, fromCache: false, provider: this.config.name },
      };
    } catch (error) {
      // Stale fallback on error
      const stale = await cacheManager.get<T>({ key: cacheKey, ttl, staleWhileRevalidate: true, disableL2: true });
      if (stale) {
        console.warn(`[${this.config.name}] API error, using stale cache`);
        return {
          success: true,
          data: stale.data,
          meta: { requestId, duration: Date.now() - startTime, fromCache: true, provider: this.config.name },
        };
      }
      return {
        success: false,
        error: { code: 'REQUEST_FAILED', message: error instanceof Error ? error.message : 'Unknown error', details: error },
        meta: { requestId, duration: Date.now() - startTime, fromCache: false, provider: this.config.name },
      };
    }
  }

  private generateRequestId(): string {
    return `${this.config.name}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }
}

// Register ETG rate limiter
// ETG B2B API limit: verify from ETG docs (assume 60 req/min conservatively)
import { rateLimiter } from '../../travelpayouts/core/rate-limiter';
rateLimiter.register('etg', { maxTokens: 60, windowMs: 60_000 });
```

---

## 4. Hotel Provider: endpoints.ts and transformers.ts for POST-Based API

### endpoints.ts pattern for POST APIs

For GET APIs, `endpoints.ts` holds URL path constants and URL builder functions. For POST APIs, it holds URL path constants AND **body builder functions** (replacing URL builders).

```typescript
// cms/src/integrations/etg/providers/hotel/endpoints.ts

export const ETG_ENDPOINTS = {
  SERP_REGION: '/api/b2b/v3/search/serp/region/',
  HOTEL_PAGE:  '/api/b2b/v3/hotel/page/',
  HOTEL_DUMP:  '/api/b2b/v3/hotel/dump/',
} as const;

// ── Cache key builders (structured, not hashed) ──────────────────────────────
// Cache key format decided: etg:serp:{regionId}:{checkin}:{checkout}:{guests}:{currency}:{residency}

export function buildSerpCacheKey(params: {
  regionId: number;
  checkin: string;    // YYYY-MM-DD
  checkout: string;   // YYYY-MM-DD
  guests: string;     // serialized, e.g. "2" or "2,1-5"
  currency: string;
  residency: string;
}): string {
  return `etg:serp:${params.regionId}:${params.checkin}:${params.checkout}:${params.guests}:${params.currency}:${params.residency}`;
}

export function buildHotelPageCacheKey(params: {
  hotelId: string | number;
  checkin: string;
  checkout: string;
  guests: string;
  currency: string;
}): string {
  return `etg:page:${params.hotelId}:${params.checkin}:${params.checkout}:${params.guests}:${params.currency}`;
}

// ── POST body builders ────────────────────────────────────────────────────────

export interface SerpRequestBody {
  region_id: number;
  checkin: string;         // YYYY-MM-DD
  checkout: string;        // YYYY-MM-DD
  guests: Array<{ adults: number; children?: number[] }>;
  currency: string;        // USD, EUR, RUB
  residency: string;       // country code: ru, us, ...
  language?: string;       // ETG request language (mapped from validated CMS locale)
  upsells?: { breakfast?: boolean };
  filters?: {
    price?: { min?: number; max?: number };
    stars?: number[];
    property_types?: string[];
  };
}

export function buildSerpBody(params: {
  regionId: number;
  checkin: string;
  checkout: string;
  adults: number;
  children?: number[];
  currency?: string;
  residency?: string;
  language?: string;       // ETG request language (mapped from validated CMS locale)
}): SerpRequestBody {
  return {
    region_id: params.regionId,
    checkin: params.checkin,
    checkout: params.checkout,
    guests: [{ adults: params.adults, children: params.children }],
    currency: params.currency ?? 'USD',
    residency: params.residency ?? 'ru',
    language: params.language ?? 'ru',
  };
}

export interface HotelPageRequestBody {
  id: string | number;   // ETG hotel ID (hid)
  checkin: string;
  checkout: string;
  guests: Array<{ adults: number; children?: number[] }>;
  currency: string;
  residency: string;
  language?: string;       // ETG request language (mapped from validated CMS locale)
}

export function buildHotelPageBody(params: {
  hotelId: string | number;
  checkin: string;
  checkout: string;
  adults: number;
  children?: number[];
  currency?: string;
  residency?: string;
}): HotelPageRequestBody {
  return {
    id: params.hotelId,
    checkin: params.checkin,
    checkout: params.checkout,
    guests: [{ adults: params.adults, children: params.children }],
    currency: params.currency ?? 'USD',
    residency: params.residency ?? 'ru',
    language: 'ru',
  };
}

export interface DumpRequestBody {
  language: string;       // ru, en
  inventory?: string[];   // subset of fields to include
}

export function buildDumpBody(language = 'ru'): DumpRequestBody {
  return { language };
}

// Serialize guests array for cache key
export function serializeGuests(guests: Array<{ adults: number; children?: number[] }>): string {
  return guests.map(g => {
    const parts = [String(g.adults)];
    if (g.children?.length) parts.push(g.children.join('-'));
    return parts.join(',');
  }).join('|');
}
```

### transformers.ts for ETG

```typescript
// cms/src/integrations/etg/providers/hotel/transformers.ts

import type {
  EtgSerpResponse, EtgSerpHotel, EtgRate, EtgHotelPageResponse,
  NormalizedSerpResult, NormalizedHotelRate, NormalizedHotelPage,
} from './types';

/**
 * Transform ETG SERP response → normalized results
 * ETG returns hotels[] each with rates[]. We flatten to hotel+cheapestRate pairs
 * suitable for list display. Full rates array available for detail view.
 */
export function transformSerpResponse(raw: EtgSerpResponse, currency: string): NormalizedSerpResult[] {
  if (!raw.data?.hotels || !Array.isArray(raw.data.hotels)) {
    console.error('[EtgTransformer] Invalid SERP response: missing data.hotels');
    return [];
  }

  return raw.data.hotels.map(hotel => ({
    hotelId: String(hotel.id),         // ETG numeric hid → string
    regionId: hotel.region_id,
    rates: transformRates(hotel.rates, currency),
    cheapestRate: findCheapestRate(hotel.rates, currency),
    fetchedAt: new Date(),
  })).filter(h => h.cheapestRate !== null);
}

function transformRates(rates: EtgRate[], currency: string): NormalizedHotelRate[] {
  if (!Array.isArray(rates)) return [];
  return rates.map(rate => ({
    rateId: rate.book_hash ?? rate.match_hash,
    price: rate.daily_prices?.[0] ?? rate.payment_options?.payment_types?.[0]?.amount ?? 0,
    currency,
    boardType: rate.meal ?? 'room_only',
    cancellationPolicy: rate.payment_options?.payment_types?.[0]?.cancellation_penalty_rules ?? null,
    isRefundable: rate.payment_options?.payment_types?.[0]?.is_refundable ?? false,
    roomName: rate.room_name ?? null,
  }));
}

function findCheapestRate(rates: EtgRate[], currency: string): NormalizedHotelRate | null {
  const normalized = transformRates(rates, currency);
  if (!normalized.length) return null;
  return normalized.reduce((min, r) => r.price < min.price ? r : min);
}

/**
 * Transform ETG hotel/page response → normalized hotel detail
 */
export function transformHotelPage(raw: EtgHotelPageResponse, currency: string): NormalizedHotelPage | null {
  if (!raw.data) {
    console.error('[EtgTransformer] Invalid hotel page response: missing data');
    return null;
  }
  const h = raw.data;
  return {
    hotelId: String(h.id),
    name: h.name,
    starRating: h.star_rating ?? 0,
    address: h.address ?? null,
    coordinates: h.latitude && h.longitude
      ? { lat: h.latitude, lng: h.longitude }
      : null,
    description: h.description ?? null,
    photos: (h.images ?? []).map(img => ({ url: img.src, thumbnail: img.thumbnail ?? img.src })),
    amenities: h.amenity_groups?.flatMap(g => g.amenities ?? []) ?? [],
    rates: transformRates(h.rates ?? [], currency),
    fetchedAt: new Date(),
  };
}
```

---

## 5. HotelProvider (index.ts)

```typescript
// cms/src/integrations/etg/providers/hotel/index.ts

import { EtgBaseProvider } from '../base-provider';
import { etgConfig } from '../../core/config';
import {
  ETG_ENDPOINTS,
  buildSerpBody, buildSerpCacheKey, serializeGuests,
  buildHotelPageBody, buildHotelPageCacheKey,
  buildDumpBody,
} from './endpoints';
import { transformSerpResponse, transformHotelPage } from './transformers';
import type { ApiResponse } from '../../core/types';
import type {
  SerpSearchParams, NormalizedSerpResult,
  HotelPageParams, NormalizedHotelPage,
  DumpResponse,
} from './types';

export class HotelProvider extends EtgBaseProvider {
  constructor() {
    super(etgConfig);
  }

  protected getRateLimiterName(): string {
    return 'etg';
  }

  /**
   * SERP search by region
   * POST /api/b2b/v3/search/serp/region/
   * Synchronous, up to 100s timeout. Cache: Redis L1 only, TTL 15 min.
   */
  async searchSerp(params: SerpSearchParams): Promise<ApiResponse<NormalizedSerpResult[]>> {
    const body = buildSerpBody(params);
    const cacheKey = buildSerpCacheKey({
      regionId: params.regionId,
      checkin: params.checkin,
      checkout: params.checkout,
      guests: serializeGuests(body.guests),
      currency: body.currency,
      residency: body.residency,
    });

    const response = await this.cachedPost<{ data: { hotels: unknown[] } }>(
      ETG_ENDPOINTS.SERP_REGION,
      body,
      cacheKey,
      'hotels.serp',
      { requestTimeout: 120_000 },  // SERP needs full 100s+ budget
    );

    if (!response.success || !response.data) {
      return response as ApiResponse<NormalizedSerpResult[]>;
    }

    const transformed = transformSerpResponse(response.data as any, body.currency);
    return { ...response, data: transformed };
  }

  /**
   * Hotel page (availability + rates for specific hotel)
   * POST /api/b2b/v3/hotel/page/
   * Faster than SERP. Cache: Redis L1 only, TTL 10 min.
   */
  async getHotelPage(params: HotelPageParams): Promise<ApiResponse<NormalizedHotelPage | null>> {
    const body = buildHotelPageBody(params);
    const cacheKey = buildHotelPageCacheKey({
      hotelId: params.hotelId,
      checkin: params.checkin,
      checkout: params.checkout,
      guests: serializeGuests(body.guests),
      currency: body.currency,
    });

    const response = await this.cachedPost<{ data: unknown }>(
      ETG_ENDPOINTS.HOTEL_PAGE,
      body,
      cacheKey,
      'hotels.page',
      { requestTimeout: 30_000 },
    );

    if (!response.success || !response.data) {
      return response as ApiResponse<null>;
    }

    const transformed = transformHotelPage(response.data as any, body.currency);
    return { ...response, data: transformed };
  }

  /**
   * Get dump download URL — NOT cached (always fresh)
   * POST /api/b2b/v3/hotel/dump/
   * Returns: { data: { url: string } }
   */
  async getDumpUrl(language = 'ru'): Promise<string> {
    const body = buildDumpBody(language);
    const response = await this.http.postForUrl<{ data: { url: string } }>(
      ETG_ENDPOINTS.HOTEL_DUMP,
      body,
    );
    if (!response.data?.url) {
      throw new Error('[HotelProvider] Dump response missing download URL');
    }
    return response.data.url;
  }
}

// Singleton
export const hotelProvider = new HotelProvider();
export * from './types';
export * from './endpoints';
```

---

## 6. Dump Processing Architecture

ETG hotel dumps are gzipped NDJSON files, potentially hundreds of MB. Processing requires:
- Streaming decompression (not loading entire file into memory)
- Per-line parsing and upsert
- Progress tracking + partial failure recovery

### Pipeline Architecture

```
POST /api/b2b/v3/hotel/dump/
       │
       ▼
  { url: "https://cdn.etg.com/dump-abc123.ndjson.gz" }
       │
       ▼
  fetch(url) ─── Response.body (ReadableStream)
       │
       ▼
  DecompressionStream('gzip')
       │
       ▼
  TextDecoderStream (UTF-8)
       │
       ▼
  NDJSONLineStream (custom transform: splits on \n)
       │
       ▼
  Batch accumulator (N=500 lines per batch)
       │
       ▼
  payload.db.upsert (bulkWrite via Mongoose bypass, or loop payload.create/update)
       │
       ▼
  Progress log every 1000 hotels
```

### hotel-dump-processor.ts implementation sketch

```typescript
// cms/src/seed/etg/lib/hotel-dump-processor.ts

import { createGunzip } from 'zlib';
import { createInterface } from 'readline';
import { pipeline } from 'stream/promises';
import * as https from 'https';
import type { Payload } from 'payload';

interface EtgHotelDumpRecord {
  id: number;           // hid
  name: string;
  region_id: number;
  star_rating?: number;
  latitude?: number;
  longitude?: number;
  address?: string;
  images?: Array<{ src: string }>;
  amenity_groups?: Array<{ amenities: string[] }>;
  // ... more fields
}

interface ProcessStats {
  processed: number;
  created: number;
  updated: number;
  errors: number;
  startTime: number;
}

const BATCH_SIZE = 500;         // upsert in batches
const PROGRESS_INTERVAL = 1000; // log every N records

/**
 * Main dump processor — streams, parses, upserts
 */
export async function processHotelDump(
  payload: Payload,
  dumpUrl: string,
  options: { regionFilter?: number[]; dryRun?: boolean } = {},
): Promise<ProcessStats> {
  const stats: ProcessStats = { processed: 0, created: 0, updated: 0, errors: 0, startTime: Date.now() };
  const batch: EtgHotelDumpRecord[] = [];

  console.log(`[HotelDump] Starting download: ${dumpUrl}`);

  // Stream download + decompress + readline
  await new Promise<void>((resolve, reject) => {
    const req = https.get(dumpUrl, async (res) => {
      if (res.statusCode !== 200) {
        reject(new Error(`Download failed: HTTP ${res.statusCode}`));
        return;
      }

      const gunzip = createGunzip();
      const rl = createInterface({ input: res.pipe(gunzip), crlfDelay: Infinity });

      rl.on('line', async (line) => {
        if (!line.trim()) return;

        try {
          const record: EtgHotelDumpRecord = JSON.parse(line);

          // Region filter for incremental/partial runs
          if (options.regionFilter && !options.regionFilter.includes(record.region_id)) {
            return;
          }

          batch.push(record);
          stats.processed++;

          // Flush batch
          if (batch.length >= BATCH_SIZE) {
            rl.pause();  // Backpressure while writing
            const toFlush = batch.splice(0, BATCH_SIZE);
            await flushBatch(payload, toFlush, stats, options.dryRun);
            rl.resume();
          }

          if (stats.processed % PROGRESS_INTERVAL === 0) {
            const elapsed = ((Date.now() - stats.startTime) / 1000).toFixed(1);
            console.log(`[HotelDump] Progress: ${stats.processed} records in ${elapsed}s (created: ${stats.created}, updated: ${stats.updated}, errors: ${stats.errors})`);
          }
        } catch (err) {
          stats.errors++;
          console.error(`[HotelDump] Parse error on line: ${line.slice(0, 100)}`, err);
        }
      });

      rl.on('close', async () => {
        // Flush remaining
        if (batch.length > 0) {
          await flushBatch(payload, batch, stats, options.dryRun);
        }
        resolve();
      });

      rl.on('error', reject);
      res.on('error', reject);
    });

    req.on('error', reject);
  });

  const elapsed = ((Date.now() - stats.startTime) / 1000).toFixed(1);
  console.log(`[HotelDump] Complete in ${elapsed}s: processed=${stats.processed} created=${stats.created} updated=${stats.updated} errors=${stats.errors}`);
  return stats;
}

/**
 * Upsert a batch of hotel records into Hotels collection
 * Uses find-then-create/update pattern (safe, Payload-idiomatic)
 * For large dumps, consider Mongoose bulkWrite directly on payload.db
 */
async function flushBatch(
  payload: Payload,
  records: EtgHotelDumpRecord[],
  stats: ProcessStats,
  dryRun = false,
): Promise<void> {
  // Bulk-check which etgHotelIds already exist
  const ids = records.map(r => r.id);
  const existing = await payload.find({
    collection: 'hotels',
    where: { etgHotelId: { in: ids } },
    limit: ids.length,
    select: { id: true, etgHotelId: true },
  });

  const existingMap = new Map(existing.docs.map(d => [d.etgHotelId, d.id]));

  // Process each record
  await Promise.all(records.map(async (record) => {
    try {
      const hotelData = transformDumpRecord(record);

      if (dryRun) {
        stats.created++;
        return;
      }

      const existingId = existingMap.get(record.id);
      if (existingId) {
        await payload.update({ collection: 'hotels', id: existingId, data: hotelData });
        stats.updated++;
      } else {
        await payload.create({ collection: 'hotels', data: hotelData });
        stats.created++;
      }
    } catch (err) {
      stats.errors++;
      console.error(`[HotelDump] Upsert error for hotel ${record.id}:`, err);
    }
  }));
}

function transformDumpRecord(record: EtgHotelDumpRecord) {
  return {
    etgHotelId: record.id,
    name: record.name,
    regionId: record.region_id,
    starRating: record.star_rating ?? 0,
    coordinates: record.latitude && record.longitude
      ? { lat: record.latitude, lng: record.longitude }
      : undefined,
    address: record.address ?? null,
    photos: (record.images ?? []).slice(0, 20).map(img => ({ url: img.src })),
    amenities: record.amenity_groups?.flatMap(g => g.amenities ?? []) ?? [],
    updatedFromDump: new Date(),
  };
}
```

### run-hotel-dump.ts (entry script)

```typescript
// cms/src/seed/etg/run-hotel-dump.ts

import 'dotenv/config';
import { getPayload } from 'payload';
import config from '../../payload.config';
import { hotelProvider } from '../../integrations/etg/providers/hotel';
import { processHotelDump } from './lib/hotel-dump-processor';

// CLI args: pnpm etg:dump                      # full dump
//           pnpm etg:dump --region=1234,5678   # specific regions
//           pnpm etg:dump --dry-run            # parse only, no writes

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const regionArg = args.find(a => a.startsWith('--region='));
const regionFilter = regionArg
  ? regionArg.replace('--region=', '').split(',').map(Number)
  : undefined;

async function run() {
  console.log('🏨 ETG Hotel Dump — initializing Payload...');
  const payload = await getPayload({ config });

  try {
    console.log('📡 Fetching dump URL...');
    const dumpUrl = await hotelProvider.getDumpUrl('ru');
    console.log(`✅ Dump URL: ${dumpUrl}`);

    const stats = await processHotelDump(payload, dumpUrl, { regionFilter, dryRun });

    console.log('✅ Dump complete:', stats);
  } catch (error) {
    console.error('❌ Dump failed:', error);
    process.exit(1);
  }

  process.exit(0);
}

run();
```

**package.json script additions:**
```json
{
  "scripts": {
    "etg:dump": "tsx src/seed/etg/run-hotel-dump.ts",
    "etg:dump:dry": "tsx src/seed/etg/run-hotel-dump.ts --dry-run",
    "etg:regions": "tsx src/seed/etg/run-region-dump.ts",
    "etg:region-match": "tsx src/seed/etg/run-region-match.ts"
  }
}
```

---

## 7. Hotels Payload Collection

```typescript
// cms/src/collections/Hotels/config.ts

import type { CollectionConfig } from 'payload';

export const Hotels: CollectionConfig = {
  slug: 'hotels',
  admin: {
    description: 'Отели (данные из ETG dumps)',
    useAsTitle: 'name',
    group: 'Отели',
    defaultColumns: ['name', 'etgHotelId', 'starRating', 'regionId', 'updatedFromDump'],
  },
  access: { read: () => true },
  indexes: [
    { fields: { etgHotelId: 1 }, unique: true },
    { fields: { regionId: 1 } },
  ],
  fields: [
    {
      name: 'etgHotelId',
      type: 'number',    // ETG uses numeric hid
      required: true,
      unique: true,
      index: true,
      label: 'ETG Hotel ID (hid)',
    },
    { name: 'name', type: 'text', required: true, localized: true },
    { name: 'slug', type: 'text', unique: true, index: true },
    { name: 'regionId', type: 'number', index: true, label: 'ETG Region ID' },
    { name: 'starRating', type: 'number', min: 0, max: 5 },
    {
      name: 'coordinates',
      type: 'group',
      fields: [
        { name: 'lat', type: 'number' },
        { name: 'lng', type: 'number' },
      ],
    },
    { name: 'address', type: 'text', localized: true },
    {
      name: 'photos',
      type: 'array',
      maxRows: 20,
      fields: [{ name: 'url', type: 'text', required: true }],
    },
    {
      name: 'amenities',
      type: 'array',
      fields: [{ name: 'name', type: 'text' }],
    },
    { name: 'description', type: 'richText', localized: true },
    { name: 'updatedFromDump', type: 'date', label: 'Last dump sync' },
  ],
};
```

**Add to existing Cities collection** (`cms/src/collections/Cities/config.ts`):
```typescript
// Add inside fields array:
{
  name: 'etgRegionId',
  type: 'number',
  label: 'ETG Region ID',
  index: true,
  admin: {
    description: 'ETG region ID for hotel search. Set by region mapping script.',
  },
},
```

---

## 8. Region Mapping Strategy

ETG regions are their own hierarchy (continent → country → region → city). Our Cities collection uses IATA codes. We need to match ETG regions to our cities so SERP calls can use `region_id`.

### ETG Region Dump

ETG provides a separate regions dump. Each region record contains:
```json
{
  "id": 12345,
  "name": "Moscow",
  "country_code": "RU",
  "type": "City",
  "latitude": 55.751244,
  "longitude": 37.618423,
  "name_en": "Moscow"
}
```

### Matching Algorithm (multi-pass)

**Pass 1: Exact name match** (en name → city.name in 'en' locale)
- Normalized: lowercase, strip diacritics, trim
- HIGH confidence: name exact match + country code match

**Pass 2: Coordinate proximity** (for cities with coordinates in our DB)
- Cities with `coordinates.lat` and `coordinates.lon`
- Haversine distance < 15km threshold
- Requires Pass 1 as tiebreaker when multiple cities within radius

**Pass 3: Fuzzy name match** (Levenshtein distance ≤ 2)
- Only for cities not matched in Pass 1-2
- Flag for manual review if fuzzy score < 0.85

**Pass 4: Manual curation file**
- A JSON file `cms/src/seed/etg/manual-region-overrides.json`
- Structure: `{ "cityIataCode": etgRegionId }` — overrides all automatic matching
- Checked first in the script (before any automatic matching)

### region-matcher.ts sketch

```typescript
// cms/src/seed/etg/lib/region-matcher.ts

interface EtgRegion {
  id: number;
  name: string;
  name_en: string;
  country_code: string;  // ISO 2-letter
  type: 'City' | 'Region' | 'Country' | 'Airport' | 'Hotel';
  latitude?: number;
  longitude?: number;
}

interface MatchResult {
  etgRegionId: number;
  cityIataCode: string;
  confidence: 'exact' | 'coordinate' | 'fuzzy' | 'manual';
  distanceKm?: number;
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function normalizeName(name: string): string {
  return name.toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')  // strip diacritics
    .replace(/[^a-z0-9\s]/g, '')
    .trim();
}

export function matchRegions(
  etgRegions: EtgRegion[],
  cities: Array<{ iataCode: string; name: string; countryCode: string; coordinates?: { lat: number; lon: number } }>,
  manualOverrides: Record<string, number>,  // iataCode → etgRegionId
): MatchResult[] {
  const results: MatchResult[] = [];
  const cityRegions = etgRegions.filter(r => r.type === 'City');

  for (const city of cities) {
    // Manual override takes priority
    if (manualOverrides[city.iataCode]) {
      results.push({ etgRegionId: manualOverrides[city.iataCode], cityIataCode: city.iataCode, confidence: 'manual' });
      continue;
    }

    // Pass 1: Exact name + country code
    const cityNameNorm = normalizeName(city.name);
    const exactMatch = cityRegions.find(r =>
      normalizeName(r.name_en) === cityNameNorm &&
      r.country_code.toLowerCase() === city.countryCode?.toLowerCase()
    );
    if (exactMatch) {
      results.push({ etgRegionId: exactMatch.id, cityIataCode: city.iataCode, confidence: 'exact' });
      continue;
    }

    // Pass 2: Coordinate proximity
    if (city.coordinates?.lat && city.coordinates?.lon) {
      let bestDist = Infinity;
      let bestRegion: EtgRegion | null = null;

      for (const region of cityRegions) {
        if (!region.latitude || !region.longitude) continue;
        if (region.country_code.toLowerCase() !== city.countryCode?.toLowerCase()) continue;

        const dist = haversineKm(city.coordinates.lat, city.coordinates.lon, region.latitude, region.longitude);
        if (dist < 15 && dist < bestDist) {
          bestDist = dist;
          bestRegion = region;
        }
      }

      if (bestRegion) {
        results.push({ etgRegionId: bestRegion.id, cityIataCode: city.iataCode, confidence: 'coordinate', distanceKm: bestDist });
        continue;
      }
    }

    // Pass 3: Fuzzy name (skip — flag for manual review)
    // Could add Levenshtein here if many misses. Start with passes 1-2 first.
  }

  return results;
}
```

### run-region-dump.ts sketch

```typescript
// cms/src/seed/etg/run-region-dump.ts

import 'dotenv/config';
import { getPayload } from 'payload';
import config from '../../payload.config';
import { matchRegions } from './lib/region-matcher';
import manualOverrides from './manual-region-overrides.json';

async function run() {
  const payload = await getPayload({ config });

  // 1. Fetch ETG region list (they provide a static JSON, not a dump)
  // URL: https://api.worldota.net/api/b2b/v3/hotel/region/list/ (POST, same auth)
  // Or use their regions dump endpoint
  const regionsResponse = await fetch('...ETG_REGIONS_URL...', { /* Basic Auth */ });
  const etgRegions = await regionsResponse.json();

  // 2. Load our cities from Payload
  const { docs: cities } = await payload.find({
    collection: 'cities',
    limit: 10000,
    locale: 'en',   // match on English names
  });

  // 3. Match
  const matches = matchRegions(etgRegions.data, cities, manualOverrides);

  console.log(`Matched: ${matches.length}/${cities.length} cities`);

  // 4. Save etgRegionId to City records
  let updated = 0;
  for (const match of matches) {
    const city = cities.find(c => c.iataCode === match.cityIataCode);
    if (!city) continue;

    await payload.update({
      collection: 'cities',
      id: city.id,
      data: { etgRegionId: match.etgRegionId },
    });
    updated++;
  }

  console.log(`Updated ${updated} cities with ETG region IDs`);

  // 5. Output unmatched cities for manual review
  const matched = new Set(matches.map(m => m.cityIataCode));
  const unmatched = cities.filter(c => !matched.has(c.iataCode));
  if (unmatched.length > 0) {
    console.warn(`\n⚠️  Unmatched cities (${unmatched.length}) — add to manual-region-overrides.json:`);
    unmatched.forEach(c => console.warn(`  ${c.iataCode}: ${c.name}`));
  }

  process.exit(0);
}

run();
```

---

## 9. SERP Response Enrichment

ETG SERP returns `hotel_id` + rates. We need to join with our Hotels collection (name, stars, photos). This is analogous to `enrichFlights()` in `enrichment.ts`.

### Pattern: Bulk lookup by hid array

Same pattern as `enrichFlights()`:
1. Collect all hotel IDs from SERP results
2. Single `payload.find()` with `{ etgHotelId: { in: [...ids] } }`
3. Build Map<etgHotelId, HotelDoc>
4. Merge enrichment fields onto SERP rates

```typescript
// cms/src/integrations/etg/enrichment.ts

import type { Payload } from 'payload';
import type { NormalizedSerpResult } from './providers/hotel/types';

export interface EnrichedSerpResult extends NormalizedSerpResult {
  hotel?: {
    name: string | null;
    slug: string | null;
    starRating: number;
    photos: Array<{ url: string }>;
    address: string | null;
    coordinates: { lat: number; lng: number } | null;
  };
}

export async function enrichSerpResults(
  payload: Payload,
  serpResults: NormalizedSerpResult[],
): Promise<EnrichedSerpResult[]> {
  if (!serpResults.length) return [];

  const hotelIds = serpResults.map(r => Number(r.hotelId));

  // Single bulk query — same pattern as enrichFlights()
  const { docs: hotels } = await payload.find({
    collection: 'hotels',
    where: { etgHotelId: { in: hotelIds } },
    limit: hotelIds.length,
    select: {
      etgHotelId: true,
      name: true,
      slug: true,
      starRating: true,
      photos: true,
      address: true,
      coordinates: true,
    },
  });

  const hotelMap = new Map(hotels.map(h => [h.etgHotelId, h]));

  return serpResults.map(result => {
    const hotel = hotelMap.get(Number(result.hotelId));
    return {
      ...result,
      hotel: hotel
        ? {
            name: hotel.name,
            slug: hotel.slug ?? null,
            starRating: hotel.starRating ?? 0,
            photos: hotel.photos ?? [],
            address: hotel.address ?? null,
            coordinates: hotel.coordinates?.lat
              ? { lat: hotel.coordinates.lat, lng: hotel.coordinates.lng }
              : null,
          }
        : undefined,  // hotel not in our DB yet — show rate data only
    };
  });
}
```

**Key difference from `enrichFlights()`:** SERP results without hotel records in our DB are included (with `hotel: undefined`) rather than dropped — rate data is still valuable. The frontend handles the undefined case gracefully.

---

## 10. API Route Structure

```
POST  /api/v1/hotels/serp         — SERP search by region (proxy to ETG + enrich)
POST  /api/v1/hotels/page         — Hotel page (rates for specific hotel)
GET   /api/v1/hotels/:hotelId     — Static hotel data from DB (no ETG call)
```

### POST /api/v1/hotels/serp

```typescript
// cms/src/app/api/v1/hotels/serp/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { getPayload } from 'payload';
import config from '@payload-config';
import { hotelProvider } from '@/integrations/etg/providers/hotel';
import { enrichSerpResults } from '@/integrations/etg/enrichment';

export const dynamic = 'force-dynamic';

/**
 * POST /api/v1/hotels/serp
 *
 * Body:
 * {
 *   "cityCode": "MOW",           // IATA — looked up to etgRegionId
 *   "checkin": "2026-04-01",
 *   "checkout": "2026-04-05",
 *   "adults": 2,
 *   "children": [],
 *   "currency": "USD",
 *   "residency": "ru"
 * }
 */
export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { cityCode, checkin, checkout, adults, children, currency, residency } = body as {
    cityCode: string; checkin: string; checkout: string;
    adults: number; children?: number[]; currency?: string; residency?: string;
  };

  if (!cityCode || !checkin || !checkout || !adults) {
    return NextResponse.json({ error: 'Missing required params: cityCode, checkin, checkout, adults' }, { status: 400 });
  }

  const payload = await getPayload({ config });

  // Look up etgRegionId from City
  const cityResult = await payload.find({
    collection: 'cities',
    where: { iataCode: { equals: cityCode.toUpperCase() } },
    limit: 1,
  });

  const city = cityResult.docs[0];
  if (!city?.etgRegionId) {
    return NextResponse.json({ error: `No ETG region mapped for city: ${cityCode}` }, { status: 404 });
  }

  // SERP search
  const serpResult = await hotelProvider.searchSerp({
    regionId: city.etgRegionId,
    checkin, checkout,
    adults: Number(adults),
    children: children ?? [],
    currency: (currency as string) ?? 'USD',
    residency: (residency as string) ?? 'ru',
  });

  if (!serpResult.success || !serpResult.data) {
    return NextResponse.json({ error: serpResult.error?.message }, { status: 502 });
  }

  // Enrich with static hotel data
  const enriched = await enrichSerpResults(payload, serpResult.data);

  return NextResponse.json({
    hotels: enriched,
    meta: { ...serpResult.meta, cityCode, regionId: city.etgRegionId },
  }, {
    headers: { 'Cache-Control': 'no-store' },  // Caching done at provider level
  });
}
```

### POST /api/v1/hotels/page

```typescript
// cms/src/app/api/v1/hotels/page/route.ts

export async function POST(request: NextRequest) {
  const { hotelId, checkin, checkout, adults, children, currency } = await request.json();

  if (!hotelId || !checkin || !checkout || !adults) {
    return NextResponse.json({ error: 'Missing required params' }, { status: 400 });
  }

  const result = await hotelProvider.getHotelPage({ hotelId, checkin, checkout, adults, children, currency });

  if (!result.success || !result.data) {
    return NextResponse.json({ error: result.error?.message }, { status: 502 });
  }

  return NextResponse.json({ hotel: result.data, meta: result.meta });
}
```

### GET /api/v1/hotels/:hotelId

```typescript
// cms/src/app/api/v1/hotels/[hotelId]/route.ts
// Returns static hotel data from Hotels collection (no ETG API call)
// Used by frontend hotel detail pages for SEO-indexable static content

export async function GET(request: NextRequest, { params }: { params: { hotelId: string } }) {
  const payload = await getPayload({ config });
  const result = await payload.find({
    collection: 'hotels',
    where: { etgHotelId: { equals: Number(params.hotelId) } },
    limit: 1,
  });

  if (!result.docs.length) {
    return NextResponse.json({ error: 'Hotel not found' }, { status: 404 });
  }

  return NextResponse.json({ hotel: result.docs[0] });
}
```

---

## 11. Component Boundaries

```
┌─────────────────────────────────────────────────────────────┐
│  API Routes (/api/v1/hotels/)                                │
│  ┌─────────────┐  ┌──────────────┐  ┌─────────────────────┐ │
│  │  serp/route  │  │  page/route  │  │  [hotelId]/route    │ │
│  └──────┬──────┘  └──────┬───────┘  └──────────┬──────────┘ │
│         │                │                      │             │
│         ▼                ▼                      ▼             │
│  ┌─────────────────────────────┐    ┌──────────────────────┐ │
│  │  ETG Integration            │    │  Payload Hotels DB   │ │
│  │  etg/providers/hotel/       │    │  (static data)       │ │
│  │  ├── HotelProvider          │    └──────────────────────┘ │
│  │  │   ├── searchSerp()       │                             │
│  │  │   └── getHotelPage()     │    ┌──────────────────────┐ │
│  │  ├── EtgBaseProvider        │    │  enrichSerpResults()  │ │
│  │  │   └── cachedPost()       │◄───┤  (bulk join)         │ │
│  │  └── EtgHttpClient          │    └──────────────────────┘ │
│  │      (Basic Auth + POST)    │                             │
│  └─────────────────────────────┘                             │
│         │                                                     │
│         ▼                                                     │
│  ┌──────────────────────┐                                     │
│  │  Shared Core         │                                     │
│  │  (from travelpayouts)│                                     │
│  │  ├── cacheManager    │  Redis L1 + in-memory fallback      │
│  │  └── rateLimiter     │  60 req/min for 'etg'               │
│  └──────────────────────┘                                     │
└─────────────────────────────────────────────────────────────┘

Background Scripts (tsx, separate process)
┌─────────────────────────────────────────────────────────────┐
│  seed/etg/run-hotel-dump.ts                                  │
│    → hotelProvider.getDumpUrl()                              │
│    → processHotelDump() (streaming NDJSON)                   │
│    → payload.find/create/update (Hotels collection)          │
│                                                              │
│  seed/etg/run-region-dump.ts                                 │
│    → fetch ETG region list                                   │
│    → matchRegions() (coord + name matching)                  │
│    → payload.update (Cities.etgRegionId)                     │
└─────────────────────────────────────────────────────────────┘
```

---

## 12. Scalability Considerations

| Concern | Now (MVP) | Future |
|---------|-----------|--------|
| Dump size | Streaming readline (constant memory) | Already scalable |
| Batch upsert | `payload.find` + loop create/update | Replace with `payload.db.collections.hotels.bulkWrite()` for 10x speed |
| SERP cache | Redis L1, TTL 15min | Add regional warming (pre-fetch popular regions nightly) |
| Region mapping | Script + manual overrides JSON | Admin UI for reviewing unmatched |
| Hotel photos | URLs from ETG dump | CDN proxy + lazy upload to Payload Media |
| Full dump frequency | Manual / cron | Weekly cron + incremental diff by `updated_at` if ETG supports |

---

## Sources

- Direct codebase analysis: `cms/src/integrations/travelpayouts/` (HIGH confidence)
- Pattern inference from: `HttpClient`, `BaseProvider`, `enrichFlights()`, `seed/run.ts` (HIGH confidence)
- ETG API specifics: as provided in research scope (MEDIUM confidence — verify against ETG B2B docs)
- Dump streaming: Node.js `readline` + `zlib.createGunzip()` — standard Node pattern (HIGH confidence)
- Region matching: custom multi-pass algorithm, no external library needed for MVP (HIGH confidence)
