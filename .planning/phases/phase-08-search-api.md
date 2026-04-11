# Phase 8: Hotel Search API Route

**Status:** IN PROGRESS (partially implemented, plan revised)
**Estimated:** 1.5–2 days
**Depends on:** Phase 5, Phase 7
**Revised:** 2026-04-11 (post-audit alignment with ETG API docs)

---

## Goal

CMS exposes `/api/v1/hotels/search` and `/api/v1/hotels/search/by-ids` endpoints with proper ETG API alignment, request validation, static data enrichment, and package policy enforcement.

---

## Context

REST API endpoints для поиска отелей. Объединяют live rates из ETG с static data из EtgHotels, reviews из EtgReviews и POI из EtgPoi collections.

**Revision note:** Audit 2026-04-11 выявил критические расхождения с ETG API (несуществующий sort endpoint, deprecated params). План пересмотрен. См. [Review](./phase-08_review_2026-04-11_v1.md).

---

## Requirements

| ID | Description | Status |
|----|-------------|--------|
| API-01 | Hotel search API endpoint (by region) | 🔄 Rework (exists as GET, needs POST + full params) |
| API-03 | Static data enrichment (+ reviews + POI) | ⬜ Not started |
| API-05 | Hotel search by hotel IDs endpoint | ⬜ Not started (provider ready, needs route) |
| ~~API-06~~ | ~~Search results sorting endpoint~~ | ❌ Removed (ETG API mismatch, client-side sort) |
| TEST-01 | Route/validator/enricher tests | 🔄 Rework (basic tests exist) |

---

## Changes from Original Plan

| Change | Reason |
|--------|--------|
| **Sort route removed** (was task 8.9) | ETG `hotelsort` returns only ranked hotel IDs (no rates/prices). Plan described fictional `searchId`/`sortBy`/`sortOrder` params that don't exist in ETG API. Sorting will be client-side on SERP results. |
| **OpenAPI docs deferred** (was task 8.6) | Non-blocking for frontend. Moved to future phase after all API routes stabilize. |
| **Task 8.10 merged into 8.3** | HotelEnricher should include reviews+POI from the start, not as a separate step. |
| **New task 8.0 added** | Fix provider types/methods to align with ETG API before building routes. |
| **Provider fixes required** | `RawSerpHotel` missing `hid: number`; `SearchByHotelIdsParams` uses deprecated `ids: string[]`; `sortResults()` calls non-existent endpoint. |

---

## Success Criteria

1. `POST /api/v1/hotels/search` accepts: `cityCode`, `checkin`, `checkout`, `guests[]` ({adults, children?[]}), `residency`, `currency?`, `locale?`
2. `POST /api/v1/hotels/search/by-ids` accepts: `hids[]` (max 200, number[]), `checkin`, `checkout`, `guests[]`, `residency`, `currency?`, `locale?`
3. Returns `{ success, meta, data: { hotels, total, currency } }`
4. Each hotel enriched with static data from EtgHotels + reviews (averageRating, reviewCount) from EtgReviews + POI summary from EtgPoi
5. Missing/invalid params return HTTP 400 with descriptive error
6. Validator enforces ETG constraints: max 6 adults/room, max 4 children (≤17)/room, max 9 rooms, max 10 guests/room, checkout ≤30 days from checkin, checkin ≤730 days from today
7. Response includes `Cache-Control: s-maxage=900` (already implemented)
8. Response includes package visibility flag; rates with `isPackage=true` must not expose standalone hotel price
9. Integration tests validate route contracts for search and by-ids flows
10. `locale` validated against Payload localization config with fallback to default locale
11. Provider types use `hid: number` (new ETG format), not `id: string` (deprecated)

---

## Deliverables

| File | Description |
|------|-------------|
| `cms/src/integrations/etg/providers/hotel/types.ts` | Fixed types (add hid to RawSerpHotel, ids→hids, remove sort types) |
| `cms/src/integrations/etg/providers/hotel/index.ts` | Remove sortResults(), fix searchByHotelIds() to use hids |
| `cms/src/integrations/etg/providers/hotel/transformers.ts` | Use raw.hid instead of raw.id |
| `cms/src/app/api/v1/hotels/search/route.ts` | Reworked: POST, full params, delegates to validator+enricher |
| `cms/src/app/api/v1/hotels/search/by-ids/route.ts` | Search by hotel IDs API route |
| `cms/src/integrations/etg/validators/search-validator.ts` | Request validation with ETG constraints |
| `cms/src/integrations/etg/services/hotel-enricher.ts` | Enrichment service (static + reviews + POI) |
| `cms/tests/int/hotels-search.int.spec.ts` | Reworked integration tests |

---

## Removed/Deferred Deliverables

| File | Reason | Moved To |
|------|--------|----------|
| ~~`hotels/search/sort/route.ts`~~ | ETG hotelsort returns only ranked IDs, not sorted SERP. Plan described non-existent API params. | Client-side sort (frontend) |
| ~~OpenAPI documentation~~ | Non-blocking, routes still evolving | Future phase (post-Phase 12) |

---

## Execution Workflow (Mandatory)

- Base branch for this phase: `development`.
- Create a dedicated branch from `development`: `phase-08-search-api`.
- Switch to that branch and do all phase work there.
- After completing the full phase, make a phase commit.
- Merge the phase branch back into `development`.

```bash
git checkout development
git pull
git checkout -b phase-08-search-api
# phase work
git add <files>
git commit -m "phase 08: hotel search API"
git checkout development
git merge --no-ff phase-08-search-api
```

---

## Related

- [Tasks: Phase 8](./phase-08-tasks.md)
- [Review: Phase 8](./phase-08_review_2026-04-11_v1.md)
- ETG API docs: `.firecrawl/docs.emergingtravel.com-docs-affiliate-api-hotel-search-*.md`
