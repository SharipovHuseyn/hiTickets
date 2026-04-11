# Phase 8 Review: Hotel Search API Route

**Review Date:** 2026-04-11
**Reviewer:** OpenCode
**Version:** v1
**Phase Status:** NOT STARTED (per tracker), PARTIALLY IMPLEMENTED (actual)

---

## Executive Summary

Phase 8 plan requires **significant revision** before execution. Audit revealed:

1. **~40% of work already done** — search route, cache headers, provider methods, integration tests exist
2. **Critical ETG API misalignment** — sort endpoint/types are fictional, by-ids uses deprecated params
3. **Plan restructured** — sort removed (client-side), OpenAPI deferred, tasks reordered by priority

**Overall Verdict: PLAN REVISION REQUIRED — updated spec and tasks provided**

---

## 1. Pre-Audit: What Already Exists

### Implemented Components

| Component | File | Completeness | Notes |
|-----------|------|-------------|-------|
| Search route | `cms/src/app/api/v1/hotels/search/route.ts` (151 lines) | ~60% | Works but GET not POST, missing params, inline enrichment |
| Cache headers | via `cachedJsonResponse(900)` | 100% | s-maxage=900, stale-while-revalidate=1800 |
| HotelProvider.searchByRegion() | `providers/hotel/index.ts` | 100% | Correct endpoint, caching |
| HotelProvider.searchByHotelIds() | `providers/hotel/index.ts` | ~80% | Correct endpoint but uses deprecated `ids: string[]` |
| HotelProvider.sortResults() | `providers/hotel/index.ts` | **WRONG** | Calls non-existent endpoint (see §2.1) |
| SERP/HP transformers | `providers/hotel/transformers.ts` | ~90% | Uses `raw.id` instead of `raw.hid` |
| Integration tests | `tests/int/hotels-search.int.spec.ts` (107 lines) | ~40% | Basic 400/200/cache; GET method, wrong collection name |
| Provider integration tests | `tests/int/etg/hotel-provider.int.spec.ts` (402 lines) | 100% | All 4 methods covered |
| EtgHotels collection | `collections/EtgHotels/config.ts` | 100% | name, starRating, imagesExt |
| EtgReviews collection | `collections/EtgReviews/config.ts` | 100% | hid, reviewCount, averageRating, reviews |
| EtgPoi collection | `collections/EtgPoi/config.ts` | 100% | hid, pois JSON |
| Package field (isPackage) | In HotelSearchResult + transformer | ~20% | Passes through, no enforcement |

### Missing Components

| Component | Expected File | Status |
|-----------|--------------|--------|
| Request validator | `etg/validators/search-validator.ts` | Does not exist; directory missing |
| HotelEnricher service | `etg/services/hotel-enricher.ts` | Does not exist; enrichment inline |
| by-ids route handler | `hotels/search/by-ids/route.ts` | Does not exist |
| sort route handler | `hotels/search/sort/route.ts` | Does not exist |
| Reviews+POI enrichment | — | Data sources exist, merge logic missing |
| OpenAPI documentation | — | Nothing exists |

---

## 2. Critical Issues Found (ETG API Alignment)

### 2.1 CRITICAL: sortResults() — Wrong Endpoint and Contract

**Severity:** Critical
**Location:** `cms/src/integrations/etg/providers/hotel/index.ts:61-74`

**Problem:** Provider calls `POST /api/b2b/v3/search/serp/region/sort/` — this endpoint **does not exist** in ETG API documentation.

**Real ETG sort endpoint:**
- URL: `POST /api/b2b/v3/search/hotelsort/`
- Params: `region_id` (int, required), `sort_type` ('b2b'|'b2c', optional), `hotels_limit` (int, optional)
- Response: `data.hotels[]` — **flat array of hotel ID strings** (no rates, no prices)

**Current code assumes:**
- Params: `sort` (price|popularity|star_rating|review_score), `sort_order` (asc|desc) — **these don't exist in ETG API**
- Response: `RawSerpResponse` (hotels with full rates) — **wrong, ETG returns only ranked IDs**

**Impact:** `SortResultsParams`, `SortType`, `SortOrder` types are fictional. The sort provider integration test may pass against mock but would fail against real ETG API.

