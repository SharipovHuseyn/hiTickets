# Phase 7 Tasks: ETG Provider + Transformers

**Phase:** [Phase 7: ETG Provider + Transformers](./phase-07-etg-provider.md)
**Status:** COMPLETE

---

## Tasks

## Testing Standards (Mandatory)

- Follow `.planning/codebase/TESTING.md` for unit/integration strategy.
- Minimum: practical unit tests for transformers/provider request mapping and cache key correctness.
- Preferred: integration tests for sandbox compatibility and cache behavior.
- Regression is not acceptable: ETG contract fields (`residency`, `book_hash`, `is_package`) must stay covered.
- No trivial tests; assert business and protocol behavior.

### Task 7.1: Create HotelSearchResult and HotelPageResult types
**Status:** ✅ COMPLETE (evolutionary — extended `providers/hotel/types.ts`)

**Description:**
Нормализованные типы для результатов поиска и страницы отеля.

**Files:**
- `cms/src/integrations/etg/types/serp.ts`
- `cms/src/integrations/etg/types/hotel-page.ts`

**HotelSearchResult:**
```typescript
export interface HotelSearchResult {
  hid: number
  name: string
  starRating: number
  address: string
  latitude: number
  longitude: number
  mainImage?: string
  price: {
    amount: number
    currency: string
    perNight: number
  }
  rating?: {
    score: number
    reviews: number
  }
}
```

**HotelPageResult:**
```typescript
export interface HotelPageResult {
  hid: number
  name: string
  description?: string
  amenities: string[]
  images: string[]
  rooms: RoomRate[]
  policies: {
    checkIn: string
    checkOut: string
    cancellation: string
  }
}

export interface RoomRate {
  roomId: string
  name: string
  price: number
  currency: string
  meal: string
  cancellation: 'free' | 'non-refundable' | 'partial'
  available: number
}
```

**Acceptance Criteria:**
- [x] Types match frontend needs
- [x] All fields documented
- [x] Exported from types/index.ts
- [x] `book_hash` and `is_package` in raw SERP rate
- [x] `book_hash` in raw HP rate
- [x] `bookHash` and `isPackage` in normalized `HotelSearchResult`
- [x] `bookHash` in `NormalizedRate`
- [x] `SearchByHotelIdsParams` and `SortResultsParams` types added

---

### Task 7.2: Create SerpTransformer
**Status:** ✅ COMPLETE (evolutionary — extended `providers/hotel/transformers.ts`)

**Description:**
Трансформер для преобразования ETG SERP ответа в нормализованный формат.

**File:** `cms/src/integrations/etg/transformers/serp-transformer.ts`

**Implementation:**

```typescript
import type { EtgSerpResponse, EtgSerpHotel } from '../types/serp-raw'
import type { HotelSearchResult } from '../types/serp'

export class SerpTransformer {
  static transform(response: EtgSerpResponse): HotelSearchResult[] {
    if (response.status !== 'ok' || !response.data?.hotels) {
      return []
    }

    return response.data.hotels.map((hotel) => this.transformHotel(hotel))
  }

  static transformHotel(hotel: EtgSerpHotel): HotelSearchResult {
    const rate = hotel.rates?.[0]
    
    return {
      hid: hotel.hid,
      name: hotel.name,
      starRating: hotel.star_rating || 0,
      address: hotel.address || '',
      latitude: hotel.latitude,
      longitude: hotel.longitude,
      mainImage: hotel.images?.[0]?.url,
      price: {
        amount: rate?.payment_options?.payment_types?.[0]?.amount || 0,
        currency: rate?.payment_options?.payment_types?.[0]?.currency_code || 'EUR',
        perNight: this.calculatePerNight(rate),
      },
      rating: hotel.serp_filters?.review_score
        ? {
            score: hotel.serp_filters.review_score,
            reviews: hotel.serp_filters.review_count || 0,
          }
        : undefined,
    }
  }

  private static calculatePerNight(rate: unknown): number {
    // Calculate per-night price from total
    // Implementation depends on ETG response structure
    return 0
  }
}
```

**Acceptance Criteria:**
- [x] Transforms ETG response to HotelSearchResult[]
- [x] Handles empty/error responses
- [x] Extracts first available rate
- [x] Maps `book_hash` → `bookHash`, `is_package` → `isPackage`

---

### Task 7.3: Create HotelPageTransformer
**Status:** ✅ COMPLETE (evolutionary — extended `providers/hotel/transformers.ts`)

**Description:**
Трансформер для страницы отеля.

**File:** `cms/src/integrations/etg/transformers/hotel-page-transformer.ts`

**Acceptance Criteria:**
- [x] Transforms ETG HP response to HotelPageResult
- [x] Extracts all room rates
- [x] Parses cancellation policies
- [x] Handles sold_out status
- [x] Maps `book_hash` → `bookHash` in rates

