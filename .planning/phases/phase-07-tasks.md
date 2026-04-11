# Phase 7 Tasks: ETG Provider + Transformers

**Phase:** [Phase 7: ETG Provider + Transformers](./phase-07-etg-provider.md)
**Status:** NOT STARTED

---

## Tasks

## Testing Standards (Mandatory)

- Follow `.planning/codebase/TESTING.md` for unit/integration strategy.
- Minimum: practical unit tests for transformers/provider request mapping and cache key correctness.
- Preferred: integration tests for sandbox compatibility and cache behavior.
- Regression is not acceptable: ETG contract fields (`residency`, `book_hash`, `is_package`) must stay covered.
- No trivial tests; assert business and protocol behavior.

### Task 7.1: Create HotelSearchResult and HotelPageResult types
**Status:** ⬜ NOT STARTED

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
- [ ] Types match frontend needs
- [ ] All fields documented
- [ ] Exported from types/index.ts

---

### Task 7.2: Create SerpTransformer
**Status:** ⬜ NOT STARTED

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
- [ ] Transforms ETG response to HotelSearchResult[]
- [ ] Handles empty/error responses
- [ ] Extracts first available rate
- [ ] Calculates per-night price

---

### Task 7.3: Create HotelPageTransformer
**Status:** ⬜ NOT STARTED

**Description:**
Трансформер для страницы отеля.

**File:** `cms/src/integrations/etg/transformers/hotel-page-transformer.ts`

**Acceptance Criteria:**
- [ ] Transforms ETG HP response to HotelPageResult
- [ ] Extracts all room rates
- [ ] Parses cancellation policies
- [ ] Handles sold_out status

---

### Task 7.4: Create HotelProvider class
**Status:** ⬜ NOT STARTED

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
- [ ] `searchByRegion()` works
- [ ] `getHotelPage()` works
- [ ] Cache hit returns cached data
- [ ] Cache miss fetches and caches
- [ ] TTLs correct (15min SERP, 10min HP)
- [ ] `residency` is required in provider params for both SERP and HP
- [ ] `book_hash` and `is_package` are preserved by transformers/types for downstream API/frontend

---

### Task 7.5: Integrate with CacheManager
**Status:** ⬜ NOT STARTED

**Description:**
Интеграция с существующим CacheManager (Redis).

**Verification:**
1. CacheManager has `get<T>()` and `set()` methods
2. TTL parameter works
3. Redis connection available

**Acceptance Criteria:**
- [ ] Uses existing CacheManager instance
- [ ] Redis connection reused
- [ ] Graceful degradation if Redis unavailable

---

### Task 7.6: Unit tests for transformers
**Status:** ⬜ NOT STARTED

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
- [ ] All transformers have tests
- [ ] Edge cases covered
- [ ] Coverage > 80%
- [ ] Tests cover package/sold-out/book-hash mapping and missing-rate fallbacks

---

### Task 7.7: Integration tests with sandbox
**Status:** ⬜ NOT STARTED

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
- [ ] Tests connect to sandbox
- [ ] Cache behavior verified
- [ ] Error handling works
- [ ] searchByHotelIds tested
- [ ] sortResults tested
- [ ] Regression check for residency-required contract is present

---

### Task 7.8: Add searchByHotelIds method
**Status:** ⬜ NOT STARTED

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
- [ ] Validates max 200 hotel IDs
- [ ] Calls `/api/b2b/v3/search/serp/hotels/`
- [ ] Transforms through SerpTransformer
- [ ] Redis caching with 15min TTL
- [ ] Error handling for invalid IDs

---

### Task 7.9: Add sortResults method
**Status:** ⬜ NOT STARTED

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
- [ ] Calls `/api/b2b/v3/search/serp/region/sort/`
- [ ] Supports all sort types (price, popularity, star_rating, review_score)
- [ ] Sort order configurable
- [ ] Transforms through SerpTransformer
- [ ] Redis caching with 15min TTL

---

## Summary

| Task | Status | File(s) |
|------|--------|---------|
| 7.1 | ⬜ | `types/serp.ts`, `types/hotel-page.ts` |
| 7.2 | ⬜ | `transformers/serp-transformer.ts` |
| 7.3 | ⬜ | `transformers/hotel-page-transformer.ts` |
| 7.4 | ⬜ | `providers/hotel-provider.ts` |
| 7.5 | ⬜ | CacheManager integration |
| 7.6 | ⬜ | Unit tests |
| 7.7 | ⬜ | Integration tests |
| 7.8 | ⬜ | `providers/hotel-provider.ts` (searchByHotelIds) |
| 7.9 | ⬜ | `providers/hotel-provider.ts` (sortResults) |

**Phase 7 Progress:** 0/9 tasks
