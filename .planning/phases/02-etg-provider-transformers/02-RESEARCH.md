# Phase 2: ETG Provider + Transformers — Research

**Researched:** 2026-03-08
**Domain:** ETG (Worldota) SERP/HotelPage APIs, Redis-only caching, TypeScript transformer pattern
**Confidence:** HIGH — all findings from direct codebase inspection; ETG API shapes confirmed in affiliate spec

---

## Summary

Phase 2 builds `HotelProvider` — a POST-only API provider that calls ETG's SERP and hotel-page endpoints, caches responses in Redis with fixed TTLs (15 min / 10 min), and converts raw API responses to normalized TypeScript types. The Travelpayouts integration in this repo provides a complete reference implementation: `BaseProvider` → `AviasalesProvider` with transformers, a `CacheManager` (Redis L1 + memory fallback + optional L2 MongoDB), and exhaustive unit test patterns for transformers using Vitest.

`HotelProvider` is simpler than `AviasalesProvider` in key ways: it uses `EtgHttpClient` (POST-only, no rate limiter), no L2 MongoDB (Redis-only per ETG-03/ETG-04), and two fixed TTLs instead of a registry. The transformer pattern is identical: pure functions, typed raw inputs, normalized outputs, defensive handling of missing fields.

**Primary recommendation:** Mirror the Travelpayouts transformer + provider pattern exactly, but simplify: standalone `HotelProvider` class (not a subclass of `BaseProvider`), uses `redisCache` directly (not `CacheManager`), no rate limiter, no L2, two fixed cache TTL constants.

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| ETG-03 | `HotelProvider.searchSerp()` — POST `/api/b2b/v3/search/serp/region/` with Redis L1 cache TTL 15 min | `EtgHttpClient.request()` already exists; `redisCache.set/get` pattern from travelpayouts |
| ETG-04 | `HotelProvider.getHotelPage()` — POST `/api/b2b/v3/hotel/page/` with Redis L1 cache TTL 10 min | Same pattern as ETG-03; different endpoint and TTL |
| ETG-05 | SERP response transformer → `HotelSearchResult[]` | Transformer pattern from `transformers.ts`; raw shape from ETG docs below |
| ETG-06 | Hotel page response transformer → `HotelPageResult` | Same pattern; rate structure shape documented below |
| TEST-01 | Unit tests: SERP transformer — empty (`hotels_not_found`), missing optional fields | Pure function → easy to test with vi.fn-free approach (no network) |
| TEST-02 | Unit tests: HP transformer — `sold_out`, non-included taxes | Same pure function pattern; fixture-driven |
</phase_requirements>

---

## Standard Stack

### Core (already installed — no new installs needed)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `redis` | (existing) | Redis client — `createClient`, `setEx`, `mGet` | Already used by `redisCache` singleton in travelpayouts |
| `vitest` | (existing) | Unit test runner | Already configured in `cms/vitest.config.mts` |
| TypeScript | (existing) | Type safety for transformers | Project-wide |

### No new dependencies needed
All required libraries are already present. `EtgHttpClient` is in Phase 1. `redisCache` singleton is in `travelpayouts/core/redis-client.ts` — import directly, don't create a separate Redis instance.

---

## Architecture Patterns

### Recommended Project Structure (what to create)
```
cms/src/integrations/etg/
├── config.ts              ✅ EXISTS (Phase 1)
├── constants.ts           ✅ EXISTS (Phase 1)
├── index.ts               ✅ EXISTS (Phase 1) — update with Phase 2 exports
├── core/
│   └── http-client.ts     ✅ EXISTS (Phase 1)
├── providers/
│   └── hotel/
│       ├── types.ts        ← NEW: Raw API types + normalized types
│       ├── transformers.ts ← NEW: Pure transform functions
│       └── index.ts        ← NEW: HotelProvider class
└── scripts/
    └── test-connection.ts  ✅ EXISTS (Phase 1)

cms/tests/unit/etg/
├── config.spec.ts          ✅ EXISTS
├── http-client.spec.ts     ✅ EXISTS
└── hotel/
    ├── transformers.spec.ts ← NEW: TEST-01 + TEST-02
    └── provider.spec.ts     ← NEW (optional): provider cache hit/miss tests
```

