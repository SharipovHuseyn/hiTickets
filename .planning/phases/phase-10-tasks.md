# Phase 10 Tasks: Frontend Hotel Service

**Phase:** [Phase 10: Frontend Hotel Service](./phase-10-frontend-service.md)
**Status:** COMPLETED

---

## Tasks

## Testing Standards (Mandatory)

- Follow `.planning/codebase/TESTING.md` for frontend unit/component/e2e conventions.
- Minimum: practical unit tests for `HotelApiClient` and stores.
- Preferred: component-level checks for store-driven states.
- Regression is not acceptable: search/page state transitions and contract mapping must remain covered.
- No trivial tests; verify loading/error/retry/package-aware behavior.

### Task 10.1: Sync CMS types to frontend
**Status:** ✅ COMPLETED
**Command:** `cd frontend && pnpm sync-cms-types`

**Note:** Run after Phase 9.5 completes to get expanded types.

### Task 10.2: Create shared hotel types
**Status:** ✅ COMPLETED
**File:** `frontend/src/lib/types/hotels.ts`

**Contents:**
- Request types: `HotelSearchRequest`, `HotelPageRequest`, `GuestRoom`
- Response types: `HotelSearchResponse`, `HotelPageResponse`
- Entity types: `HotelSearchCard`, `HotelStatic`, `HotelRate`, `RoomRate`
- Supporting types: `ReviewSummary`, `HotelReview`, `PoiItem`, `DescriptionSection`, `RoomGroupInfo`
- Store types: `StoreStatus`, `HotelSearchState`, `HotelPageState`
- UI helpers: `formatRatingLabel(rating: number): string`

**Key requirements:**
- `isPackage: boolean` on rate types
- `bookHash: string | null` for booking flow
- `residency` in request types
- `images: string[]` (array, not single)

### Task 10.3: Create HotelApiClient
**Status:** ✅ COMPLETED
**File:** `frontend/src/lib/services/hotel-api.ts`

**Methods:**
```typescript
class HotelApiClient {
  constructor(private baseUrl: string = '/api/v1/hotels')
  
  async search(params: HotelSearchRequest): Promise<HotelSearchResponse>
  async getPage(hid: string, params: HotelPageRequest): Promise<HotelPageResponse>
}
```

**Requirements:**
- POST requests with JSON body
- Error handling with typed errors
- Timeout handling (30s default)
- Retry logic for 5xx errors (1 retry)

### Task 10.4: Create hotel search store
**Status:** ✅ COMPLETED
**File:** `frontend/src/lib/stores/hotel-search.svelte.ts`

**State:**
```typescript
let status = $state<StoreStatus>('idle');
let params = $state<HotelSearchRequest | null>(null);
let results = $state<HotelSearchCard[]>([]);
let total = $state(0);
let currency = $state('RUB');
let error = $state<string | null>(null);
```

**Actions:**
- `search(params: HotelSearchRequest): Promise<void>`
- `reset(): void`
- `filterByAmenities(amenities: string[]): void` (client-side additional filter)
- `sortBy(field: 'price' | 'rating' | 'stars', order: 'asc' | 'desc'): void`

**Derived:**
- `visibleResults` - filtered/sorted results
- `isLoading` - status === 'loading'
- `hasError` - status === 'error'
- `isEmpty` - status === 'success' && results.length === 0

### Task 10.5: Create hotel page store
**Status:** ✅ COMPLETED
**File:** `frontend/src/lib/stores/hotel-page.svelte.ts`

**State:**
```typescript
let status = $state<StoreStatus>('idle');
let hid = $state<string | null>(null);
let data = $state<HotelPageData | null>(null);
let error = $state<string | null>(null);
```

**Actions:**
- `load(hid: string, params: HotelPageRequest): Promise<void>`
- `reset(): void`

**Derived:**
- `isLoading`
- `hasError`
- `isSoldOut` - data?.soldOut ?? false
- `cheapestRate` - non-package rate with lowest price
- `visibleRates` - rates filtered by isPackage policy

### Task 10.6: Unit tests for API client
**Status:** ✅ COMPLETED (7 tests)
**File:** `frontend/src/lib/services/hotel-api.spec.ts`

**Test cases:**
- [x] Successful search request/response
- [x] Successful page request/response
- [x] Network error handling
- [x] Timeout handling
- [x] 4xx error response handling
- [x] 5xx error with retry
- [x] Request body serialization

### Task 10.7: Unit tests for search store
**Status:** ✅ COMPLETED (15 tests)
**File:** `frontend/src/lib/stores/hotel-search.svelte.spec.ts`

**Test cases:**
- [x] Initial state is idle
- [x] search() transitions: idle → loading → success
- [x] search() transitions: idle → loading → error
- [x] reset() clears state
- [x] sortBy() sorts results correctly
- [x] filterByAmenities() filters correctly
- [x] Package-only hotels have null price (isPackage handling)

### Task 10.8: Unit tests for page store
**Status:** ✅ COMPLETED (11 tests)
**File:** `frontend/src/lib/stores/hotel-page.svelte.spec.ts`

**Test cases:**
- [x] Initial state is idle
- [x] load() transitions: idle → loading → success
- [x] load() transitions: idle → loading → error
- [x] reset() clears state
- [x] isSoldOut derived correctly
- [x] cheapestRate excludes package-only rates
- [x] visibleRates filters package-only correctly

---

## Summary

| Task | Status | File(s) |
|------|--------|---------|
| 10.1 | ✅ | Type sync command |
| 10.2 | ✅ | `frontend/src/lib/types/hotels.ts` |
| 10.3 | ✅ | `frontend/src/lib/services/hotel-api.ts` |
| 10.4 | ✅ | `frontend/src/lib/stores/hotel-search.svelte.ts` |
| 10.5 | ✅ | `frontend/src/lib/stores/hotel-page.svelte.ts` |
| 10.6 | ✅ | `frontend/src/lib/services/hotel-api.spec.ts` (7 tests) |
| 10.7 | ✅ | `frontend/src/lib/stores/hotel-search.svelte.spec.ts` (15 tests) |
| 10.8 | ✅ | `frontend/src/lib/stores/hotel-page.svelte.spec.ts` (11 tests) |

**Phase 10 Progress:** 8/8 tasks — COMPLETED (33 total tests, all passing)

### Implementation Notes

- **Branch:** `phase-10-frontend-service` (from `dev`)
- **Commit:** `be4b640`
- **Constructor enhancement:** `HotelApiClient` constructor accepts optional `options?: { timeout?: number; maxRetries?: number }` for testability (spec had only `baseUrl`)
- **Hotel types re-exported** from `src/lib/types/index.ts` for barrel import consistency
- **Store pattern:** Factory functions (`createHotelSearchStore`, `createHotelPageStore`) with dependency injection, matching the existing `createAutocomplete()` pattern from `autocomplete.svelte.ts`
