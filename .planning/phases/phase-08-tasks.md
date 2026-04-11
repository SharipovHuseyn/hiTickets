# Phase 8 Tasks: Hotel Search API Route

**Phase:** [Phase 8: Hotel Search API Route](./phase-08-search-api.md)
**Status:** ✅ COMPLETE
**Revised:** 2026-04-12 (all tasks implemented)

---

## Testing Standards (Mandatory)

- Follow `.planning/codebase/TESTING.md` for CMS validator/route tests.
- Minimum: unit tests for validator + enricher rules.
- Preferred: integration tests for both routes (`search`, `by-ids`) with realistic payloads.
- Regression is not acceptable: response contract/package policy must be protected by tests.
- No trivial tests; focus on contract validation, enrichment merge correctness, and policy enforcement.

---

## Tasks

### Task 8.0: Fix provider types and methods (ETG API alignment)
**Status:** ✅ DONE
**Priority:** P0 (prerequisite for all other tasks)
**Files:**
- `cms/src/integrations/etg/providers/hotel/types.ts`
- `cms/src/integrations/etg/providers/hotel/index.ts`
- `cms/src/integrations/etg/providers/hotel/transformers.ts`
- `cms/src/integrations/etg/index.ts` (barrel)
- `cms/tests/unit/etg/hotel/transformers.spec.ts`
- `cms/tests/unit/etg/hotel/provider.spec.ts`
- `cms/tests/int/etg/hotel-provider.int.spec.ts`

**Changes made:**
1. `RawSerpHotel` — added `hid: number` (alongside deprecated `id: string`)
2. `HotelSearchResult.hid` changed from `string` to `number`
3. `SearchByHotelIdsParams.ids: string[]` → `hids: number[]`
4. `transformSerpHotel()` now uses `raw.hid` (number) instead of `raw.id` (string)
5. `HotelProvider.searchByHotelIds()` sends `hids` and validates `params.hids.length`
6. Removed: `SortType`, `SortOrder`, `SortResultsParams` types + `sortResults()` method + barrel exports
7. All tests updated and passing (8 provider unit, 12 provider int, 18 transformer unit)

**Acceptance Criteria:**
- [x] `RawSerpHotel` содержит `hid: number`
- [x] Transformer использует `raw.hid` для output
- [x] `searchByHotelIds()` отправляет `hids: number[]`
- [x] `sortResults()` удалён
- [x] Все существующие тесты обновлены и проходят

---

### Task 8.1: Rework search API route (GET → POST)
**Status:** ✅ DONE
**Priority:** P0
**File:** `cms/src/app/api/v1/hotels/search/route.ts`

**Changes made:**
1. Switched from GET with query params to POST with JSON body
2. Accepts full params: `cityCode`, `checkin`, `checkout`, `guests[]`, `residency`, `currency`, `language`
3. Validates via `validateSearchRequest()` (task 8.2)
4. Enriches via `HotelEnricher` service (task 8.3) — static + reviews + POI + package policy
5. Keeps `cityCode → regionId` resolution via cities collection
6. Keeps `cachedJsonResponse(900)`
7. Response includes `regionId` in meta

**Acceptance Criteria:**
- [x] POST method with JSON body
- [x] Accepts guests[] with children ages
- [x] residency, currency, language configurable (not hardcoded)
- [x] Delegates to validator and enricher
- [x] Response shape: `{success, meta, data: {hotels, currency}}`

---

### Task 8.2: Create request validator
**Status:** ✅ DONE
**Priority:** P0
**File:** `cms/src/integrations/etg/validators/search-validator.ts`
**Tests:** `cms/tests/unit/etg/search-validator.spec.ts` (29/29 passed)

**Implementation:**
- Pure TypeScript validation (no external dependencies)
- `validateSearchRequest(body)` → validates region search params
- `validateSearchByIdsRequest(body)` → validates by-IDs search params
- All ETG constraints enforced: max 9 rooms, max 6 adults/room, max 4 children/room (age ≤17), max 10 guests/room, checkin ≤730d, checkout ≤30d, ISO date/residency/currency formats, ETG language set
- Defaults: residency='ru', currency='USD', language='ru'

**Acceptance Criteria:**
- [x] Validates all fields per ETG constraints
- [x] Returns structured error: `{valid: false, errors: string[]}`
- [x] Unit tests cover: missing required fields, invalid dates, guest constraint violations, edge cases
- [x] Reusable for both search and by-ids routes

---

### Task 8.3: Create HotelEnricher service (static + reviews + POI)
**Status:** ✅ DONE
**Priority:** P1
**File:** `cms/src/integrations/etg/services/hotel-enricher.ts`
**Tests:** `cms/tests/unit/etg/hotel-enricher.spec.ts` (9/9 passed)

**Implementation:**
- `HotelEnricher` class with `enrich(results, locale?)` method
- 3 parallel batch lookups: `etg-hotels`, `etg-reviews`, `etg-poi`
- Output: `EnrichedHotelCard[]` with `hid`, `hotel` (static), `rate`, `reviews`, `pois`
- Photo resolution: `{size}` → `240x240`
- Graceful fallback: null hotel if not in CMS, empty reviews/pois if missing
- Package policy integrated (task 8.7)

**Acceptance Criteria:**
- [x] Batch lookup по всем трём коллекциям (один запрос per collection, не N+1)
- [x] Graceful fallback: missing reviews → `averageRating: null, reviewCount: null`; missing POI → `pois: []`
- [x] Unit tests: merge с полными данными, partial data, missing data, empty hids