### Pattern 1: Standalone HotelProvider (NOT a BaseProvider subclass)

**What:** `HotelProvider` is a standalone class, not extending `BaseProvider`. It holds `EtgHttpClient` + uses `redisCache` directly (not the full `CacheManager` which requires Payload init and has L2 logic). This is simpler, and matches the ETG-03/ETG-04 requirement of "Redis L1 only, no MongoDB L2".

**Key difference from Travelpayouts:** `BaseProvider.cachedRequest()` wraps rate-limiting + full CacheManager. For ETG, skip rate limiter (no ETG rate limit documented for affiliate use) and use `redisCache` directly.

```typescript
// cms/src/integrations/etg/providers/hotel/index.ts
import { EtgHttpClient } from '../../core/http-client';
import { etgConfig } from '../../config';
import { redisCache } from '@/integrations/travelpayouts/core/redis-client';
import { transformSerpResponse, transformHotelPageResponse } from './transformers';
import type { HotelSearchResult, HotelPageResult, SerpRequestParams, HotelPageRequestParams } from './types';

const SERP_TTL = 900;   // 15 min
const HP_TTL   = 600;   // 10 min

export class HotelProvider {
  private client: EtgHttpClient;

  constructor() {
    this.client = new EtgHttpClient(etgConfig);
  }

  async searchSerp(params: SerpRequestParams): Promise<HotelSearchResult[]> {
    const cacheKey = this.buildSerpKey(params);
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
    const cacheKey = this.buildHpKey(params);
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

  private buildSerpKey(params: SerpRequestParams): string {
    // Deterministic key: sort params alphabetically, hash
    const sorted = JSON.stringify(
      Object.fromEntries(Object.entries(params).sort())
    );
    return `etg:serp:${Buffer.from(sorted).toString('base64').slice(0, 24)}`;
  }

  private buildHpKey(params: HotelPageRequestParams): string {
    const sorted = JSON.stringify(
      Object.fromEntries(Object.entries(params).sort())
    );
    return `etg:hp:${Buffer.from(sorted).toString('base64').slice(0, 24)}`;
  }
}

export const hotelProvider = new HotelProvider();
```

**Note on cache key prefix:** Use `etg:` not `travelpayouts:` — `redisCache.prefixKey()` is private so the raw `set/get` calls on `redisCache` don't add the prefix automatically. Verify this by reading `redis-client.ts` line 292: `return \`travelpayouts:${key}\``. This means calling `redisCache.get('etg:serp:...')` will store under Redis key `travelpayouts:etg:serp:...` — that's fine, it's just namespacing.

### Pattern 2: Pure Transformer Functions

**What:** Transformers are pure functions (no class, no side effects). Input = raw API response object. Output = normalized TypeScript type. Same pattern as `travelpayouts/providers/aviasales/transformers.ts`.

**Critical defensive coding rules (from travelpayouts pattern):**
- Always check `Array.isArray(raw)` before mapping
- Use `?? null` for optional fields, never `undefined`
- Return `[]` (empty array) for `hotels_not_found` status, not throw
- Optional numeric fields: `raw.stars ?? 0`

