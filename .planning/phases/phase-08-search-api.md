# Phase 8: Hotel Search API Route

**Status:** NOT STARTED
**Estimated:** 1 day
**Depends on:** Phase 5, Phase 7

---

## Goal

CMS exposes `/api/v1/hotels/search` endpoint.

---

## Context

REST API endpoint для поиска отелей. Объединяет live rates из ETG с static data из EtgHotels collection.

---

## Requirements

| ID | Description |
|----|-------------|
| API-01 | Hotel search API endpoint (by region) |
| API-03 | Static data enrichment |
| API-05 | Hotel search by hotel IDs endpoint |
| API-06 | Search results sorting endpoint |
| TEST-01 | Route/validator/enricher tests with regression focus |

---

## Success Criteria

1. `POST /api/v1/hotels/search` accepts: `regionId`, `checkin`, `checkout`, `adults`, `residency`, `children?`, `rooms?`, `currency?`, `locale?`
2. `POST /api/v1/hotels/search/by-ids` accepts: `hotelIds[]` (max 200), `checkin`, `checkout`, `adults`, `residency`, `children?`, `currency?`, `locale?`
3. `POST /api/v1/hotels/search/sort` accepts: `searchId`, `sortBy` (price|popularity|star_rating|review_score), `sortOrder` (asc|desc)
4. Returns `{ success, meta, data: { hotels, total, currency } }`
5. Each hotel enriched with static data from EtgHotels + reviews (averageRating, reviewCount) + POI summary
6. Missing params return HTTP 400
7. Response includes `Cache-Control: max-age=900`
8. Response includes package visibility flag (for `is_package`) and does not expose standalone price when package-only
9. Unit tests cover validator and enrichment business rules (non-trivial scenarios only)
10. Integration tests validate route contracts and non-regression for search/by-ids/sort flows
11. `locale` is validated against Payload localization config with fallback to default locale

---

## Deliverables

| File | Description |
|------|-------------|
| `cms/src/app/api/v1/hotels/search/route.ts` | Search by region API route |
| `cms/src/app/api/v1/hotels/search/by-ids/route.ts` | Search by hotel IDs API route |
| `cms/src/app/api/v1/hotels/search/sort/route.ts` | Sort results API route |
| `cms/src/integrations/etg/services/hotel-enricher.ts` | Enrichment service (static + reviews + POI) |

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