---

### Task 8.4: Cache headers
**Status:** ✅ DONE
**Evidence:** `cachedJsonResponse(900)` sets `Cache-Control: public, s-maxage=900, stale-while-revalidate=1800`

---

### Task 8.5: Integration tests
**Status:** ✅ DONE
**Priority:** P1
**File:** `cms/tests/int/hotels-search.int.spec.ts` (12/12 passed)

**Coverage:**
- **POST /api/v1/hotels/search:** invalid JSON (400), missing fields (400), city not found (404), valid response shape (200), enrichment correctness (reviews + POI), package policy enforcement (isPackage=true → price/currency null), cache headers (s-maxage=900)
- **POST /api/v1/hotels/search/by-ids:** invalid body (400), invalid hid types (400), valid response shape (200), enriched card fields, cache headers
- Mocks: hotelProvider (searchByRegion, searchByHotelIds), Payload (cities, etg-hotels, etg-reviews, etg-poi)

**Acceptance Criteria:**
- [x] Покрыты happy-path + error-path для search и by-ids
- [x] Проверен non-regression контракт ответа (`success/meta/data`)
- [x] Проверена package policy (isPackage=true → standalone price hidden)
- [x] Проверена корректность enrichment merge

---

### Task 8.7: Package policy enforcement
**Status:** ✅ DONE (integrated into HotelEnricher, task 8.3)
**Priority:** P1

**Implementation:**
- When `isPackage=true`: `rate.price=null`, `rate.currency=null` (standalone price hidden)
- `matchHash` and `bookHash` preserved regardless of package status
- Hotels with all package-only rates still appear in results (with `isPackage: true` marker)

**Acceptance Criteria:**
- [x] Rates с `isPackage=true`: standalone price скрыт (null)
- [x] matchHash/bookHash preserved for package booking flow
- [x] Тест покрывает package policy enforcement

---

### Task 8.8: Create search-by-hotel-IDs API route
**Status:** ✅ DONE
**Priority:** P1
**File:** `cms/src/app/api/v1/hotels/search/by-ids/route.ts`

**Implementation:**
- `POST /api/v1/hotels/search/by-ids`
- Validates via `validateSearchByIdsRequest()` (max 200 hids, ETG constraints)
- Delegates to `HotelProvider.searchByHotelIds()`
- Enriches via `HotelEnricher` (static + reviews + POI + package policy)
- `cachedJsonResponse(900)`
- Meta includes: `hidsRequested`, `total`

**Acceptance Criteria:**
- [x] Принимает `hids: number[]` (max 200), `checkin`, `checkout`, `guests[]`, `residency`
- [x] Валидация через shared validator + hids-specific rules
- [x] Делегирует в `HotelProvider.searchByHotelIds()`
- [x] Результаты enriched через `HotelEnricher`
- [x] Cache headers и package policy идентичны основному search
- [x] Ошибка если hids пуст или > 200

---

## Removed Tasks

### ~~Task 8.6: OpenAPI documentation~~
**Status:** ⏭️ DEFERRED to future phase
**Reason:** Non-blocking for frontend integration. API routes ещё будут меняться (Phase 9+). Рекомендуется создать OpenAPI spec после стабилизации всех endpoints (post-Phase 12).

### ~~Task 8.9: Sort API route~~
**Status:** ❌ REMOVED
**Reason:** ETG `hotelsort` endpoint (`POST /api/b2b/v3/search/hotelsort/`) возвращает **только ранжированные hotel ID** (не rates/prices). Оригинальный план описывал несуществующий API с параметрами `searchId`, `sortBy`, `sortOrder`. Сортировка будет реализована client-side на фронтенде по полям из SERP ответа (price, stars, rating, reviews).

### ~~Task 8.10: Update HotelEnricher for reviews and POI~~
**Status:** 🔀 MERGED into Task 8.3
**Reason:** HotelEnricher должен включать reviews+POI изначально, не как отдельный шаг.

---

## Execution Order (completed)

```
8.0 (fix provider types) ✅
  ↓
8.2 (validator) ✅ ──→ 8.1 (rework search route) ✅ ──→ 8.5 (integration tests) ✅
                        ↑                              ↑
8.3 (enricher) ✅ ──────┘                              │
8.7 (package policy) ✅ ───────────────────────────────┘
8.8 (by-ids route) ✅ ─────────────────────────────────┘
```

---

## Summary

| Task | Status | Priority | File(s) |
|------|--------|----------|---------|
| 8.0 | ✅ | P0 | `providers/hotel/types.ts`, `index.ts`, `transformers.ts` + tests |
| 8.1 | ✅ | P0 | `cms/src/app/api/v1/hotels/search/route.ts` |
| 8.2 | ✅ | P0 | `cms/src/integrations/etg/validators/search-validator.ts` |
| 8.3 | ✅ | P1 | `cms/src/integrations/etg/services/hotel-enricher.ts` |
| 8.4 | ✅ | — | Cache headers (done) |
| 8.5 | ✅ | P1 | `cms/tests/int/hotels-search.int.spec.ts` |
| 8.7 | ✅ | P1 | Package policy (in HotelEnricher) |
| 8.8 | ✅ | P1 | `cms/src/app/api/v1/hotels/search/by-ids/route.ts` |

**Phase 8 Progress:** 8/8 tasks ✅
**All tests passing:** 88 tests (29 validator + 9 enricher + 38 provider/transformer + 12 integration)
