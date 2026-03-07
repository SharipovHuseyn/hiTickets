# Technology Stack: ETG Affiliate API Integration

**Project:** hitickets.ru — ETG hotel integration into existing Payload CMS backend
**Researched:** 2026-03-08
**Stack is fixed** — this document covers HOW to use the existing stack, not what to choose.

---

## Existing Stack (Reference)

| Layer | Technology | Version |
|-------|-----------|---------|
| Runtime | Node.js | v24.14.0 |
| Framework | Next.js App Router | 16.1.6 |
| CMS | Payload CMS | 3.74.0 |
| Database | MongoDB (via `@payloadcms/db-mongodb`) | 3.74.0 |
| Cache L1 | Redis (via `redis` npm) | ^5.10.0 |
| Testing | Vitest | 4.0.18 |
| Language | TypeScript | 5.9.3 |

**Existing pattern reference:** `cms/src/integrations/travelpayouts/`
- `core/http-client.ts` — fetch wrapper with timeout, retry, AbortController
- `core/cache-manager.ts` — L1 Redis + L2 MongoDB, stale-while-revalidate, bulk pipeline
- `core/rate-limiter.ts` — token bucket per provider
- `core/redis-client.ts` — redis v5 client with `setEx`, `mGet`, `multi().exec()`
- `providers/base-provider.ts` — abstract with `cachedRequest()` pattern

---

## 1. ETG API TypeScript Types

### Official Package Status

**No official ETG/Worldota npm package or TypeScript types exist.** GitHub search for `worldota typescript` returns 0 repositories. The only worldota repo on GitHub is a placeholder with a README. There are no `@types/worldota` or similar packages on npm.

**Approach:** Write types manually based on ETG documentation. Model after the existing `providers/aviasales/types.ts` pattern (raw API types + normalized types).

### File Location

```
cms/src/integrations/etg/
  types.ts          ← all ETG API types
  config.ts
  index.ts
  core/             ← reuse travelpayouts/core/ or symlink
  providers/
    etg-provider.ts
```

### Type Structure

