# Phase 8 Tasks: Hotel Search API Route

**Phase:** [Phase 8: Hotel Search API Route](./phase-08-search-api.md)
**Status:** NOT STARTED

---

## Tasks

## Testing Standards (Mandatory)

- Follow `.planning/codebase/TESTING.md` for CMS validator/route tests.
- Minimum: unit tests for validator + enricher rules.
- Preferred: integration tests for all three routes (`search`, `by-ids`, `sort`) with realistic payloads.
- Regression is not acceptable: response contract/package policy must be protected by tests.
- No trivial tests; focus on contract validation, enrichment merge correctness, and policy enforcement.

### Task 8.1: Create API route
**Status:** ⬜ NOT STARTED
**File:** `cms/src/app/api/v1/hotels/search/route.ts`

### Task 8.2: Create request validator
**Status:** ⬜ NOT STARTED
**File:** `cms/src/integrations/etg/validators/search-validator.ts`

**Validation notes:**
- `residency` required (ISO 3166-1 alpha-2)
- Validate date window (`checkout` within ETG limits from `checkin`)
- Validate guests/rooms shape for ETG contract

**Acceptance Criteria:**
- [ ] Есть unit-тесты для обязательных/невалидных полей и edge-case payloads

### Task 8.3: Create HotelEnricher service
**Status:** ⬜ NOT STARTED
**File:** `cms/src/integrations/etg/services/hotel-enricher.ts`

### Task 8.4: Add cache headers
**Status:** ⬜ NOT STARTED

### Task 8.5: Integration tests
**Status:** ⬜ NOT STARTED
**File:** `cms/tests/int/hotels-search.int.spec.ts`

**Acceptance Criteria:**
- [ ] Покрыты happy-path + error-path сценарии
- [ ] Проверен non-regression контракт ответа (`success/meta/data`)

### Task 8.6: Add OpenAPI documentation
**Status:** ⬜ NOT STARTED

### Task 8.7: Add package-rate response policy
**Status:** ⬜ NOT STARTED

**Description:**
Если `is_package = true`, endpoint должен помечать тариф как package-only и не отдавать standalone hotel price для UI.

### Task 8.8: Create search-by-hotel-IDs API route
**Status:** ⬜ NOT STARTED
**File:** `cms/src/app/api/v1/hotels/search/by-ids/route.ts`

**Description:**
`POST /api/v1/hotels/search/by-ids` — поиск по конкретным hotel IDs (до 200).
Используется для: «похожие отели», «недавно просмотренные», «избранное».

**Acceptance Criteria:**
- Принимает `hotelIds[]` (max 200), `checkin`, `checkout`, `adults`, `residency`
- Валидация: hotelIds required, max 200 элементов
- Делегирует в `HotelProvider.searchByHotelIds()`
- Результаты enriched с static data, reviews, POI
- Те же cache headers и package policy, что и основной search

### Task 8.9: Create sort API route
**Status:** ⬜ NOT STARTED
**File:** `cms/src/app/api/v1/hotels/search/sort/route.ts`

**Description:**
`POST /api/v1/hotels/search/sort` — серверная сортировка результатов SERP.

**Acceptance Criteria:**
- Принимает `searchId` (из предыдущего search response), `sortBy`, `sortOrder`
- `sortBy`: price, popularity, star_rating, review_score
- Делегирует в `HotelProvider.sortResults()`
- Возвращает отсортированный список отелей

### Task 8.10: Update HotelEnricher to include reviews and POI
**Status:** ⬜ NOT STARTED

**Description:**
Расширить HotelEnricher чтобы обогащать результаты поиска данными из EtgReviews (averageRating, reviewCount) и EtgPoi (ключевые POI рядом: аэропорт, пляж, центр города).

**Acceptance Criteria:**
- [ ] Есть unit-тесты merge-логики (missing docs, partial data, fallback behavior)
- [ ] Проверено, что package-policy поля сохраняются после enrichment

---

## Summary

| Task | Status | File(s) |
|------|--------|---------|
| 8.1 | ⬜ | `cms/src/app/api/v1/hotels/search/route.ts` |
| 8.2 | ⬜ | `cms/src/integrations/etg/validators/search-validator.ts` |
| 8.3 | ⬜ | `cms/src/integrations/etg/services/hotel-enricher.ts` |
| 8.4 | ⬜ | Cache headers |
| 8.5 | ⬜ | `cms/tests/int/hotels-search.int.spec.ts` |
| 8.6 | ⬜ | OpenAPI docs |
| 8.7 | ⬜ | Package-rate response policy |
| 8.8 | ⬜ | `cms/src/app/api/v1/hotels/search/by-ids/route.ts` |
| 8.9 | ⬜ | `cms/src/app/api/v1/hotels/search/sort/route.ts` |
| 8.10 | ⬜ | `cms/src/integrations/etg/services/hotel-enricher.ts` |

**Phase 8 Progress:** 0/10 tasks
