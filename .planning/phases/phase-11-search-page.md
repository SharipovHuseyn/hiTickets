# Phase 11: Frontend Hotel Search Page

**Status:** NOT STARTED
**Estimated:** 2 days
**Depends on:** Phase 10

---

## Goal

`/hotels/search` page wired to live CMS data with full UI functionality.

---

## Context

UI components are already implemented with placeholder data. This phase wires them to real API through the service layer created in Phase 10.

**Key adaptations:**
- Search cards show "from X₽" — room details (type, bed, meal) NOT available in search API
- Room details shown only on hotel detail page (Phase 12)
- Image carousel uses `images[]` array from API (not single `primaryPhoto`)
- Amenity filters work via server-side filtering (Phase 9.5)
- Package-only rates (`isPackage=true`) must hide price in UI

---

## Requirements

| ID | Description |
|----|-------------|
| FRONT-02 | Search page wiring to store |
| FRONT-03 | Search results rendering with real data |
| FRONT-04 | City autocomplete component |
| FRONT-05 | URL params sync for shareable URLs |
| TEST-01 | Search UX tests with non-regression guarantees |

---

## Success Criteria

1. Search form: city autocomplete, date picker, guests selector
2. Form submission calls `hotelSearchStore.search()`
3. Results rendered using `HotelSearchResultCard` with real data
4. Loading/error/empty states display correctly
5. URL params sync (shareable URLs): `?city=MOW&checkin=2026-05-01&checkout=2026-05-03&adults=2`
6. Image carousel in cards uses `hotel.images[]` array
7. Amenity filters call API with `amenities` param (server-side)
8. Sorting works client-side via store
9. Package-only rates (`isPackage=true`) render without price (show "Цена по запросу" or similar)
10. Map placeholder remains (map integration deferred)
11. Unit/component tests cover form-state transitions, validation, and rendering policies
12. E2E test validates critical user flow and protects against regressions

---

## UI Adaptations Required

### HotelSearchResultCard changes

Current placeholder shows: `roomType`, `bedType`, `mealPolicy`, `cancellationPolicy`, `paymentPolicy`

**Problem:** ETG SERP API does not return room details — only price of cheapest rate.

**Solution:** Adapt card to show:
- Hotel info (name, stars, address, images, amenities, rating)
- "от X₽ за ночь" (minimum price)
- Remove or hide room-specific fields in search results
- Add "Подробнее" button to view room options on detail page

### HotelSearchFilters changes

- Amenity filters: pass to API via `amenities` param
- Star filter: client-side filter on results
- Price filter: client-side filter on results
- Property type filter: client-side filter by `hotel.kind`

### HotelCard changes

- Use `hotel.images[]` for carousel (not single image)
- Handle empty images array gracefully

---

## Deliverables

| File | Description |
|------|-------------|
| `frontend/src/routes/hotels/search/+page.server.ts` | Server load (SSR initial state) |
| `frontend/src/routes/hotels/search/+page.svelte` | Wire to store (adapt existing) |
| `frontend/src/lib/components/Hotels/CityAutocomplete.svelte` | City search autocomplete |
| `frontend/src/lib/components/Hotels/HotelSearchResultCard.svelte` | Adapt for real data |
| `frontend/src/lib/components/Hotels/HotelSearchFilters.svelte` | Wire to store |
| `frontend/src/lib/components/Hotels/HotelCard.svelte` | Adapt images array |
| `frontend/e2e/hotels-search.spec.ts` | E2E test |
| `frontend/src/routes/hotels/search/+page.svelte.spec.ts` | Page component tests |
| `frontend/src/lib/components/Hotels/CityAutocomplete.svelte.spec.ts` | Autocomplete tests |

---

## Execution Workflow (Mandatory)

- Base branch for this phase: `development`.
- Create a dedicated branch from `development`: `phase-11-search-page`.
- Switch to that branch and do all phase work there.
- After completing the full phase, make a phase commit.
- Merge the phase branch back into `development`.

```bash
git checkout development
git pull
git checkout -b phase-11-search-page
# phase work
git add <files>
git commit -m "phase 11: frontend hotel search page"
git checkout development
git merge --no-ff phase-11-search-page
```

---

## Related

- [Tasks: Phase 11](./phase-11-tasks.md)
- [Phase 10: Frontend Hotel Service](./phase-10-frontend-service.md)
