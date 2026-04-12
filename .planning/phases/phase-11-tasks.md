# Phase 11 Tasks: Frontend Hotel Search Page

**Phase:** [Phase 11: Frontend Hotel Search Page](./phase-11-search-page.md)
**Status:** COMPLETED

---

## Tasks

## Testing Standards (Mandatory)

- Follow `.planning/codebase/TESTING.md` for frontend component and e2e tests.
- Minimum: unit/component tests for search UI states and wiring.
- Preferred: E2E coverage for full search journey.
- Regression is not acceptable: UX flow and URL-sync contract must be protected.
- No trivial tests; verify user-visible behavior and policy rendering.

### Task 11.1: Create +page.server.ts
**Status:** ✅ DONE
**File:** `frontend/src/routes/hotels/search/+page.server.ts`
**Also created:** `frontend/src/routes/api/v1/hotels/search/+server.ts`, `frontend/src/routes/api/v1/hotels/[hid]/+server.ts`

**Description:**
Server-side load function. Validates URL params (city, cityCode, checkin, checkout, adults, children) and passes them to the page as `searchParams`. No SSR data fetching due to ETG latency (3-8s). API proxy routes forward requests to CMS.

**Implementation:**
- `+page.server.ts`: Parses and validates URL params, returns `{ searchParams }` object
- Search proxy: GET/POST handler → `CMS_URL/api/v1/hotels/search`
- Detail proxy: GET handler → `CMS_URL/api/v1/hotels/[hid]/page`

### Task 11.2: Create CityAutocomplete component
**Status:** ✅ DONE
**File:** `frontend/src/lib/components/Hotels/CityAutocomplete.svelte`

**Props:**
- `value: string` - current input value
- `onSelect: (city: City) => void` - callback when city selected

**Features:**
- Debounced search (300ms)
- Shows city name + country
- Keyboard navigation
- Loading state
- No results state

**API:** Uses existing Cities collection search endpoint

### Task 11.3: Wire search form to store
**Status:** ✅ DONE
**File:** `frontend/src/routes/hotels/search/+page.svelte`

**Changes:**
- Import `hotelSearchStore` from Phase 10
- Form submit calls `hotelSearchStore.search(params)`
- Display loading state from store
- Display error state from store

### Task 11.4: Adapt HotelSearchResultCard for real data
**Status:** ✅ DONE
**File:** `frontend/src/lib/components/Hotels/HotelSearchResultCard.svelte`

**Changes:**
- Accept `HotelSearchCard` type instead of placeholder type
- Remove `roomType`, `bedType`, `mealPolicy`, `cancellationPolicy`, `paymentPolicy` display
- Show "от X₽ за ночь" for price
- Add "Смотреть номера" button linking to detail page
- Handle `isPackage=true`: show "Цена по запросу" instead of price
- Use `hotel.images[]` for carousel
- Handle empty images gracefully (show placeholder)

### Task 11.5: Wire HotelSearchFilters to store
**Status:** ✅ DONE
**File:** `frontend/src/lib/components/Hotels/HotelSearchFilters.svelte` (not modified — wired via callback props from +page.svelte)
**Also modified:** `frontend/src/lib/stores/hotel-search.svelte.ts` (added filterByStars, filterByPriceRange, filterByKind)

**Changes:**
- Amenity filter: triggers new search with `amenities` param
- Star filter: calls `store.filterByStars()`
- Price filter: calls `store.filterByPriceRange()`
- Property type filter: calls `store.filterByKind()`
- Sort: calls `store.sortBy()`

### Task 11.6: Wire results list to store
**Status:** ✅ DONE
**File:** `frontend/src/routes/hotels/search/+page.svelte`

**Changes:**
- Use `$hotelSearchStore.visibleResults` for rendering
- Show loading skeleton during search
- Show empty state when no results
- Show error state with retry button

### Task 11.7: Add loading and error states
**Status:** ✅ DONE
**File:** `frontend/src/routes/hotels/search/+page.svelte`

**States:**
- Loading: skeleton cards
- Error: error message + retry button
- Empty: "Отели не найдены" message with suggestions
- No search yet: prompt to fill form

### Task 11.8: Implement URL params sync
**Status:** ✅ DONE
**File:** `frontend/src/routes/hotels/search/+page.svelte`

**Features:**
- Update URL on search (pushState)
- Parse URL on page load
- Restore form state from URL
- Support params: `city`, `checkin`, `checkout`, `adults`, `children`, `amenities`, `sort`