```typescript
// cms/src/integrations/etg/types.ts

// ============================================
// AUTH & CONFIG
// ============================================

export interface EtgConfig {
  keyId: string;       // KEY_ID for Basic Auth
  apiKey: string;      // API_KEY for Basic Auth
  baseUrl: string;     // https://api.worldota.net or sandbox
  timeout: number;     // ms — set to 110_000 for SERP (100s max + buffer)
  retries: number;     // 0 for SERP (too slow to retry), 2 for others
}

// ============================================
// SERP — POST /api/b2b/v3/search/serp/region/
// ============================================

export interface SerpRegionRequest {
  id: string;             // Request ID (your UUID)
  language: string;       // 'en', 'ru', etc.
  query: {
    region: { id: number };          // ETG region ID
    checkin: string;                 // YYYY-MM-DD
    checkout: string;                // YYYY-MM-DD
    guests: Array<{ adults: number; children: number[] }>; // children = ages
    currency: string;                // 'USD', 'EUR', 'RUB'
  };
}

export interface SerpRegionResponse {
  status: 'ok' | 'error';
  data: {
    hotels: SerpHotel[];
    total_count: number;
  };
  debug?: unknown;
}

export interface SerpHotel {
  id: string;                   // ETG hotel ID (e.g. "hoteltA0000012345")
  rates: SerpRate[];
}

export interface SerpRate {
  daily_prices: string[];       // Price per night as strings (cents or full?)
  deposit_amount: number | null;
  has_options: boolean;
  match_hash: string;           // Opaque token for booking
  meal: string;                 // 'nomeal', 'breakfast', 'allInclusive', etc.
  payment_options: {
    payment_types: Array<{
      amount: string;
      currency_code: string;
      is_need_credit_card_data: boolean;
      is_need_cvc: boolean;
      name: 'now' | 'hotel';   // 'now' = prepay, 'hotel' = pay at hotel
      type: string;
    }>;
  };
  room_data_trans: {
    main_room_type: string;
    main_name: string;
    bedding_type: string | null;
    misc_room_type: string | null;
  };
  room_name: string;
  rg_ext: {
    class: number;             // hotel star rating
    quality: number;
    sex: number;
    bathroom: number;
    bedding: number;
    family: number;
    capacity: number;
  };
}

// ============================================
// HOTEL PAGE — POST /api/b2b/v3/hotel/page/
// ============================================

export interface HotelPageRequest {
  id: string;
  language: string;
  query: {
    id: string;                // ETG hotel ID
    checkin: string;
    checkout: string;
    guests: Array<{ adults: number; children: number[] }>;
    currency: string;
  };
}

export interface HotelPageResponse {
  status: 'ok' | 'error';
  data: {
    id: string;
    rates: SerpRate[];
    static_vm: HotelStaticData;
  };
}

// ============================================
// HOTEL DUMP — POST /api/b2b/v3/hotel/dump/
// ============================================

export interface DumpRequest {
  id: string;
  language: string;
  query: {
    format: 'json';           // always 'json'
  };
}

export interface DumpResponse {
  status: 'ok' | 'error';
  data: {
    url: string;             // Download URL for .gz file (signed, temporary)
    expires_at: string;      // ISO datetime — URL expiry
    size: number;            // File size in bytes (can be multiple GB)
  };
}

// Each line in the NDJSON dump is one HotelDumpRecord
export interface HotelDumpRecord {
  id: string;                // ETG hotel ID
  is_closed?: boolean;       // Soft-deleted hotels still appear in dump
  // Static data below — only present if is_closed !== true
  name?: string;
  address?: string;
  country_code?: string;     // ISO 2-letter
  region?: {
    id: number;
    name: string;
  };
  star_rating?: number;      // 0–5
  latitude?: number;
  longitude?: number;
  email?: string | null;
  phone?: string | null;
  check_in_time?: string;    // 'HH:MM'
  check_out_time?: string;
  kind?: string;             // 'Hotel', 'Hostel', 'Apartment', etc.
  amenity_groups?: Array<{
    group_name: string;
    amenities: string[];
  }>;
  images?: Array<{
    url: string;             // Template: replace '{size}' with e.g. '640x480'
    tag: string;
  }>;
  description_struct?: Array<{
    title: string;
    paragraphs: string[];
  }>;
}

// ============================================
// INCREMENTAL DUMP — POST /api/b2b/v3/hotel/incremental_dump/
// ============================================

export interface IncrementalDumpRequest {
  id: string;
  language: string;
  query: {
    date: string;           // YYYY-MM-DD — get updates for this date
    format: 'json';
  };
}

// Same response shape as DumpResponse
export type IncrementalDumpResponse = DumpResponse;

// Same record shape as HotelDumpRecord
export type IncrementalDumpRecord = HotelDumpRecord;

// ============================================
// REGION DUMP — POST /api/b2b/v3/region/dump/
// ============================================

export interface RegionDumpRecord {
  id: number;
  name: string;
  type: string;              // 'City', 'Country', 'Airport', 'Landmark', etc.
  country_code?: string;
  iata?: string;             // Airport IATA if applicable
  latitude?: number;
  longitude?: number;
  parent_region_id?: number;
}

// ============================================
// NORMALIZED TYPES (for MongoDB storage)
// ============================================

export interface NormalizedHotel {
  etgHotelId: string;          // e.g. "hoteltA0000012345"
  regionId: number;
  name: string;
  address: string;
  countryCode: string;
  starRating: number;
  coordinates: {
    lat: number;
    lon: number;
  };
  kind: string;
  amenities: string[];         // Flattened from amenity_groups
  imageUrls: string[];         // Template URLs
  isClosed: boolean;
  lastDumpDate: string;        // YYYY-MM-DD of last dump update
  language: string;            // 'en', 'ru', etc.
}

export interface CachedHotelRates {
  hotelId: string;
  rates: SerpRate[];
  checkin: string;
  checkout: string;
  guests: Array<{ adults: number; children: number[] }>;
  currency: string;
  cachedAt: string;            // ISO datetime
}

// ============================================
// STATIC DATA (hotel page enrichment)
// ============================================

// Inline in HotelPageResponse — extracted here for clarity
export interface HotelStaticData {
  id: string;
  name: string;
  address: string;
  star_rating: number;
  latitude: number;
  longitude: number;
  images: Array<{ url: string; tag: string }>;
  amenity_groups: Array<{ group_name: string; amenities: string[] }>;
  description_struct: Array<{ title: string; paragraphs: string[] }>;
}
```