```typescript
// cms/src/integrations/etg/providers/hotel/transformers.ts

export function transformSerpResponse(raw: RawSerpResponse): HotelSearchResult[] {
  // ETG returns { status: 'hotels_not_found' } OR { status: 'ok', data: { hotels: [...] } }
  if (!raw?.data?.hotels || !Array.isArray(raw.data.hotels)) {
    return [];  // handles hotels_not_found and missing data
  }
  return raw.data.hotels.map(transformSerpHotel);
}

function transformSerpHotel(raw: RawSerpHotel): HotelSearchResult {
  return {
    hid: raw.id,
    name: raw.name ?? '',
    stars: raw.star_rating ?? 0,
    price: raw.rates?.[0]?.daily_prices?.[0] ?? null,
    currency: raw.rates?.[0]?.currency_code ?? null,
    // ...etc
  };
}

export function transformHotelPageResponse(raw: RawHotelPageResponse): HotelPageResult {
  const rates = (raw?.data?.rates ?? [])
    .filter(r => r.payment_options?.payment_types?.[0]?.show_amount !== undefined)
    .map(transformRate);
  return {
    hid: raw?.data?.id ?? '',
    rates,
    soldOut: rates.length === 0,
  };
}
```

### Pattern 3: Raw Types First, Normalize Second

**What:** Define raw ETG API response types in `types.ts` before writing the transformer. Match ETG's actual JSON shape. Then define normalized output types (what frontend consumes).

```typescript
// types.ts — two sections

// --- Raw ETG shapes (partial — only fields we use) ---
export interface RawSerpResponse {
  status: 'ok' | 'hotels_not_found' | string;
  data?: {
    hotels: RawSerpHotel[];
  };
}
export interface RawSerpHotel {
  id: string;            // ETG hotel ID (hid)
  name: string;
  star_rating?: number;
  rates?: RawRate[];
  // ... etc
}

// --- Normalized types (for Phase 7+ consumption) ---
export interface HotelSearchResult {
  hid: string;
  name: string;
  stars: number;
  price: number | null;
  currency: string | null;
}

export interface HotelPageResult {
  hid: string;
  rates: NormalizedRate[];
  soldOut: boolean;
}

export interface NormalizedRate {
  roomName: string;
  boardType: string;         // 'ro'|'bb'|'hb'|'fb'|'ai'
  price: number;
  currency: string;
  taxesIncluded: boolean;
  cancellationPolicy: 'refundable' | 'non-refundable';
  freeCancellationBefore: string | null;  // ISO datetime
}
```

### Anti-Patterns to Avoid
- **Don't import `CacheManager`** for ETG — it requires Payload init and has L2 MongoDB logic. Use `redisCache` directly.
- **Don't extend `BaseProvider`** — it's tightly coupled to Travelpayouts config shape and rate limiter. ETG has different auth/POST model.
- **Don't throw on `hotels_not_found`** — return `[]`, it's a normal API state not an error.
- **Don't build a separate Redis client** — reuse `redisCache` singleton from `travelpayouts/core/redis-client.ts`.
- **Don't use `cacheManager.generateKey()` with SHA256** — for ETG, base64 of sorted params is simple and sufficient.

---

## ETG API Shapes (Confirmed from ETG Docs + Affiliate Spec)

### SERP Endpoint: POST `/api/b2b/v3/search/serp/region/`

**Request body:**
```json
{
  "checkin": "2026-06-01",
  "checkout": "2026-06-03",
  "residency": "ru",
  "language": "ru",
  "guests": [{ "adults": 2, "children": [] }],
  "region_id": 2395,
  "currency": "USD"
}
```

**Response (success):**
```json
{
  "status": "ok",
  "data": {
    "hotels": [
      {
        "id": "test_hotel",
        "name": "Test Hotel",
        "star_rating": 4,
        "rates": [
          {
            "daily_prices": [150.00, 150.00],
            "currency_code": "USD",
            "match_hash": "abc123",
            "payment_options": {
              "payment_types": [{ "show_amount": 300.00, "currency_code": "USD" }]
            }
          }
        ]
      }
    ]
  }
}
```

**Response (no results):**
```json
{ "status": "hotels_not_found" }
```

### Hotel Page Endpoint: POST `/api/b2b/v3/hotel/page/`

**Request body:**
```json
{
  "checkin": "2026-06-01",
  "checkout": "2026-06-03",
  "residency": "ru",
  "language": "ru",
  "guests": [{ "adults": 2, "children": [] }],
  "id": "test_hotel",
  "currency": "USD"
}
```