**Resolution:** Remove sort route from Phase 8. Sorting will be done client-side on the already-fetched SERP results. The `sortResults()` provider method and related types should be removed or refactored to match the real ETG hotelsort API in a future phase if ETG-algorithm ranking is needed.

**ETG doc reference:** `.firecrawl/docs.emergingtravel.com-docs-affiliate-api-hotel-search-sort-hotels.md`

### 2.2 HIGH: SearchByHotelIdsParams uses deprecated `ids: string[]`

**Severity:** High
**Location:** `cms/src/integrations/etg/providers/hotel/types.ts` (SearchByHotelIdsParams)

**Problem:** Current type uses `ids: string[]` which is the deprecated ETG format.

**ETG docs state:**
- `ids` (String[]) — deprecated, max 300
- `hids` (Int[]) — **new format**, max 200

**Resolution:** Change to `hids: number[]`, update provider method to send `hids` in request body. Max should be 200 (matching new format limit).

**ETG doc reference:** `.firecrawl/docs.emergingtravel.com-docs-affiliate-api-hotel-search-search-by-hotel-ids.md`

### 2.3 MEDIUM: RawSerpHotel missing `hid` field

**Severity:** Medium
**Location:** `cms/src/integrations/etg/providers/hotel/types.ts` (RawSerpHotel)

**Problem:** Type only has `id: string`. ETG response returns both:
- `id: string` — deprecated (e.g., `"moevenpick_hotel_jumeirah_beach"`)
- `hid: number` — new format (e.g., `7459783`)

**Resolution:** Add `hid: number` to `RawSerpHotel`. Update transformer to use `raw.hid` instead of `raw.id`.

### 2.4 LOW: Search route uses GET instead of POST

**Severity:** Low (works, but non-standard for search with complex params)
**Location:** `cms/src/app/api/v1/hotels/search/route.ts`

**Problem:** GET with query params limits ability to pass complex guest structures (children ages, multiple rooms). POST with JSON body is standard for search APIs and matches ETG's own API pattern.

**Resolution:** Switch to POST as part of route rework.

---

## 3. Plan Decisions

Based on audit and user input:

| Decision | Chosen Option | Rationale |
|----------|--------------|-----------|
| Sort (task 8.9) | **Removed** — client-side sorting | ETG hotelsort returns only ranked IDs (no rates/prices); plan described fictional API. Frontend will sort SERP results by price/stars/rating/reviews client-side. |
| OpenAPI docs (task 8.6) | **Deferred** — separate future task | Non-blocking for frontend integration; add as explicit future phase task |
| sortResults() provider method | **Remove/mark deprecated** | Wrong endpoint, wrong types; clean up to avoid confusion |

---

## 4. Revised Task Assessment

### Tasks with Changed Status

| Original Task | Original Status | Revised Status | Action |
|--------------|----------------|----------------|--------|
| 8.1 Search route | ⬜ NOT STARTED | 🔄 REWORK | Exists but needs GET→POST, add params, extract enrichment |
| 8.2 Validator | ⬜ NOT STARTED | ⬜ NOT STARTED | Confirmed needed |
| 8.3 HotelEnricher | ⬜ NOT STARTED | ⬜ NOT STARTED | Confirmed needed; absorbs 8.10 |
| 8.4 Cache headers | ⬜ NOT STARTED | ✅ DONE | `cachedJsonResponse(900)` fully implemented |
| 8.5 Integration tests | ⬜ NOT STARTED | 🔄 REWORK | Exists but needs POST update, add by-ids tests |
| 8.6 OpenAPI docs | ⬜ NOT STARTED | ⏭️ DEFERRED | Moved to future phase |
| 8.7 Package policy | ⬜ NOT STARTED | ⬜ NOT STARTED | Confirmed needed |
| 8.8 by-ids route | ⬜ NOT STARTED | ⬜ NOT STARTED | Confirmed; fix provider to use hids |
| 8.9 Sort route | ⬜ NOT STARTED | ❌ REMOVED | ETG API mismatch; client-side sort |
| 8.10 Reviews+POI enrichment | ⬜ NOT STARTED | 🔀 MERGED into 8.3 | HotelEnricher includes reviews+POI from start |