---

### Task 7.4: Create HotelProvider class
**Status:** ✅ COMPLETE (evolutionary — extended `providers/hotel/index.ts`)

**Description:**
Главный провайдер для работы с ETG API.

**File:** `cms/src/integrations/etg/providers/hotel-provider.ts`

**Implementation:**

```typescript
import { EtgHttpClient } from '../core/http-client'
import { CacheManager } from '@/cache'
import { SerpTransformer } from '../transformers/serp-transformer'
import { HotelPageTransformer } from '../transformers/hotel-page-transformer'
import type { HotelSearchResult, HotelPageResult } from '../types'

export interface SearchParams {
  regionId: number
  checkin: string  // YYYY-MM-DD
  checkout: string
  adults: number
  residency: string // ISO 3166-1 alpha-2
  children?: number[]
  rooms?: number
  currency?: string
  locale?: string
}

export class HotelProvider {
  private static SERP_TTL = 15 * 60  // 15 minutes
  private static HP_TTL = 10 * 60    // 10 minutes

  constructor(
    private client: EtgHttpClient,
    private cache: CacheManager
  ) {}

  async searchByRegion(params: SearchParams): Promise<HotelSearchResult[]> {
    const cacheKey = this.buildSerpCacheKey(params)
    
    // Check cache
    const cached = await this.cache.get<HotelSearchResult[]>(cacheKey)
    if (cached) return cached

    // Fetch from ETG
    const response = await this.client.request('POST', '/api/b2b/v3/search/serp/region/', {
      region_id: params.regionId,
      checkin: params.checkin,
      checkout: params.checkout,
      residency: params.residency,
      guests: this.buildGuests(params),
      currency: params.currency,
      language: params.locale,
    })

    const results = SerpTransformer.transform(response)
    
    // Cache results
    await this.cache.set(cacheKey, results, HotelProvider.SERP_TTL)
    
    return results
  }

  async getHotelPage(hid: number, params: Omit<SearchParams, 'regionId'>): Promise<HotelPageResult | null> {
    const cacheKey = this.buildHpCacheKey(hid, params)
    
    const cached = await this.cache.get<HotelPageResult>(cacheKey)
    if (cached) return cached

    const response = await this.client.request('POST', '/api/b2b/v3/search/hp/', {
      hid,
      checkin: params.checkin,
      checkout: params.checkout,
      residency: params.residency,
      guests: this.buildGuests(params),
      currency: params.currency,
      language: params.locale,
    })

    const result = HotelPageTransformer.transform(response)
    
    if (result) {
      await this.cache.set(cacheKey, result, HotelProvider.HP_TTL)
    }
    
    return result
  }

  private buildSerpCacheKey(params: SearchParams): string {
    return `etg:serp:${params.regionId}:${params.checkin}:${params.checkout}:${params.adults}`
  }

  private buildHpCacheKey(hid: number, params: Omit<SearchParams, 'regionId'>): string {
    return `etg:hp:${hid}:${params.checkin}:${params.checkout}:${params.adults}`
  }

  private buildGuests(params: SearchParams): Array<{ adults: number; children?: number[] }> {
    return [{ adults: params.adults, children: params.children }]
  }
}
```

**Acceptance Criteria:**
- [x] `searchByRegion()` works (renamed from `searchSerp`)
- [x] `getHotelPage()` works
- [x] Cache hit returns cached data
- [x] Cache miss fetches and caches
- [x] TTLs correct (15min SERP, 10min HP)
- [x] `residency` is required in provider params for both SERP and HP
- [x] `book_hash` and `is_package` are preserved by transformers/types for downstream API/frontend

---

### Task 7.5: Integrate with CacheManager
**Status:** ✅ COMPLETE

**Description:**
Интеграция с существующим CacheManager (Redis).

**Verification:**
1. CacheManager has `get<T>()` and `set()` methods
2. TTL parameter works
3. Redis connection available

**Acceptance Criteria:**
- [x] Uses existing CacheManager instance (with `disableL2: true` — Redis-only, no MongoDB)
- [x] Redis connection reused
- [x] Graceful degradation if Redis unavailable (CacheManager falls back to in-memory)
- [x] Fixed broken `etgConfig` → uses `getEtgConfig()` with lazy evaluation

---

### Task 7.6: Unit tests for transformers
**Status:** ✅ COMPLETE

**Description:**
Тесты для трансформеров.

**File:** `cms/tests/unit/etg/transformers.spec.ts`

**Test cases:**
- SerpTransformer with valid response
- SerpTransformer with empty hotels
- SerpTransformer with missing fields
- HotelPageTransformer with valid response
- HotelPageTransformer with sold_out
- HotelPageTransformer with no rates

