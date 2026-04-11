# Phase 11 Tasks: Frontend Hotel Search Page

**Phase:** [Phase 11: Frontend Hotel Search Page](./phase-11-search-page.md)
**Status:** NOT STARTED

---

## Tasks

## Testing Standards (Mandatory)

- Follow `.planning/codebase/TESTING.md` for frontend component and e2e tests.
- Minimum: unit/component tests for search UI states and wiring.
- Preferred: E2E coverage for full search journey.
- Regression is not acceptable: UX flow and URL-sync contract must be protected.
- No trivial tests; verify user-visible behavior and policy rendering.

### Task 11.1: Create +page.server.ts
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/routes/hotels/search/+page.server.ts`

**Description:**
Server-side load function for SSR. Parses URL params and performs initial search if params present.

**Implementation:**
```typescript
export const load: PageServerLoad = async ({ url, fetch }) => {
  const cityCode = url.searchParams.get('city');
  const checkin = url.searchParams.get('checkin');
  const checkout = url.searchParams.get('checkout');
  const adults = url.searchParams.get('adults');
  
  // If all required params present, fetch initial results
  if (cityCode && checkin && checkout && adults) {
    // Call CMS API
  }
  
  return { initialResults: null, initialParams: null };
};
```

### Task 11.2: Create CityAutocomplete component
**Status:** ⬜ NOT STARTED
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
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/routes/hotels/search/+page.svelte`

**Changes:**
- Import `hotelSearchStore` from Phase 10
- Form submit calls `hotelSearchStore.search(params)`
- Display loading state from store
- Display error state from store

### Task 11.4: Adapt HotelSearchResultCard for real data
**Status:** ⬜ NOT STARTED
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
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/lib/components/Hotels/HotelSearchFilters.svelte`

**Changes:**
- Amenity filter: triggers new search with `amenities` param
- Star filter: calls `store.filterByStars()`
- Price filter: calls `store.filterByPriceRange()`
- Property type filter: calls `store.filterByKind()`
- Sort: calls `store.sortBy()`

### Task 11.6: Wire results list to store
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/routes/hotels/search/+page.svelte`

**Changes:**
- Use `$hotelSearchStore.visibleResults` for rendering
- Show loading skeleton during search
- Show empty state when no results
- Show error state with retry button

### Task 11.7: Add loading and error states
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/routes/hotels/search/+page.svelte`

**States:**
- Loading: skeleton cards
- Error: error message + retry button
- Empty: "Отели не найдены" message with suggestions
- No search yet: prompt to fill form

### Task 11.8: Implement URL params sync
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/routes/hotels/search/+page.svelte`

**Features:**
- Update URL on search (pushState)
- Parse URL on page load
- Restore form state from URL
- Support params: `city`, `checkin`, `checkout`, `adults`, `children`, `amenities`, `sort`

### Task 11.9: Adapt HotelCard for images array
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/lib/components/Hotels/HotelCard.svelte`

**Changes:**
- Accept `images: string[]` instead of single image
- Carousel works with array
- Handle empty array (show placeholder)
- Lazy load images beyond first

### Task 11.10: Add package-only rate rendering
**Status:** ⬜ NOT STARTED
**Files:** 
- `frontend/src/lib/components/Hotels/HotelSearchResultCard.svelte`
- `frontend/src/lib/components/Hotels/HotelCard.svelte`

**Implementation:**
```svelte
{#if rate.isPackage}
  <span class="text-muted">Цена по запросу</span>
{:else if rate.price !== null}
  <span>от {formatPrice(rate.price)} ₽</span>
{/if}
```

### Task 11.11: E2E test
**Status:** ⬜ NOT STARTED
**File:** `frontend/e2e/hotels-search.spec.ts`

**Test cases:**
- [ ] Fill form and submit → results appear
- [ ] Loading state shows during search
- [ ] Error state shows on API error
- [ ] Empty state shows when no results
- [ ] URL updates on search
- [ ] Page reload restores search from URL
- [ ] Filter by amenities works
- [ ] Sort by price works
- [ ] Click on hotel card navigates to detail

### Task 11.12: Unit/component tests
**Status:** ⬜ NOT STARTED
**Files:**
- `frontend/src/routes/hotels/search/+page.svelte.spec.ts`
- `frontend/src/lib/components/Hotels/CityAutocomplete.svelte.spec.ts`
- `frontend/src/lib/components/Hotels/HotelSearchResultCard.svelte.spec.ts`

**Test cases:**
- [ ] Form validation
- [ ] Store binding
- [ ] Package-only price hiding
- [ ] Autocomplete keyboard navigation
- [ ] Autocomplete selection
- [ ] Card renders with real data structure

---

## Summary

| Task | Status | File(s) |
|------|--------|---------|
| 11.1 | ⬜ | `+page.server.ts` |
| 11.2 | ⬜ | `CityAutocomplete.svelte` |
| 11.3 | ⬜ | `+page.svelte` (form wiring) |
| 11.4 | ⬜ | `HotelSearchResultCard.svelte` (adapt) |
| 11.5 | ⬜ | `HotelSearchFilters.svelte` (wire) |
| 11.6 | ⬜ | `+page.svelte` (results wiring) |
| 11.7 | ⬜ | `+page.svelte` (states) |
| 11.8 | ⬜ | `+page.svelte` (URL sync) |
| 11.9 | ⬜ | `HotelCard.svelte` (images) |
| 11.10 | ⬜ | Cards (package-only) |
| 11.11 | ⬜ | `hotels-search.spec.ts` (E2E) |
| 11.12 | ⬜ | Component tests |

**Phase 11 Progress:** 0/12 tasks