### Additional Tasks Identified

| New Task | Description |
|----------|-------------|
| 8.0 Fix provider types | Fix RawSerpHotel (add hid), SearchByHotelIdsParams (ids→hids), remove SortResultsParams/SortType/SortOrder |
| — | Remove/deprecate sortResults() provider method |

---

## 5. Revised Phase 8 Summary

**Before:** 10 tasks, 0/10 complete
**After:** 8 tasks (1 done, 1 new prerequisite, 2 merged, 1 removed, 1 deferred)

| # | Task | Priority | Status |
|---|------|----------|--------|
| 8.0 | Fix provider types + remove sort method | P0 (prerequisite) | ⬜ NOT STARTED |
| 8.1 | Rework search route (GET→POST, full params) | P0 | 🔄 REWORK |
| 8.2 | Create request validator | P0 | ⬜ NOT STARTED |
| 8.3 | Create HotelEnricher (static + reviews + POI) | P1 | ⬜ NOT STARTED |
| 8.4 | Cache headers | — | ✅ DONE |
| 8.5 | Integration tests (search + by-ids) | P1 | 🔄 REWORK |
| 8.7 | Package policy enforcement | P1 | ⬜ NOT STARTED |
| 8.8 | Create by-ids route | P1 | ⬜ NOT STARTED |

**Effective remaining work:** 7 tasks (1 done, 7 to implement)
**Estimated effort:** 1.5–2 days (increased from original 1 day due to rework)

---

## 6. ETG API Compliance Checklist

| ETG Requirement | Plan Status | Notes |
|----------------|-------------|-------|
| Search by region (`/serp/region/`) | ✅ Covered by 8.1 | Endpoint correct in provider |
| Search by hotel IDs (`/serp/hotels/`) | ⚠️ Fix needed in 8.0 | Change ids→hids, string[]→number[] |
| `is_package` policy | ⬜ Task 8.7 | Must not show standalone price |
| `residency` param | ⬜ Task 8.1 | Currently hardcoded to 'ru' |
| Guest constraints (max 6 adults, 4 children, 9 rooms) | ⬜ Task 8.2 | Validator must enforce |
| Date constraints (checkout ≤30d, checkin ≤730d) | ⬜ Task 8.2 | Validator must enforce |
| `hid` (number) as primary identifier | ⚠️ Fix needed in 8.0 | Currently uses `id` (string, deprecated) |
| Sort hotels | ❌ Removed from scope | ETG returns only ranked IDs; client-side sort instead |
| OpenAPI docs | ⏭️ Deferred | Future phase task |

---

## 7. Deferred Items

### OpenAPI Documentation
**Moved to:** Future phase (recommend after Phase 12 when all API routes are finalized)
**Rationale:** Non-blocking for frontend development. All API contracts are defined in TypeScript types and integration tests. Creating OpenAPI specs now would require revision as routes evolve.

### ETG hotelsort Integration
**Moved to:** Optional future enhancement
**Rationale:** ETG hotelsort returns only ranked hotel IDs without rates/prices. To use it meaningfully, a 2-step flow (hotelsort → searchByHotelIds) would be needed, doubling latency. Client-side sort on SERP results is simpler and sufficient for MVP.

### searchByCoordinates()
**Moved to:** Future phase (was already deferred from Phase 7)
**Rationale:** Geo-search not needed for city-based hotel search flow.

---

## Appendix A: ETG API Reference Files Used

| File | Content |
|------|---------|
| `.firecrawl/docs.emergingtravel.com-docs-affiliate-api-hotel-search-search-by-region.md` | Search by region endpoint spec |
| `.firecrawl/docs.emergingtravel.com-docs-affiliate-api-hotel-search-search-by-hotel-ids.md` | Search by hotel IDs endpoint spec |
| `.firecrawl/docs.emergingtravel.com-docs-affiliate-api-hotel-search-sort-hotels.md` | Sort hotels endpoint spec |
| `.firecrawl/docs.emergingtravel.com-docs-affiliate-api-hotel-search.md` | Hotel search overview |
| `.firecrawl/etg-affiliate-api.md` | General API reference |
