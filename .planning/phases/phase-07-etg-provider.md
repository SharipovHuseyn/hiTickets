# Phase 7: ETG Provider + Transformers

**Status:** COMPLETE
**Estimated:** 2 days
**Depends on:** Phase 1
**Completed:** 2026-04-11

---

## Goal

HotelProvider fetches live SERP and hotel page data with Redis caching.

---

## Context

ETG предоставляет real-time API для поиска отелей (SERP) и получения детальной информации об отеле (Hotel Page). Результаты нужно кэшировать в Redis для снижения нагрузки и ускорения ответов.

### ETG Endpoints

| Endpoint | Description | TTL |
|----------|-------------|-----|
| `/api/b2b/v3/search/serp/region/` | Search hotels by region | 15 min |
| `/api/b2b/v3/search/serp/hotels/` | Search hotels by IDs (up to 200) | 15 min |
| `/api/b2b/v3/search/serp/region/sort/` | Sort search results | 15 min |
| `/api/b2b/v3/search/hp/` | Hotel page with rates | 10 min |

### Caching Strategy

- **SERP:** 15 min TTL (rates change frequently)
- **Hotel Page:** 10 min TTL (more volatile)
- **Cache Key:** Hash of request params

### ETG search flow constraints

- SERP (`search/serp/region`) используется для shortlist; не даем пользователю финально выбирать rate только по SERP.
- HP (`search/hp`) вызывается только после выбора отеля пользователем.
- `residency` должен быть частью публичного API контракта поиска/HP.
- Для перехода к booking обязательно сохранять и отдавать `book_hash` из HP.
- Если `is_package = true`, цену отеля нельзя показывать отдельно от package.

---

## Requirements

| ID | Description |
|----|-------------|
| ETG-03 | SERP search endpoint integration |
| ETG-04 | Hotel page endpoint integration |
| ETG-05 | Redis caching for live requests |
| ETG-06 | Transformer error handling |
| CACHE-01 | Redis caching with TTL |
| ETG-07 | Residency + package/book_hash contract compliance |
| ETG-08 | Search by hotel IDs endpoint |
| ETG-09 | Sort search results endpoint |
| TEST-01 | Provider/transformer test coverage and regression safety |

---

## Success Criteria

1. `HotelProvider.searchByRegion()` returns `HotelSearchResult[]` with normalized fields
2. `HotelProvider.searchByCoordinates()` works for geo-based search
3. `HotelProvider.searchByHotelIds()` returns results for up to 200 specific hotel IDs
4. `HotelProvider.sortResults()` returns sorted SERP results (by price, stars, rating, popularity)
5. `HotelProvider.getHotelPage()` returns `HotelPageResult` with rates
6. Redis cache: SERP TTL 15min, Hotel Page TTL 10min
7. Second identical call hits cache (no ETG request)
8. Transformers handle edge cases: `hotels_not_found`, `sold_out`, missing fields
9. Unit tests for all transformers
10. Provider contract preserves `book_hash` for affiliate flow and `is_package` visibility flags
11. `residency` is part of all search/HP request contracts
12. Integration tests validate cache behavior and endpoint contract compatibility with sandbox fixtures
13. Regression policy enforced: request/response contract changes require meaningful test updates

---

## Deliverables

> Evolutionary approach: extended existing files instead of creating new ones per original spec.

| File | Description |
|------|-------------|
| `cms/src/integrations/etg/providers/hotel/types.ts` | All SERP + HP types (raw, params, normalized) incl. `book_hash`, `is_package`, `SearchByHotelIdsParams`, `SortResultsParams` |
| `cms/src/integrations/etg/providers/hotel/transformers.ts` | SERP + HP transformers with `bookHash`/`isPackage` mapping |
| `cms/src/integrations/etg/providers/hotel/index.ts` | `HotelProvider` class: `searchByRegion`, `searchByHotelIds`, `sortResults`, `getHotelPage` — all using CacheManager (disableL2) |
| `cms/src/integrations/etg/index.ts` | Barrel exports (fixed broken `etgConfig`, added Phase 7 types) |
| `cms/tests/unit/etg/hotel/provider.spec.ts` | 10 unit tests (CacheManager mocks, all 4 provider methods) |
| `cms/tests/unit/etg/hotel/transformers.spec.ts` | 18 unit tests (book_hash, is_package, meal mapping, edge cases) |
| `cms/tests/int/etg/hotel-provider.int.spec.ts` | 13 integration tests (cache behavior, endpoint contracts, residency, error handling) |

---

## Dependencies

- Phase 1: EtgHttpClient
- Existing: CacheManager (Redis)

---

## Execution Workflow (Mandatory)

- Base branch for this phase: `development`.
- Create a dedicated branch from `development`: `phase-07-etg-provider`.
- Switch to that branch and do all phase work there.
- After completing the full phase, make a phase commit.
- Merge the phase branch back into `development`.

```bash
git checkout development
git pull
git checkout -b phase-07-etg-provider
# phase work
git add <files>
git commit -m "phase 07: ETG provider and transformers"
git checkout development
git merge --no-ff phase-07-etg-provider
```

---

## Related

- [Tasks: Phase 7](./phase-07-tasks.md)
- [Phase 1: ETG Core Setup](./phase-01-etg-core-setup.md)
