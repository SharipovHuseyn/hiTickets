# Phase 9.5 Tasks: Backend API Enrichment

**Phase:** [Phase 9.5: Backend API Enrichment](./phase-09.5-backend-enrichment.md)
**Status:** ✅ DONE

---

## Tasks

### Task 9.5.1: Expand EnrichedHotelStatic type
**Status:** ✅ DONE
**File:** `cms/src/integrations/etg/services/hotel-enricher.ts`

**Changes:**
- Add `images: string[]` field
- Add `amenities: string[]` field
- Keep `primaryPhoto` for backward compatibility

### Task 9.5.2: Update fetchStaticData to include images
**Status:** ✅ DONE
**File:** `cms/src/integrations/etg/services/hotel-enricher.ts`

**Changes:**
- Fetch `imagesExt` from EtgHotels
- Transform to array of URLs with size 640x400
- Limit to 10 images per hotel in search (performance)
- Helper: `resolveImageUrls(imagesExt, size, limit)`

### Task 9.5.3: Update fetchStaticData to include amenities
**Status:** ✅ DONE
**File:** `cms/src/integrations/etg/services/hotel-enricher.ts`

**Changes:**
- Fetch `amenityGroups` from EtgHotels
- Flatten to single array of amenity strings
- Remove duplicates via Set
- Helper: `flattenAmenities(amenityGroups)`

### Task 9.5.4: Add amenities filter to search route
**Status:** ✅ DONE
**File:** `cms/src/app/api/v1/hotels/search/route.ts`

**Changes:**
- Accept `amenities?: string[]` in request body
- Filter enriched results by amenities (server-side, post-enrichment)
- AND logic: hotel must have ALL specified amenities

### Task 9.5.5: Create HotelPageFetcher service
**Status:** ✅ DONE
**File:** `cms/src/integrations/etg/services/hotel-page-fetcher.ts` (NEW, 219 lines)

**Description:**
New service to fetch full hotel data for detail page from CMS collections.

**Returns:**
- Full hotel static data (name, address, images 1024x768, amenities, description, times)
- Full reviews array with texts (TripAdvisor filtered per ETG compliance)
- POI array
- Room groups with amenities
- Parallel fetch: hotel + reviews + POI via `Promise.allSettled`

### Task 9.5.6: Expand HotelPageMerged type
**Status:** ✅ DONE
**File:** `cms/src/integrations/etg/services/hotel-page-merger.ts`

**Changes:**
- Added 4 domain types: `DescriptionSection`, `HotelReview`, `PoiItem`, `RoomGroupInfo`
- Expanded `CmsHotelStatic` to 17 fields
- Expanded `HotelPageMerged` to 20 fields (12 new pass-through fields)
- Merge function passes through all new fields from `CmsHotelStatic`

### Task 9.5.7: Update hotel page route to use expanded merger
**Status:** ✅ DONE
**File:** `cms/src/app/api/v1/hotels/[hid]/page/route.ts`

**Changes:**
- Inject HotelPageFetcher
- Pass full data to merger
- Return expanded response as `data: merged` (flat, not nested under `data.hotel`)
- Route reduced from 196→150 lines

### Task 9.5.8: Create shared API response types
**Status:** ✅ DONE
**File:** `cms/src/integrations/etg/types/api-response.ts` (NEW, 46 lines)

**Contents:**
- `HotelSearchMeta`, `HotelSearchResponse`
- `HotelPageMeta`, `HotelPageResponse`
- `ApiErrorResponse`
- All properly exported via barrel `index.ts`

### Task 9.5.9: Unit tests for expanded enricher
**Status:** ✅ DONE
**File:** `cms/tests/unit/etg/hotel-enricher.spec.ts`

**Acceptance Criteria:**
- [x] Test images array extraction from imagesExt
- [x] Test amenities flattening from amenityGroups
- [x] Test handling of missing/null imagesExt
- [x] Test handling of missing/null amenityGroups
- [x] Test empty imagesExt array
- [x] Test empty amenityGroups array

### Task 9.5.10: Unit tests for expanded merger
**Status:** ✅ DONE
**File:** `cms/tests/unit/etg/hotel-page-merger.spec.ts`

**Acceptance Criteria:**
- [x] Test all 12 new pass-through fields
- [x] Test reviews array inclusion
- [x] Test POI inclusion
- [x] Test room groups inclusion
- [x] Test handling of missing optional fields
- [x] Factory updated with new fields

### Task 9.5.11: Integration test for amenities filter
**Status:** ✅ DONE
**File:** `cms/tests/int/hotels-search.int.spec.ts`

**Acceptance Criteria:**
- [x] Test filtering by single amenity
- [x] Test filtering by multiple amenities (AND logic)
- [x] Test empty result when no hotels match
- [x] Test no filter returns all hotels
- [x] Test empty amenities array returns all hotels
- [x] Test case sensitivity
- [x] Test partial match not counted

---

## Summary

| Task | Status | File(s) |
|------|--------|---------|
| 9.5.1 | ✅ | `hotel-enricher.ts` (types) |
| 9.5.2 | ✅ | `hotel-enricher.ts` (images) |
| 9.5.3 | ✅ | `hotel-enricher.ts` (amenities) |
| 9.5.4 | ✅ | `search/route.ts` (filter) |
| 9.5.5 | ✅ | `hotel-page-fetcher.ts` (new) |
| 9.5.6 | ✅ | `hotel-page-merger.ts` (expand) |
| 9.5.7 | ✅ | `[hid]/page/route.ts` |
| 9.5.8 | ✅ | `types/api-response.ts` (new) |
| 9.5.9 | ✅ | `hotel-enricher.spec.ts` |
| 9.5.10 | ✅ | `hotel-page-merger.spec.ts` |
| 9.5.11 | ✅ | `hotels-search.int.spec.ts` |

**Phase 9.5 Progress:** 11/11 tasks ✅

---

## Self-Review Notes

### Nullability Decision
Spec originally defined `address`, `kind`, `latitude`, `longitude` as `string | null` / `number | null`.
Implementation uses non-nullable defaults (`''` for strings, `0` for numbers). This is intentional:
- Frontend avoids null checks
- CMS data always has fallback values
- Spec updated to reflect this decision

### Response Shape
Hotel page API returns `data: HotelPageMerged` (flat structure), not `data.hotel.X`.
This was a deliberate simplification during implementation.

### Pre-existing Test Failures
9 tests in `review-import.int.spec.ts` fail — these pre-date Phase 9.5 and are unrelated.
