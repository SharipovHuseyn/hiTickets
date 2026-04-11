# Phase 10 Tasks: Frontend Hotel Service

**Phase:** [Phase 10: Frontend Hotel Service](./phase-10-frontend-service.md)
**Status:** NOT STARTED

---

## Tasks

## Testing Standards (Mandatory)

- Follow `.planning/codebase/TESTING.md` for frontend unit/component/e2e conventions.
- Minimum: practical unit tests for `HotelApiClient` and stores.
- Preferred: component-level checks for store-driven states.
- Regression is not acceptable: search/page state transitions and contract mapping must remain covered.
- No trivial tests; verify loading/error/retry/package-aware behavior.

### Task 10.1: Sync CMS types to frontend
**Status:** ⬜ NOT STARTED
**Command:** `cd frontend && pnpm sync-cms-types`

### Task 10.2: Create HotelApiClient
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/lib/services/hotel-api.ts`

### Task 10.3: Create hotel search store
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/lib/stores/hotel-search.svelte.ts`

### Task 10.4: Create hotel page store
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/lib/stores/hotel-page.svelte.ts`

### Task 10.5: Create shared hotel types
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/lib/types/hotels.ts`

**Type notes:**
- Add `residency` in search/page request types
- Add `isPackage` and `bookHash` in response models
- Add UI-safe price model (support package-only visibility)

### Task 10.6: Unit tests for API client
**Status:** ⬜ NOT STARTED

**Files:**
- `frontend/src/lib/services/hotel-api.spec.ts`
- `frontend/src/lib/stores/hotel-search.svelte.spec.ts`
- `frontend/src/lib/stores/hotel-page.svelte.spec.ts`

**Acceptance Criteria:**
- [ ] Покрыты успешные и ошибочные ответы API
- [ ] Покрыты state transitions сторов (idle/loading/success/error)
- [ ] Проверено корректное маппирование package-only и `bookHash` полей

---

## Summary

| Task | Status | File(s) |
|------|--------|---------|
| 10.1 | ⬜ | Type sync command |
| 10.2 | ⬜ | `frontend/src/lib/services/hotel-api.ts` |
| 10.3 | ⬜ | `frontend/src/lib/stores/hotel-search.svelte.ts` |
| 10.4 | ⬜ | `frontend/src/lib/stores/hotel-page.svelte.ts` |
| 10.5 | ⬜ | `frontend/src/lib/types/hotels.ts` |
| 10.6 | ⬜ | `frontend/src/lib/services/hotel-api.spec.ts`, `frontend/src/lib/stores/hotel-search.svelte.spec.ts`, `frontend/src/lib/stores/hotel-page.svelte.spec.ts` |

**Phase 10 Progress:** 0/6 tasks