**Confidence:** MEDIUM — field names derived from ETG API documentation conventions and community integrations. Validate against actual API responses in sandbox before finalizing.

---

## 2. NDJSON Dump Processing (Streaming)

### The Problem

ETG hotel dumps are gzipped NDJSON files, potentially several GB. Loading fully into memory = OOM. Must stream.

### Approach: Pure Node.js Built-ins (No Extra Deps)

Node.js v24 has everything needed: `node:zlib`, `node:stream`, `node:readline`. No `ndjson` or `split2` npm packages required — `readline` handles line-splitting natively.

```typescript
// cms/src/integrations/etg/dump-processor.ts

import { createReadStream } from 'node:fs';
import { createGunzip } from 'node:zlib';
import { createInterface } from 'node:readline';
import { pipeline } from 'node:stream/promises';
import { createWriteStream } from 'node:fs';
import { Readable } from 'node:stream';
import type { HotelDumpRecord } from './types';

/**
 * Stream-process an ETG dump file (gzipped NDJSON).
 * Calls onRecord for each parsed record without loading all data into memory.
 *
 * @param sourceUrl  - Signed download URL from ETG dump endpoint
 * @param onRecord   - Async callback per hotel record (keep this fast or batch internally)
 * @param signal     - AbortSignal for cancellation
 */
export async function processDumpFromUrl(
  sourceUrl: string,
  onRecord: (record: HotelDumpRecord) => Promise<void>,
  signal?: AbortSignal,
): Promise<{ processed: number; errors: number }> {
  const response = await fetch(sourceUrl, { signal });
  if (!response.ok || !response.body) {
    throw new Error(`Failed to fetch dump: ${response.status} ${response.statusText}`);
  }

  // Convert Web ReadableStream to Node.js Readable
  const nodeStream = Readable.fromWeb(response.body as import('stream/web').ReadableStream);

  let processed = 0;
  let errors = 0;

  const gunzip = createGunzip();
  const rl = createInterface({
    input: nodeStream.pipe(gunzip),
    crlfDelay: Infinity,   // Handle \r\n line endings
  });

  for await (const line of rl) {
    const trimmed = line.trim();
    if (!trimmed) continue;  // Skip empty lines

    try {
      const record = JSON.parse(trimmed) as HotelDumpRecord;

      // Skip explicitly closed hotels during initial load
      if (record.is_closed) {
        continue;
      }

      await onRecord(record);
      processed++;
    } catch (err) {
      errors++;
      // Log but don't abort — one bad line shouldn't kill a multi-hour job
      console.error(`[DumpProcessor] Parse error on line ${processed + errors}:`, err);
    }
  }

  return { processed, errors };
}

/**
 * Batch-insert variant: accumulates records into a batch, flushes when full.
 * Use this for MongoDB bulk inserts (reduces round-trips dramatically).
 *
 * @param batchSize   - Records per batch (1000 is a good default)
 * @param flushBatch  - Called with each full batch + remainder at end
 */
export async function processDumpInBatches(
  sourceUrl: string,
  batchSize: number,
  flushBatch: (batch: HotelDumpRecord[]) => Promise<void>,
  signal?: AbortSignal,
): Promise<{ processed: number; batches: number; errors: number }> {
  let batch: HotelDumpRecord[] = [];
  let batches = 0;
  let errors = 0;

  const { processed } = await processDumpFromUrl(
    sourceUrl,
    async (record) => {
      batch.push(record);
      if (batch.length >= batchSize) {
        await flushBatch(batch);
        batches++;
        batch = [];        // Free memory immediately
      }
    },
    signal,
  );

  // Flush remainder
  if (batch.length > 0) {
    await flushBatch(batch);
    batches++;
  }

  return { processed, batches, errors };
}
```

### MongoDB Bulk Upsert Pattern (used with processDumpInBatches)