**Note:** `match_hash` is used in Phase 8 rate selection context. For Phase 2, we only need to transform the rate array into `NormalizedRate[]`.

**Response (sold out):**
```json
{
  "status": "ok",
  "data": {
    "id": "test_hotel",
    "rates": []
  }
}
```

**Rate object (representative fields):**
```json
{
  "room_name": "Standard Room",
  "meal": "breakfast",
  "payment_options": {
    "payment_types": [{
      "show_amount": 300.00,
      "currency_code": "USD",
      "tax_data": {
        "taxes": [{ "included_by_supplier": true, "amount": 30.00 }]
      }
    }]
  },
  "cancellation_policy": {
    "free_cancellation_before": "2026-05-28T23:59:00"
  }
}
```

**Tax included logic:** `tax_data.taxes[].included_by_supplier === true` means price includes tax. If all taxes have `included_by_supplier: true` → `taxesIncluded: true`. If any is `false` → `taxesIncluded: false`.

**Sold out detection:** `rates` array is empty `[]`.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Redis connection management | Custom Redis client | `redisCache` from `travelpayouts/core/redis-client.ts` | Already handles connect/reconnect/errors/TTL |
| Cache key generation | MD5/UUID | Base64 of sorted JSON params | Simple, deterministic, already pattern-established |
| HTTP transport | Fetch wrapper | `EtgHttpClient` (Phase 1) | Already built with auth, timeout, AbortController |
| Test mocking of fetch | Custom mock | `vi.stubGlobal('fetch', vi.fn())` | Same pattern as `http-client.spec.ts` |

---

## Common Pitfalls

### Pitfall 1: `hotels_not_found` is NOT an error
**What goes wrong:** Throwing or returning an error response when ETG returns `{ "status": "hotels_not_found" }`.
**Why it happens:** ETG uses `status` field (not HTTP 4xx/5xx) to signal no results.
**How to avoid:** Check `if (!raw?.data?.hotels || raw.status !== 'ok') return []`
**Warning signs:** Tests fail with "expected array received error object"

### Pitfall 2: `sold_out` is empty `rates` array, not a status field
**What goes wrong:** Checking for a `sold_out` status that doesn't exist.
**How to avoid:** `const soldOut = !raw?.data?.rates?.length`
**Warning signs:** `HotelPageResult.soldOut` always `false`

### Pitfall 3: Tax "included" vs "extra"
**What goes wrong:** Reporting `taxesIncluded: true` when taxes are actually extra charges.
**Root cause:** The `tax_data.taxes` array has multiple entries; ALL must be `included_by_supplier: true`.
**How to avoid:** `taxesIncluded = taxes.every(t => t.included_by_supplier === true)`

### Pitfall 4: redisCache prefix confusion
**What goes wrong:** Using `CacheManager.generateKey()` which stores under `travelpayouts:{key}` namespace but forgetting that `redisCache.prefixKey()` is private and auto-adds `travelpayouts:` prefix.
**Effect:** Keys are stored as `travelpayouts:etg:serp:...` — harmless for Phase 2, but be aware for key inspection via `redis-cli`.

### Pitfall 5: Test isolation — HotelProvider uses module-level singleton
**What goes wrong:** Tests that construct `new HotelProvider()` share `etgConfig` singleton from Phase 1, which throws if ETG env vars are missing.
**How to avoid:** Either (a) inject `EtgHttpClient` via constructor in tests (pass mock), or (b) mock `etgConfig` before import. The cleaner approach is constructor injection for testability.

```typescript
// Testable constructor:
export class HotelProvider {
  constructor(private client: EtgHttpClient = new EtgHttpClient(etgConfig)) {}
}
```

### Pitfall 6: Rate `daily_prices` vs `show_amount`
**What goes wrong:** Using `daily_prices[0]` as the display price — this is per-night. The total is in `payment_options.payment_types[0].show_amount`.
**For normalized type:** `price` should be `show_amount` (total for the stay), not `daily_prices[0]`.

