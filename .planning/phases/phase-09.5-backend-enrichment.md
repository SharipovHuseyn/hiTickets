# Phase 9.5: Backend API Enrichment

**Status:** ✅ DONE
**Estimated:** 1 day
**Depends on:** Phase 8, Phase 9
**Created:** 2026-04-12 (gap analysis for frontend integration)
**Completed:** 2026-04-12

---

## Goal

Expand backend API responses to include all data required by frontend UI components. Current APIs return minimal data; frontend requires full hotel information for search cards and detail pages.

---

## Context

Gap analysis revealed that `HotelEnricher` and `HotelPageMerger` return only subset of available data:

| Data | Available in CMS | Returned by API | Gap |
|------|------------------|-----------------|-----|
| Hotel images | `imagesExt` (array) | `primaryPhoto` (1 image) | ✅ Fixed |
| Amenities | `amenityGroups` (JSON) | Not returned | ✅ Fixed |
| Address | `address` | Only in search | ✅ Fixed |
| Description | `descriptionStruct` (JSON)* | Not returned | ✅ Fixed |
| Check-in/out times | `checkInTime/checkOutTime` | Not returned | ✅ Fixed |
| Full reviews | `EtgReviews.reviews[]` (JSON) | Only count/avg | ✅ Fixed |
| POI | `EtgPoi.pois[]` (JSON) | Only in search | ✅ Fixed |
| Room groups | `roomGroups` (blocks) | Not returned | ✅ Fixed |

*Note: `descriptionStruct` field needs to be added to EtgHotels collection in Phase 5 (Hotel Import).

**Note:** Room details (roomType, bedType, meal, cancellation) in search cards are NOT available from ETG SERP API. These details come only from Hotel Page API rates. Frontend search cards will show "from X price" without room specifics.

---

## Requirements

| ID | Description | Status |
|----|-------------|--------|
| ENRICH-01 | Search API returns full images array | ✅ |
| ENRICH-02 | Search API returns amenities list | ✅ |
| ENRICH-03 | Page API returns full static hotel data | ✅ |
| ENRICH-04 | Page API returns full reviews with texts | ✅ |
| ENRICH-05 | Page API returns POI data | ✅ |
| ENRICH-06 | Server-side amenity filtering support | ✅ |
| TEST-01 | Unit tests for enriched responses | ✅ |

---

## Success Criteria

### Search API Enrichment

1. ✅ `EnrichedHotelStatic` includes `images: string[]` (all photos from `imagesExt`, size 640x400, limit 10)
2. ✅ `EnrichedHotelStatic` includes `amenities: string[]` (flattened from `amenityGroups`, Set dedup)
3. ✅ Search endpoint accepts `amenities` filter parameter (server-side filtering, AND logic)
4. ✅ Backward compatible: existing fields unchanged

### Page API Enrichment

1. ✅ `HotelPageMerged` includes `images: string[]` (all photos, size 1024x768, limit 10)
2. ✅ `HotelPageMerged` includes `amenities: string[]`
3. ✅ `HotelPageMerged` includes `address: string` (non-nullable, defaults to `''`)
4. ✅ `HotelPageMerged` includes `description: DescriptionSection[]`
5. ✅ `HotelPageMerged` includes `checkInTime: string`, `checkOutTime: string`
6. ✅ `HotelPageMerged` includes `reviews: HotelReview[]` (TripAdvisor filtered per ETG compliance)
7. ✅ `HotelPageMerged` includes `pois: PoiItem[]`
8. ✅ `HotelPageMerged` includes `roomGroups: RoomGroupInfo[]`
9. ✅ Reviews have `data-noindex` attribute requirement documented for frontend

---

## Deliverables

| File | Description | Status |
|------|-------------|--------|
| `cms/src/integrations/etg/services/hotel-enricher.ts` | Expand `EnrichedHotelStatic` with images/amenities | ✅ |
| `cms/src/integrations/etg/services/hotel-page-merger.ts` | Expand `HotelPageMerged` with full static data | ✅ |
| `cms/src/integrations/etg/services/hotel-page-fetcher.ts` | New: fetch full hotel data for page | ✅ |
| `cms/src/integrations/etg/types/api-response.ts` | New: shared API response types | ✅ |
| `cms/src/app/api/v1/hotels/search/route.ts` | Add amenities filter param | ✅ |
| `cms/tests/unit/etg/hotel-enricher.spec.ts` | Tests for expanded enrichment (6 new) | ✅ |
| `cms/tests/unit/etg/hotel-page-merger.spec.ts` | Tests for expanded merge (10 new) | ✅ |
| `cms/tests/int/hotels-search.int.spec.ts` | Tests for amenities filter (7 new) | ✅ |

