# Phase 9 Tasks: Hotel Page API Route

**Phase:** [Phase 9: Hotel Page API Route](./phase-09-hotel-page-api.md)
**Status:** DONE

---

## Tasks

## Testing Standards (Mandatory)

- Follow `.planning/codebase/TESTING.md` for CMS route and service testing.
- Minimum: unit tests for affiliate URL builder + merger business rules.
- Preferred: integration tests for route contract and policy handling.
- Regression is not acceptable: `book_hash`/`is_package` behavior must be locked by tests.
- No trivial tests; test booking flow semantics and edge statuses.

### Task 9.1: Create API route
**Status:** ✅ DONE
**File:** `cms/src/app/api/v1/hotels/[hid]/page/route.ts`

### Task 9.2: Create AffiliateUrlBuilder utility
**Status:** ✅ DONE
**File:** `cms/src/integrations/etg/utils/affiliate-url-builder.ts`

### Task 9.3: Create HotelPageMerger service
**Status:** ✅ DONE
**File:** `cms/src/integrations/etg/services/hotel-page-merger.ts`

**Contract notes:**
- Preserve `book_hash` from ETG HP response for booking/prebook chain
- Preserve `is_package` and sold-out flags for frontend policies

### Task 9.4: Add cache headers
**Status:** ✅ DONE

### Task 9.5: Integration tests
**Status:** ✅ DONE
**File:** `cms/tests/int/hotel-page.int.spec.ts`

### Task 9.6: Add OpenAPI documentation
**Status:** ✅ DONE
**File:** `cms/docs/openapi/hotel-page.yaml`

### Task 9.7: Add book-hash/package policy tests
**Status:** ✅ DONE
**File:** `cms/tests/int/hotel-page.int.spec.ts`

**Acceptance Criteria:**
- [x] Проверяется сохранение `book_hash` в ответе API
- [x] Проверяется policy для package-only rates
- [x] Проверяется sold-out handling без нарушения контракта

---

## Summary

| Task | Status | File(s) |
|------|--------|---------|
| 9.1 | ✅ | `cms/src/app/api/v1/hotels/[hid]/page/route.ts` |
| 9.2 | ✅ | `cms/src/integrations/etg/utils/affiliate-url-builder.ts` |
| 9.3 | ✅ | `cms/src/integrations/etg/services/hotel-page-merger.ts` |
| 9.4 | ✅ | Cache headers |
| 9.5 | ✅ | `cms/tests/int/hotel-page.int.spec.ts` |
| 9.6 | ✅ | `cms/docs/openapi/hotel-page.yaml` |
| 9.7 | ✅ | `cms/tests/int/hotel-page.int.spec.ts` |

**Phase 9 Progress:** 7/7 tasks

---

## Verification

- **61/61 tests pass** (25 url-builder + 16 merger + 20 integration)
- OpenAPI spec validated with `@redocly/cli lint` — 0 errors
- Locale validation: `resolveLocale()` integrated, tested with invalid locale fallback
- Cache headers: `s-maxage=600, stale-while-revalidate=1200` confirmed
- All success criteria verified ✅