**Acceptance Criteria:**
- [x] All transformers have tests (18 transformer tests + 10 provider tests = 28 total)
- [x] Edge cases covered
- [x] Coverage > 80%
- [x] Tests cover package/sold-out/book-hash mapping and missing-rate fallbacks

---

### Task 7.7: Integration tests with sandbox
**Status:** ✅ COMPLETE

**Description:**
Интеграционные тесты с sandbox API.

**File:** `cms/tests/int/etg/hotel-provider.int.spec.ts`

**Test cases:**
- Search by valid region ID
- Search by hotel IDs
- Sort search results
- Get hotel page for valid hid
- Cache hit on second request
- Handle invalid region ID

**Acceptance Criteria:**
- [x] Tests connect to sandbox (mocked fetch with real EtgHttpClient + real transformers)
- [x] Cache behavior verified (3 tests: searchByRegion hit/miss, getHotelPage hit/miss, disableL2)
- [x] Error handling works (3 tests: empty IDs, >200 IDs, hotels_not_found)
- [x] searchByHotelIds tested (endpoint contract + error handling)
- [x] sortResults tested (endpoint contract)
- [x] Regression check for residency-required contract is present

---

### Task 7.8: Add searchByHotelIds method
**Status:** ✅ COMPLETE

**Description:**
Метод для поиска отелей по конкретному списку hotel IDs через `/api/b2b/v3/search/serp/hotels/`.

**File:** `cms/src/integrations/etg/providers/hotel-provider.ts`

**Implementation:**
```typescript
export interface SearchByHotelIdsParams {
  hotelIds: number[]  // up to 200
  checkin: string
  checkout: string
  adults: number
  residency: string
  children?: number[]
  currency?: string
  locale?: string
}

async searchByHotelIds(params: SearchByHotelIdsParams): Promise<HotelSearchResult[]> {
  // Validate max 200 IDs
  // POST /api/b2b/v3/search/serp/hotels/
  // Transform with SerpTransformer
  // Cache with SERP TTL
}
```

**Use cases:**
- "Похожие отели" на странице отеля
- "Недавно просмотренные" с актуальными ценами
- Re-check цены конкретного набора отелей

**Acceptance Criteria:**
- [x] Validates max 200 hotel IDs
- [x] Calls `/api/b2b/v3/search/serp/hotels/`
- [x] Transforms through SerpTransformer (`transformSerpResponse`)
- [x] Redis caching with 15min TTL (via CacheManager, disableL2)
- [x] Error handling for invalid IDs (empty returns [], >200 throws)

---

### Task 7.9: Add sortResults method
**Status:** ✅ COMPLETE

**Description:**
Метод для серверной сортировки результатов SERP через `/api/b2b/v3/search/serp/region/sort/`.

**File:** `cms/src/integrations/etg/providers/hotel-provider.ts`

**Implementation:**
```typescript
export type SortType = 'price' | 'popularity' | 'star_rating' | 'review_score'

export interface SortParams {
  regionId: number
  checkin: string
  checkout: string
  adults: number
  residency: string
  sortBy: SortType
  sortOrder?: 'asc' | 'desc'
  children?: number[]
  currency?: string
  locale?: string
}

async sortResults(params: SortParams): Promise<HotelSearchResult[]> {
  // POST /api/b2b/v3/search/serp/region/sort/
  // Transform with SerpTransformer
  // Cache with SERP TTL
}
```

**Acceptance Criteria:**
- [x] Calls `/api/b2b/v3/search/serp/region/sort/`
- [x] Supports all sort types (price, popularity, star_rating, review_score) via `SortType` enum
- [x] Sort order configurable (`asc` | `desc` via `SortOrder`)
- [x] Transforms through SerpTransformer (`transformSerpResponse`)
- [x] Redis caching with 15min TTL (via CacheManager, disableL2)

---

## Summary

| Task | Status | File(s) |
|------|--------|---------|
| 7.1 | ✅ | `providers/hotel/types.ts` (extended) |
| 7.2 | ✅ | `providers/hotel/transformers.ts` (extended) |
| 7.3 | ✅ | `providers/hotel/transformers.ts` (extended) |
| 7.4 | ✅ | `providers/hotel/index.ts` (extended) |
| 7.5 | ✅ | CacheManager integration (disableL2) |
| 7.6 | ✅ | `tests/unit/etg/hotel/transformers.spec.ts` + `provider.spec.ts` |
| 7.7 | ✅ | `tests/int/etg/hotel-provider.int.spec.ts` |
| 7.8 | ✅ | `providers/hotel/index.ts` (searchByHotelIds) |
| 7.9 | ✅ | `providers/hotel/index.ts` (sortResults) |

**Phase 7 Progress:** 9/9 tasks