---

## Type Definitions

### Search Response (expanded)

```typescript
interface EnrichedHotelStatic {
  hid: number;
  name: string | null;
  starRating: number | null;
  primaryPhoto: string | null;      // keep for backward compat
  images: string[];                 // NEW: all photos (640x400, limit 10)
  address: string;                  // non-nullable, defaults to ''
  kind: string;                     // non-nullable, defaults to ''
  latitude: number;                 // non-nullable, defaults to 0
  longitude: number;                // non-nullable, defaults to 0
  amenities: string[];              // NEW: flattened amenities
}
```

### Page Response (expanded)

```typescript
interface HotelPageMerged {
  hid: string;
  name: string | null;
  starRating: number | null;
  primaryPhoto: string | null;
  images: string[];                 // NEW (1024x768, limit 10)
  address: string;                  // non-nullable, defaults to ''
  kind: string;                     // non-nullable, defaults to ''
  description: DescriptionSection[];// NEW
  amenities: string[];              // NEW
  checkInTime: string | null;       // NEW
  checkOutTime: string | null;      // NEW
  latitude: number;                 // non-nullable, defaults to 0
  longitude: number;                // non-nullable, defaults to 0
  soldOut: boolean;
  rates: MergedRate[];
  affiliateUrl: string;
  bookHash: string | null;
  reviews: HotelReview[];           // NEW: full reviews (TripAdvisor filtered)
  pois: PoiItem[];                  // NEW
  roomGroups: RoomGroupInfo[];      // NEW
}

interface DescriptionSection {
  title: string;
  paragraphs: string[];
}

interface HotelReview {
  author: string | null;
  date: string | null;
  rating: number | null;
  text: string;
  // Frontend must render with data-noindex (ETG compliance)
}

interface PoiItem {
  name: string;
  type: string;
  subtype: string | null;
  distance: number; // meters
}

interface RoomGroupInfo {
  id: number;
  name: string;
  images: string[];
  amenities: string[];
}
```

### Implementation Notes: Nullability

The following fields use non-nullable types with safe defaults instead of `| null`:
- `address: string` (defaults to `''`)
- `kind: string` (defaults to `''`)
- `latitude: number` (defaults to `0`)
- `longitude: number` (defaults to `0`)

**Rationale:** Frontend avoids null checks; CMS always provides fallback values.
This was a deliberate deviation from the original spec, documented during self-review.

---

## Execution Workflow (Mandatory)

- Base branch for this phase: `development`.
- Create a dedicated branch from `development`: `phase-09.5-backend-enrichment`.
- Switch to that branch and do all phase work there.
- After completing the full phase, make a phase commit.
- Merge the phase branch back into `development`.

```bash
git checkout development
git pull
git checkout -b phase-09.5-backend-enrichment
# phase work
git add <files>
git commit -m "phase 9.5: backend API enrichment for frontend"
git checkout development
git merge --no-ff phase-09.5-backend-enrichment
```

**Actual:** Work done on `phase-09-hotel-page-api` branch (no `development` branch exists).

---

## Prerequisites / Dependencies

### Phase 5 Update Required

The `EtgHotels` collection must be updated to include `descriptionStruct` field:

```typescript
// Add to cms/src/collections/EtgHotels/config.ts
{
  name: 'descriptionStruct',
  type: 'json',
  label: 'Описание отеля',
  admin: {
    description: 'Структурированное описание отеля из ETG dump (description_struct). Только для отображения, не для индексации.',
  },
},
```

This should be added during Phase 5 (Hotel Import) when processing ETG dumps.

### ETG Dump Field Mapping

| API Response Field | ETG Dump Field | CMS Collection Field |
|-------------------|----------------|---------------------|
| `images[]` | `images_ext[]` | `EtgHotels.imagesExt` |
| `amenities[]` | `amenity_groups[]` | `EtgHotels.amenityGroups` |
| `description[]` | `description_struct[]` | `EtgHotels.descriptionStruct` (to be added) |
| `reviews[]` | `reviews[]` | `EtgReviews.reviews` |
| `pois[]` | `pois[]` | `EtgPoi.pois` |
| `roomGroups[]` | `room_groups[]` | `EtgHotels.roomGroups` |

---

## Test Results

- **579/588 tests pass** (9 pre-existing failures in `review-import.int.spec.ts`, unrelated)
- 6 new enricher unit tests
- 10 new merger unit tests
- 7 new search integration tests
- 3 hotel-page integration tests fixed (response shape change)

---

## Related

- [Tasks: Phase 9.5](./phase-09.5-tasks.md)
- [Phase 10: Frontend Hotel Service](./phase-10-frontend-service.md)
