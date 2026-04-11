# Phase 8 Review: Hotel Search API Route

**Review Date:** 2026-04-12
**Reviewer:** OpenCode
**Version:** v2 (post-implementation audit)
**Phase Status:** COMPLETE

---

## Executive Summary

Phase 8 **завершена успешно**. Все критические задачи выполнены, основные success criteria соблюдены. Обнаружены 2 minor deviations от оригинального плана, которые не влияют на функциональность.

**Overall Verdict: COMPLETE** с рекомендациями по документированию отклонений.

---

## 1. Deliverables Status

| Deliverable | Path | Status |
|-------------|------|--------|
| Provider Types (fixed) | `cms/src/integrations/etg/providers/hotel/types.ts` | **IMPLEMENTED** |
| Provider Index (sortResults removed) | `cms/src/integrations/etg/providers/hotel/index.ts` | **IMPLEMENTED** |
| Transformers (uses hid) | `cms/src/integrations/etg/providers/hotel/transformers.ts` | **IMPLEMENTED** |
| Search Route (POST) | `cms/src/app/api/v1/hotels/search/route.ts` | **IMPLEMENTED** |
| Search By IDs Route | `cms/src/app/api/v1/hotels/search/by-ids/route.ts` | **IMPLEMENTED** |
| Request Validator | `cms/src/integrations/etg/validators/search-validator.ts` | **IMPLEMENTED** |
| Hotel Enricher | `cms/src/integrations/etg/services/hotel-enricher.ts` | **IMPLEMENTED** |
| Integration Tests | `cms/tests/int/hotels-search.int.spec.ts` | **IMPLEMENTED** |

---

## 2. Success Criteria Verification

| # | Criterion | Status | Evidence |
|---|-----------|--------|----------|
| 1 | POST /api/v1/hotels/search accepts cityCode, checkin, checkout, guests[], residency | **PASS** | Route uses POST, JSON body |
| 2 | POST /api/v1/hotels/search/by-ids accepts hids[] (max 200, number[]) | **PASS** | Validator enforces max 200, number[] |
| 3 | Returns { success, meta, data: { hotels, currency } } | **PASS** | `total` в `meta` (minor deviation) |
| 4 | Each hotel enriched with static + reviews + POI | **PASS** | HotelEnricher batch lookups |
| 5 | Missing/invalid params return HTTP 400 | **PASS** | Returns `{code: 'VALIDATION_ERROR', errors[]}` |
| 6 | Validator enforces ETG constraints | **PASS** | All constraints verified |
| 7 | Response includes Cache-Control: s-maxage=900 | **PASS** | Via `cachedJsonResponse(900)` |
| 8 | Package policy — isPackage=true hides price | **PASS** | `rate.price = null` when `isPackage=true` |
| 9 | Integration tests validate route contracts | **PASS** | 12 tests covering both routes |
| 10 | locale validated against Payload config | **DEVIATION** | Uses ETG_LANGUAGES (32), not Payload (2) |
| 11 | Provider types use hid: number | **PASS** | `RawSerpHotel.hid: number`, `hids: number[]` |

---

## 3. ETG Constraints Enforcement

Validator (`search-validator.ts`) correctly enforces all ETG API constraints:

| Constraint | Value | Validated |
|------------|-------|-----------|
| Max rooms | 9 | Yes |
| Max adults/room | 6 | Yes |
| Max children/room | 4 | Yes |
| Max guests/room | 10 | Yes |
| Max child age | 17 | Yes |
| Checkout max days from checkin | 30 | Yes |
| Checkin max days from today | 730 | Yes |
| Max hotel IDs (by-ids) | 200 | Yes |
| Date format (YYYY-MM-DD) | ISO | Yes |
| Residency format | ISO 3166-1 alpha-2 lowercase | Yes |
| Currency format | ISO 4217 | Yes |

---

## 4. Deviations from Original Plan

### 4.1 `language` vs `locale` Parameter

**Plan specified:** Parameter named `locale?` validated against Payload localization config

**Implementation:** Parameter named `language` validated against ETG_LANGUAGES (32 languages)

**Details:**
- ETG API uses `language` param with 32 supported values
- Payload CMS has 2 locales: `ru`, `en`
- Validator accepts all 32 ETG languages
- HotelEnricher casts to Payload locale: `locale as 'ru' | 'en'`

**Impact:** Low. Invalid locales for CMS enrichment will fall back to default locale. No runtime errors.

**Recommendation:** 
- Document that `language` is for ETG API response language
- Enricher uses Payload locale (derived/defaulted from language)
- Consider explicit mapping in future: ETG `zh_CN` → Payload `ru` (fallback)

### 4.2 Response Structure: `total` Location

**Plan specified:** `data: { hotels, total, currency }`

**Implementation:** `meta: { total, ... }, data: { hotels, currency }`

**Details:** `total` is returned in `meta` object alongside other metadata (regionId, currency) rather than in `data`.

**Impact:** Minimal. Frontend may need adjustment if expecting `data.total`.

**Recommendation:** Update frontend to use `meta.total`. This is actually a better REST API pattern — metadata about the response belongs in `meta`.

---

## 5. Test Coverage

### Unit Tests

| File | Tests | Passing |
|------|-------|---------|
| `search-validator.spec.ts` | 29 | 29 |
| `hotel-enricher.spec.ts` | 9 | 9 |
| `transformers.spec.ts` | 18 | 18 |
| `provider.spec.ts` | 8 | 8 |

### Integration Tests

| File | Tests | Passing |
|------|-------|---------|
| `hotels-search.int.spec.ts` | 12 | 12 |
| `hotel-provider.int.spec.ts` | 12 | 12 |

**Total: 88 tests passing**

### Coverage Highlights