### Task 11.9: Adapt HotelCard for images array
**Status:** ✅ DONE (verified — no changes needed)
**File:** `frontend/src/lib/components/Hotels/HotelCard.svelte`

**Notes:** HotelCard already accepts `images: string[]` and handles empty arrays. HotelSearchResultCard derives images from `card.hotel?.images` with fallback to `primaryPhoto`.

**Changes:**
- Accept `images: string[]` instead of single image
- Carousel works with array
- Handle empty array (show placeholder)
- Lazy load images beyond first

### Task 11.10: Add package-only rate rendering
**Status:** ✅ DONE (verified — already implemented)
**Files:** 
- `frontend/src/lib/components/Hotels/HotelSearchResultCard.svelte`
- `frontend/src/lib/components/Hotels/HotelCard.svelte`

**Notes:** HotelSearchResultCard shows "Цена по запросу" when `isPackage=true` or `price===null`. Store's `computeVisibleResults` keeps package-rate hotels visible during price filtering by returning `true` for null prices.

**Implementation:**
```svelte
{#if rate.isPackage}
  <span class="text-muted">Цена по запросу</span>
{:else if rate.price !== null}
  <span>от {formatPrice(rate.price)} ₽</span>
{/if}
```

### Task 11.11: E2E test
**Status:** ✅ DONE
**File:** `frontend/e2e/hotel-search.spec.ts`

**Test cases (15 tests):**
- [x] Auto-search when URL has complete params → results appear
- [x] Loading state shows during search (skeleton + .animate-pulse)
- [x] Error state shows on API error (500) with retry button
- [x] Empty state shows when no results
- [x] URL updates on search
- [x] Page reload restores search from URL and re-searches
- [x] Autocomplete shows city suggestions with IATA codes
- [x] Sort dropdown changes result order
- [x] View tabs filter results (Все/Апартаменты)
- [x] Pagination — "Показать ещё" loads more results
- [x] Hotel card links to detail page (/hotels/[hid])
- [x] Manual city select + search button triggers search
- [x] Idle state when no search params
- [x] Card details visible (name, address, price)
- [x] Sort button visible after search

### Task 11.12: Unit/component tests
**Status:** ✅ DONE
**Files:**
- `frontend/src/lib/stores/hotel-search.svelte.spec.ts` — 36 tests (15 existing + 21 new filter/sort tests)
- `frontend/src/lib/components/Hotels/CityAutocomplete.svelte.spec.ts` — 11 tests
- `frontend/src/lib/components/Hotels/HotelSearchResultCard.svelte.spec.ts` — 13 tests

**Test cases:**
- [x] Store: filterByStars (single, multiple, clear, 0-star)
- [x] Store: filterByPriceRange (min, max, range, package passthrough, clear)
- [x] Store: filterByKind (single, multiple, clear)
- [x] Store: sortBy stars (asc, desc, getters)
- [x] Store: combined filters
- [x] Store: reset + new search clears filters
- [x] Card: renders hotel name, address, formatted price
- [x] Card: package-only price hiding ("Цена по запросу")
- [x] Card: star icons, amenity chips, +N count
- [x] Card: carousel, rating badge, CTA text
- [x] Autocomplete: keyboard navigation (ArrowDown/Up, Enter, Escape)
- [x] Autocomplete: city selection callback
- [x] Autocomplete: debounce, empty state, min length

---

## Summary

| Task | Status | File(s) |
|------|--------|---------|
| 11.1 | ✅ | `+page.server.ts`, API proxy routes |
| 11.2 | ✅ | `CityAutocomplete.svelte` |
| 11.3 | ✅ | `+page.svelte` (form wiring) |
| 11.4 | ✅ | `HotelSearchResultCard.svelte` (adapted) |
| 11.5 | ✅ | `+page.svelte` (filter wiring) + store extension |
| 11.6 | ✅ | `+page.svelte` (results wiring) |
| 11.7 | ✅ | `+page.svelte` (states) |
| 11.8 | ✅ | `+page.svelte` (URL sync) |
| 11.9 | ✅ | `HotelCard.svelte` (verified) |
| 11.10 | ✅ | Cards (verified) |
| 11.11 | ✅ | `hotel-search.spec.ts` (15 E2E tests) |
| 11.12 | ✅ | Store (36) + Card (13) + Autocomplete (11) = 60 tests |

**Phase 11 Progress:** 12/12 tasks ✅