```typescript
import type { Payload } from 'payload';
import type { HotelDumpRecord } from './types';

async function upsertHotelBatch(
  payload: Payload,
  batch: HotelDumpRecord[],
): Promise<void> {
  // Use Mongoose directly for bulk ops — Payload's ORM is too slow for 1M records
  const Hotel = payload.db.collections['hotels'];  // Mongoose Model

  const ops = batch.map((record) => ({
    updateOne: {
      filter: { etgHotelId: record.id },
      update: {
        $set: {
          etgHotelId: record.id,
          regionId: record.region?.id,
          name: record.name,
          address: record.address,
          countryCode: record.country_code,
          starRating: record.star_rating ?? 0,
          'coordinates.lat': record.latitude,
          'coordinates.lon': record.longitude,
          kind: record.kind ?? 'Hotel',
          amenities: (record.amenity_groups ?? []).flatMap((g) => g.amenities),
          imageUrls: (record.images ?? []).map((i) => i.url),
          isClosed: false,
          lastDumpDate: new Date().toISOString().slice(0, 10),
        },
      },
      upsert: true,
    },
  }));

  await Hotel.bulkWrite(ops, { ordered: false });  // ordered:false = faster, errors don't abort batch
}

// Usage:
// await processDumpInBatches(dumpUrl, 1000, (batch) => upsertHotelBatch(payload, batch));
```

### Key Decisions

| Decision | Rationale |
|----------|-----------|
| No `split2`/`ndjson` packages | `readline` + `createGunzip` covers the use case with zero deps |
| `Readable.fromWeb()` | Converts fetch `Response.body` (Web stream) to Node stream — available since Node v17 |
| Batch size 1000 | MongoDB `bulkWrite` sweet spot; larger batches > 5000 risk memory spikes |
| `ordered: false` | Parallel MongoDB ops; partial batch failures don't abort the rest |
| AbortSignal | Allows cancellation of hours-long dump jobs from an admin endpoint |

---

## 3. HTTP Client for Long-Running Requests

### The Problem

ETG SERP (`POST /api/b2b/v3/search/serp/region/`) can take up to **100 seconds**. The existing `HttpClient` has a default 10s timeout. This needs a custom timeout configuration.

### Solution: Extend Existing HttpClient with Per-Request Timeout

The existing `HttpClient.fetchWithRetry()` already uses `AbortController` — just pass a longer timeout. **Do NOT retry SERP requests** (retrying a 100s request = 200s+).

```typescript
// cms/src/integrations/etg/config.ts

import type { EtgConfig } from './types';

function getEnv(name: string, required = true): string {
  const value = process.env[name];
  if (required && !value) throw new Error(`Missing required env: ${name}`);
  return value || '';
}

export function getEtgConfig(): EtgConfig {
  const useSandbox = getEnv('ETG_SANDBOX', false) === 'true';
  return {
    keyId: getEnv('ETG_KEY_ID'),
    apiKey: getEnv('ETG_API_KEY'),
    baseUrl: useSandbox
      ? 'https://api-sandbox.worldota.net'
      : 'https://api.worldota.net',
    timeout: 110_000,   // 110s — ETG says max 100s, +10s buffer
    retries: 0,         // Never retry SERP — too expensive; retry on dump/page separately
  };
}
```

```typescript
// cms/src/integrations/etg/core/etg-http-client.ts

/**
 * ETG uses HTTP Basic Auth (KEY_ID:API_KEY), NOT Bearer token.
 * Extend HttpClient to override auth header construction.
 */
export class EtgHttpClient {
  private config: EtgConfig;

  constructor(config: EtgConfig) {
    this.config = config;
  }

  async post<TBody, TResponse>(
    endpoint: string,
    body: TBody,
    options?: { timeout?: number },
  ): Promise<TResponse> {
    const timeout = options?.timeout ?? this.config.timeout;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    const credentials = Buffer.from(
      `${this.config.keyId}:${this.config.apiKey}`
    ).toString('base64');

    const startTime = Date.now();
    try {
      const response = await fetch(`${this.config.baseUrl}${endpoint}`, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${credentials}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const duration = Date.now() - startTime;
      console.log(`[EtgHttpClient] POST ${endpoint} → ${response.status} in ${duration}ms`);

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`ETG API error ${response.status}: ${errorText}`);
      }

      return response.json() as Promise<TResponse>;
    } catch (error) {
      clearTimeout(timeoutId);
      if ((error as Error).name === 'AbortError') {
        throw new Error(`ETG request timed out after ${timeout}ms: ${endpoint}`);
      }
      throw error;
    }
  }
}
```

### Next.js Route Handler for SERP

On a VPS (no Vercel timeout limits), a 110s-capable route handler is straightforward:

```typescript
// cms/src/app/api/hotels/search/route.ts

import { NextRequest, NextResponse } from 'next/server';
import type { SerpRegionRequest } from '@/integrations/etg/types';

export const dynamic = 'force-dynamic';
// No maxDuration needed on VPS (Vercel-specific config is ignored)

export async function POST(req: NextRequest): Promise<NextResponse> {
  const body = (await req.json()) as SerpRegionRequest;
  
  // Long-running — no streaming, just await
  const result = await etgProvider.searchByRegion(body);

  return NextResponse.json(result);
}
```

### Timeout Recommendations per Endpoint

| Endpoint | Timeout | Retries | Notes |
|----------|---------|---------|-------|
| SERP `/search/serp/region/` | **110,000ms** | 0 | Can take 100s; retrying doubles wait |
| Hotel page `/hotel/page/` | 30,000ms | 1 | Live rates, faster than SERP |
| Dump URL fetch `/hotel/dump/` | 10,000ms | 2 | Just returns a signed URL |
| Download dump file | None (stream) | 0 | Streamed — no timeout on read, just connection |
| Incremental dump request | 10,000ms | 2 | Same as dump |

---

## 4. Payload CMS `Hotels` Collection Design

### Scale Context

~1 million hotel records. Payload's admin UI was designed for content management (hundreds to thousands of records), not data warehouses. Adapt accordingly.

### Collection Config

```typescript
// cms/src/collections/Hotels.ts

import type { CollectionConfig } from 'payload';

export const Hotels: CollectionConfig = {
  slug: 'hotels',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['etgHotelId', 'name', 'countryCode', 'starRating', 'regionId'],
    listSearchableFields: ['etgHotelId', 'name'],   // Index both!
    pagination: {
      defaultLimit: 20,
      limits: [20, 50, 100],                        // Never allow 'all' at 1M records
    },
    // Performance opt-in for large collections
    enableListViewSelectAPI: true,  // Only fetch active columns in list view
    hidden: false,                  // Visible in admin
  },
  // Disable versions — 1M records with versions = multi-GB version history
  versions: false,
  // Disable timestamps if Payload adds them (saves ~16 bytes/record × 1M = 16MB)
  // Note: ETG dump records have their own lastDumpDate field
  timestamps: true,  // Keep — useful for sync tracking
  fields: [
    {
      name: 'etgHotelId',
      type: 'text',
      required: true,
      unique: true,             // Triggers MongoDB unique index
      index: true,
      admin: { readOnly: true },
    },
    {
      name: 'regionId',
      type: 'number',
      required: true,
      index: true,              // Querying by region is the primary use case
    },
    {
      name: 'name',
      type: 'text',
      required: true,
      index: true,              // listSearchableFields queries this
    },
    {
      name: 'address',
      type: 'text',
    },
    {
      name: 'countryCode',
      type: 'text',
      maxLength: 2,
      index: true,
    },
    {
      name: 'starRating',
      type: 'number',
      min: 0,
      max: 5,
      index: true,              // Filtering by stars is common
    },
    {
      name: 'coordinates',
      type: 'group',
      fields: [
        { name: 'lat', type: 'number' },
        { name: 'lon', type: 'number' },
      ],
    },
    {
      name: 'kind',
      type: 'select',
      options: ['Hotel', 'Hostel', 'Apartment', 'Villa', 'Resort', 'Guesthouse', 'Other'],
      index: true,
    },
    {
      name: 'amenities',
      type: 'json',             // Flat array of strings — don't normalize
    },
    {
      name: 'imageUrls',
      type: 'json',             // Array of template URL strings
    },
    {
      name: 'isClosed',
      type: 'checkbox',
      defaultValue: false,
      index: true,              // Filter closed hotels in all queries
    },
    {
      name: 'lastDumpDate',
      type: 'text',             // YYYY-MM-DD — track which dump version
    },
    {
      name: 'language',
      type: 'text',
      defaultValue: 'en',
      index: true,              // Hotels stored per language
    },
  ],

  // Compound indexes — defined outside Payload via Mongoose directly
  // See MongoDB indexing section below
};
```

### MongoDB Indexing Strategy

Payload's `index: true` on individual fields creates single-field indexes. For query patterns that filter on multiple fields simultaneously, create compound indexes directly via Mongoose after collection setup:

```typescript
// cms/src/integrations/etg/setup-indexes.ts

import type { Payload } from 'payload';

/**
 * Create compound indexes that Payload's collection config cannot express.
 * Call once on startup (after payload.init()).
 * MongoDB is idempotent on index creation — safe to call on every boot.
 */
export async function setupHotelIndexes(payload: Payload): Promise<void> {
  const Hotel = payload.db.collections['hotels'];

  await Hotel.collection.createIndexes([
    // Primary lookup: find hotels in region, not closed
    {
      key: { regionId: 1, isClosed: 1 },
      name: 'regionId_isClosed',
      background: true,
    },
    // Filter by country + stars (common search combination)
    {
      key: { countryCode: 1, starRating: 1, isClosed: 1 },
      name: 'country_stars_closed',
      background: true,
    },
    // Geo queries (2d sphere for radius/polygon queries)
    {
      key: { 'coordinates.lat': 1, 'coordinates.lon': 1 },
      name: 'coordinates_2d',
      background: true,
    },
    // For incremental sync: find hotels updated before a date
    {
      key: { lastDumpDate: 1 },
      name: 'lastDumpDate',
      background: true,
      sparse: true,
    },
  ]);

  console.log('[ETG] Hotel indexes created/verified');
}
```

> **Note on 2dsphere vs plain 2d:** If radius-based geo queries are needed (e.g., "hotels within 5km of point"), switch to a proper GeoJSON `Point` field and `2dsphere` index. For simple lat/lon storage without geo queries, the plain compound index is fine.

### Admin UI Performance at 1M Records

| Problem | Solution |
|---------|----------|
| List view loads all docs | Set `defaultLimit: 20`, `enableListViewSelectAPI: true` |
| Full-text search is slow | Index `name` + `etgHotelId`; limit `listSearchableFields` to these two |
| Admin should not edit hotels | Consider `admin: { hidden: true }` or read-only access control |
| Import via Payload API is too slow | Use Mongoose `bulkWrite` directly, bypassing Payload hooks |

**Critical:** Do NOT use `payload.create()` or `payload.update()` in bulk import loops. At 1M records, Payload's hook/access-control overhead makes it ~10× slower than direct Mongoose. Use `payload.db.collections['hotels'].bulkWrite()` for dump processing.

---

## 5. Redis TTL Strategy for Live Rate Data

### Context

Hotel rates from SERP and hotel page endpoints are **live availability data** — they expire rapidly. Unlike flight prices (24h TTL in the existing integration), hotel rates can change in minutes. A user who searched 10 minutes ago may find rates have changed.

### Recommended TTL Values

```typescript
// cms/src/integrations/etg/types.ts — add to existing CACHE_TTL pattern

export const ETG_CACHE_TTL = {
  // Live rate data — expires fast
  'hotels.rates.serp':    5 * 60,        // 5 minutes — SERP results
  'hotels.rates.page':    3 * 60,        // 3 minutes — hotel page rates (even fresher)
  
  // Static hotel data — changes only with dumps
  'hotels.static':        24 * 60 * 60,  // 24 hours — name, photos, amenities
  
  // Region catalog — changes rarely
  'hotels.regions':       7 * 24 * 60 * 60,  // 7 days
  
  // Dump metadata (signed URLs, dump dates)
  'hotels.dump.meta':     60 * 60,       // 1 hour
} as const;
```

### Pattern: Strict TTL (Not Stale-While-Revalidate) for Rates

The existing `CacheManager` supports stale-while-revalidate. **Do NOT use it for hotel rates.** Here's why:

- Flight prices: stale by 24h = minor problem (user sees yesterday's prices)
- Hotel rates: stale by 5 min = **incorrect availability** (room may be sold out, price changed)

For rates, use **strict TTL with cache-miss fallback**:

```typescript
// cms/src/integrations/etg/providers/etg-provider.ts (sketch)

async searchByRegion(params: SerpRegionRequest): Promise<SerpRegionResponse> {
  const cacheKey = cacheManager.generateKey('etg', 'serp', {
    regionId: params.query.region.id,
    checkin: params.query.checkin,
    checkout: params.query.checkout,
    guests: JSON.stringify(params.query.guests),
    currency: params.query.currency,
  });

  // Strict cache check — no staleWhileRevalidate
  const cached = await cacheManager.get<SerpRegionResponse>({
    key: cacheKey,
    ttl: ETG_CACHE_TTL['hotels.rates.serp'],
    staleWhileRevalidate: false,   // ← strict, not stale
    disableL2: true,               // ← L2 MongoDB cache disabled for rates
  });

  if (cached) {
    return cached.data;
  }

  // Cache miss — call ETG API (may take up to 100s)
  const result = await this.httpClient.post<SerpRegionRequest, SerpRegionResponse>(
    '/api/b2b/v3/search/serp/region/',
    params,
    { timeout: 110_000 },
  );

  // Cache result — only if successful
  if (result.status === 'ok') {
    await cacheManager.set(
      { key: cacheKey, ttl: ETG_CACHE_TTL['hotels.rates.serp'], disableL2: true },
      result,
    );
  }

  return result;
}
```

### Redis Key Namespace

Follow the existing `travelpayouts:` prefix pattern:

```
etg:serp:{hash}            → 5 min TTL
etg:page:{hotelId}:{hash}  → 3 min TTL
etg:static:{hotelId}       → 24h TTL
etg:regions:{dumpDate}     → 7d TTL
```

The existing `RedisCache.prefixKey()` uses `travelpayouts:`. Add a parallel `etg:` namespace by either extending `RedisCache` or creating `EtgRedisCache` with prefix `etg:`.

### Rate Data Size Considerations

ETG SERP responses for a region can be large (100+ hotels × multiple rates). Watch Redis memory:

- Estimate: 100 hotels × 5 rates × ~2KB/rate = ~1MB per SERP query
- If storing many city/date combinations: consider compressing before storing, or only cache the top N hotels
- Use `redis.info('memory')` to monitor during load testing

---

## 6. npm Packages to Add

### Required Additions

None — all streaming, compression, and HTTP needs are covered by Node.js v24 built-ins and the existing `redis` v5 package.

### Optional Additions (Justified)

| Package | Version | Purpose | Add When |
|---------|---------|---------|----------|
| `p-limit` | ^7.3.0 | Concurrency limiter for parallel dump chunk processing | If processing multiple dump segments concurrently |
| `zod` | ^3.x | Runtime validation of ETG API responses | If ETG API response shape cannot be trusted (recommended for prod) |

### Do NOT Add

| Package | Reason |
|---------|--------|
| `ndjson` | Superseded by `node:readline` — adds `through2`, `split2` deps for no gain |
| `split2` | Same as above — unnecessary |
| `axios` | Already using native `fetch` (Node 18+); adding axios contradicts the existing pattern |
| `got` / `ky` | Same as axios |
| `node-fetch` | Unnecessary on Node.js 18+ |
| `ioredis` | Project uses `redis` v5 — don't introduce a second Redis client |

---

## 7. Environment Variables

Add to `.env` / deployment config:

```bash
# ETG API credentials
ETG_KEY_ID=your_key_id
ETG_API_KEY=your_api_key
ETG_SANDBOX=false           # true for development

# Optional: override base URL for testing
ETG_BASE_URL=               # leave empty to use default from ETG_SANDBOX flag
```

---

## Sources

| Claim | Confidence | Source |
|-------|-----------|--------|
| No official ETG TypeScript package | HIGH | GitHub search: 0 repos for "worldota typescript"; npm search: no results |
| ETG API auth is HTTP Basic | HIGH | Provided in project spec |
| SERP can take up to 100s | HIGH | Provided in project spec |
| `node:readline` handles NDJSON | HIGH | Node.js v24 built-in; verified locally |
| `Readable.fromWeb()` converts fetch stream | HIGH | Node.js docs; verified locally (v24.14.0) |
| MongoDB `bulkWrite` with `ordered:false` | HIGH | MongoDB documentation |
| Payload `enableListViewSelectAPI` | HIGH | Payload docs (payloadcms.com/docs/configuration/collections) |
| Payload direct Mongoose access via `payload.db.collections` | HIGH | Payload MongoDB docs |
| Redis TTL for live hotel rates (5 min) | MEDIUM | Industry practice for OTA rate caching; no official ETG guideline found |
| ETG dump field names (`id`, `is_closed`, `star_rating`, etc.) | MEDIUM | ETG API documentation conventions; validate against sandbox |
| ETG SERP response structure (`daily_prices`, `match_hash`, etc.) | MEDIUM | Cross-referenced with worldota API patterns; validate against sandbox |