- Valid/invalid body parsing
- Required field validation
- ETG constraint violations
- City not found (404)
- Enrichment merge correctness
- Package policy enforcement (isPackage=true → price null)
- Cache headers verification
- By-IDs route validation

### Coverage Gaps (non-critical)

- No explicit test for `language` fallback behavior
- No test for all-package-only hotels scenario
- No E2E tests with real ETG sandbox

---

## 6. Code Quality Assessment

### Positive

1. **Clean separation:** Validator, Enricher, Route logic properly separated
2. **Batch operations:** No N+1 queries in enricher (parallel batch lookups)
3. **Type safety:** Strong TypeScript types throughout
4. **Error handling:** Descriptive validation errors with field names
5. **Caching:** Proper Cache-Control headers via shared utility

### Minor Issues

1. **Locale cast:** `locale as 'ru' | 'en'` in enricher is type-unsafe
   - Not a bug, but could use type guard

2. **Missing barrel export:** Validator not exported from `etg/index.ts`
   - Route imports directly from file, works but inconsistent

---

## 7. Removed Tasks (per revised plan)

| Task | Reason |
|------|--------|
| 8.6 OpenAPI documentation | Deferred to post-Phase 12 when all routes stabilize |
| 8.9 Sort API route | ETG hotelsort returns only ranked IDs (no rates); client-side sort |
| 8.10 Reviews+POI enrichment | Merged into 8.3 (HotelEnricher includes all from start) |

---

## 8. Alignment with ROADMAP.md

| ROADMAP Success Criterion | Phase 8 Status |
|---------------------------|----------------|
| POST /api/v1/hotels/search | **IMPLEMENTED** (cityCode, checkin, checkout, guests, residency, currency, language) |
| POST /api/v1/hotels/search/by-ids | **IMPLEMENTED** (hids max 200, same params) |
| Returns { success, meta, data } | **IMPLEMENTED** (total in meta, minor deviation) |
| Enriched with static + reviews + POI | **IMPLEMENTED** |
| HTTP 400 for invalid params | **IMPLEMENTED** |
| Cache-Control: max-age=900 | **IMPLEMENTED** (s-maxage=900) |
| Package-only rates marked | **IMPLEMENTED** (isPackage=true → price=null) |
| Integration tests | **IMPLEMENTED** (12 tests) |

**ROADMAP requirements API-01, API-03, API-05:** COVERED
**ROADMAP requirement API-06 (sort):** REMOVED (ETG API mismatch)

---

## 9. Recommendations

### Priority 1: Documentation

1. Update ROADMAP.md Phase 8:
   - Mark as COMPLETE
   - Update task count: 8/8 (not 0/10)
   - Note: API-06 (sort) removed from scope

2. Document API response contract:
   - `total` is in `meta`, not `data`
   - `language` param for ETG, `locale` for CMS enrichment

### Priority 2: Type Safety (optional)

3. Add type guard for locale in HotelEnricher:
   ```typescript
   const payloadLocale: 'ru' | 'en' = 
     locale === 'en' ? 'en' : 'ru';
   ```

### Priority 3: Export Consistency (optional)

4. Add validator to barrel export:
   ```typescript
   // cms/src/integrations/etg/index.ts
   export * from './validators/search-validator';
   ```

---

## 10. Conclusion

**Phase 8 is COMPLETE.**

All 8 deliverable files exist and implement the specified functionality:
- ETG API alignment (hid: number, sortResults removed)
- Full request validation with all ETG constraints
- Static + reviews + POI enrichment
- Package policy enforcement
- Proper caching
- Comprehensive test coverage (88 tests)

Minor deviations (`language` vs `locale`, `total` location) do not affect functionality and are documented for frontend alignment.

**Next Phase:** Phase 9 (Hotel Page API Route)

---

## Appendix A: File Verification

```
cms/src/integrations/etg/providers/hotel/types.ts        - hid: number, hids: number[], no Sort types
cms/src/integrations/etg/providers/hotel/index.ts        - searchByHotelIds(hids), no sortResults()
cms/src/integrations/etg/providers/hotel/transformers.ts - uses raw.hid
cms/src/app/api/v1/hotels/search/route.ts                - POST, JSON body, validator, enricher
cms/src/app/api/v1/hotels/search/by-ids/route.ts         - POST, hids[], validator, enricher
cms/src/integrations/etg/validators/search-validator.ts  - all ETG constraints
cms/src/integrations/etg/services/hotel-enricher.ts      - static + reviews + POI + package policy
cms/tests/int/hotels-search.int.spec.ts                  - 12 tests covering both routes
```

---

## Appendix B: Related Frontend Errors Detected

LSP анализ выявил ошибки в frontend, связанные с Phase 8 изменениями:

### Error 1: `sortBy` prop not in component Props

**File:** `frontend/src/routes/hotels/search/+page.svelte:431`
**Error:** `'sortBy' does not exist in type 'Props'`

**Context:** Sort был удалён из backend API (task 8.9 removed), но frontend компонент всё ещё передаёт `sortBy` prop в дочерний компонент.

**Resolution:** Требуется обновление frontend в Phase 11 (Frontend Hotel Search Page):
- Добавить `sortBy` в Props компонента (client-side sort)
- Или удалить передачу sortBy если client-side sort не реализован

### Error 2: StepLink type mismatch

**File:** `frontend/src/routes/hotels/+page.svelte:96, 111`
**Error:** `Type '{ title: string; url: string; } | null' is not assignable to type 'StepLink | undefined'`

**Context:** Unrelated to Phase 8 — типы StepLink требуют `undefined` вместо `null`.

**Resolution:** Fix in relevant frontend phase (likely Phase 11 or 12).

---

**Note:** Frontend ошибки не блокируют Phase 8 (backend complete). Они должны быть исправлены в соответствующих frontend фазах (10-12).