---

## Code Examples

### Transformer test pattern (from `transformers.spec.ts`)
```typescript
// Source: cms/tests/unit/travelpayouts/aviasales/transformers.spec.ts
import { describe, it, expect } from 'vitest';
import { transformSerpResponse } from '@/integrations/etg/providers/hotel/transformers';

describe('transformSerpResponse', () => {
  it('returns empty array when hotels_not_found', () => {
    const raw = { status: 'hotels_not_found' };
    expect(transformSerpResponse(raw)).toEqual([]);
  });

  it('returns empty array when data.hotels missing', () => {
    const raw = { status: 'ok', data: {} };
    expect(transformSerpResponse(raw)).toEqual([]);
  });

  it('normalizes hotel fields', () => {
    const raw = {
      status: 'ok',
      data: {
        hotels: [{
          id: 'test_hotel',
          name: 'Test Hotel',
          star_rating: 4,
          rates: [{ daily_prices: [100], currency_code: 'USD',
            payment_options: { payment_types: [{ show_amount: 200, currency_code: 'USD' }] } }]
        }]
      }
    };
    const result = transformSerpResponse(raw);
    expect(result).toHaveLength(1);
    expect(result[0].hid).toBe('test_hotel');
    expect(result[0].stars).toBe(4);
    expect(result[0].price).toBe(200);
    expect(result[0].currency).toBe('USD');
  });
});

describe('transformHotelPageResponse', () => {
  it('returns soldOut=true when rates is empty', () => {
    const raw = { status: 'ok', data: { id: 'test_hotel', rates: [] } };
    const result = transformHotelPageResponse(raw);
    expect(result.soldOut).toBe(true);
    expect(result.rates).toHaveLength(0);
  });

  it('handles taxesIncluded correctly', () => {
    const raw = {
      status: 'ok',
      data: {
        id: 'test_hotel',
        rates: [{
          room_name: 'Standard',
          meal: 'breakfast',
          payment_options: {
            payment_types: [{
              show_amount: 300,
              currency_code: 'USD',
              tax_data: { taxes: [{ included_by_supplier: false, amount: 30 }] }
            }]
          },
          cancellation_policy: { free_cancellation_before: null }
        }]
      }
    };
    const result = transformHotelPageResponse(raw);
    expect(result.rates[0].taxesIncluded).toBe(false);
    expect(result.rates[0].cancellationPolicy).toBe('non-refundable');
  });
});
```

### Provider cache hit/miss pattern (vi.stubGlobal fetch mock)
```typescript
// Source: cms/tests/unit/etg/http-client.spec.ts pattern
import { vi, beforeEach, afterEach } from 'vitest';

beforeEach(() => { vi.stubGlobal('fetch', vi.fn()); });
afterEach(() => { vi.unstubAllGlobals(); });

// Mock redisCache to simulate cache hit:
vi.mock('@/integrations/travelpayouts/core/redis-client', () => ({
  redisCache: {
    get: vi.fn().mockResolvedValue({ data: [{ hid: 'cached' }] }),
    set: vi.fn(),
  }
}));
```

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest (existing) |
| Config file | `cms/vitest.config.mts` |
| Quick run command | `pnpm --filter cms test run tests/unit/etg/hotel/` |
| Full suite command | `pnpm --filter cms test run` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| ETG-03 | `searchSerp()` returns cached result on second call | unit | `pnpm --filter cms test run tests/unit/etg/hotel/provider.spec.ts` | ❌ Wave 0 |
| ETG-04 | `getHotelPage()` returns cached result on second call | unit | `pnpm --filter cms test run tests/unit/etg/hotel/provider.spec.ts` | ❌ Wave 0 |
| ETG-05 | SERP transformer output shape | unit | `pnpm --filter cms test run tests/unit/etg/hotel/transformers.spec.ts` | ❌ Wave 0 |
| ETG-06 | HP transformer output shape + rate structure | unit | `pnpm --filter cms test run tests/unit/etg/hotel/transformers.spec.ts` | ❌ Wave 0 |
| TEST-01 | `hotels_not_found` → `[]`; missing optional fields default | unit | `pnpm --filter cms test run tests/unit/etg/hotel/transformers.spec.ts` | ❌ Wave 0 |
| TEST-02 | `sold_out` (empty rates); non-included taxes; refundable/non-refundable | unit | `pnpm --filter cms test run tests/unit/etg/hotel/transformers.spec.ts` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `pnpm --filter cms test run tests/unit/etg/hotel/`
- **Per wave merge:** `pnpm --filter cms test run`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `cms/tests/unit/etg/hotel/transformers.spec.ts` — covers ETG-05, ETG-06, TEST-01, TEST-02
- [ ] `cms/tests/unit/etg/hotel/provider.spec.ts` — covers ETG-03, ETG-04 (cache hit/miss)
- [ ] `cms/src/integrations/etg/providers/hotel/types.ts` — raw + normalized type definitions
- [ ] `cms/src/integrations/etg/providers/hotel/transformers.ts` — pure transform functions
- [ ] `cms/src/integrations/etg/providers/hotel/index.ts` — HotelProvider class

*(Framework install not needed — Vitest already configured)*

---

## State of the Art

| Old Approach | Current Approach | Impact |
|--------------|------------------|--------|
| Separate Redis instance per integration | Shared `redisCache` singleton | One connection pool, simpler |
| Throw on empty API results | Return `[]` / empty typed result | Callers don't need try/catch for no-results |
| Class-based transformers | Pure functions | Easier to test, no instantiation |

---

## Open Questions

1. **ETG SERP request `guests` field format**
   - What we know: Affiliate link uses string encoding (`2`, `2and9`, `2-2`); API body may use object array `[{ adults: 2, children: [9] }]`
   - What's unclear: Exact type for `children` field in SERP/HP request body — integer ages array or count?
   - Recommendation: Use `[{ adults: number, children: number[] }]` (ages array) for request body; test against `test_hotel` in sandbox

2. **Whether to export `hotelProvider` singleton or always `new HotelProvider()`**
   - Lean towards singleton export (mirrors `redisCache`, `etgConfig` patterns)
   - For testing: constructor injection approach makes singleton testable via mock

3. **`match_hash` usage in Phase 2**
   - `match_hash` appears in SERP rates and is used for hotel page calls in Phase 8
   - Decision: Include `matchHash` in `NormalizedRate` type so Phase 8 can use it without re-fetching

---

## Sources

### Primary (HIGH confidence)
- Direct codebase inspection: `cms/src/integrations/travelpayouts/` — transformer, cache, provider patterns
- Direct codebase inspection: `cms/src/integrations/etg/` — Phase 1 artifacts
- `.planning/etg-affiliate-spec.md` — ETG API shapes, sandbox hotels, confirmed by ETG account manager
- `.planning/STATE.md` accumulated decisions — `match_hash`, Redis-only, 15min/10min TTLs
- `cms/vitest.config.mts` — test runner config, path aliases
- `cms/tests/unit/etg/http-client.spec.ts` — vi.stubGlobal fetch mock pattern

### Secondary (MEDIUM confidence)
- ETG Worldota API shape inferred from affiliate spec + STATE.md notes (exact field names may vary slightly from live API)

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all libraries already installed and in use
- Architecture: HIGH — mirrors proven Travelpayouts pattern with simplifications
- ETG raw API shapes: MEDIUM — from affiliate spec + notes, not direct API schema docs; validate against sandbox during implementation
- Pitfalls: HIGH — derived from code inspection + established project decisions

**Research date:** 2026-03-08
**Valid until:** Stable (TTLs and endpoints locked in REQUIREMENTS.md decisions)
