# Phase 11 Tasks: Frontend Hotel Search Page

**Phase:** [Phase 11: Frontend Hotel Search Page](./phase-11-search-page.md)
**Status:** IN PROGRESS

---

## Tasks

## Testing Standards (Mandatory)

- Follow `.planning/codebase/TESTING.md` for frontend component and e2e tests.
- Minimum: unit/component tests for search UI states and wiring.
- Preferred: E2E coverage for full search journey.
- Regression is not acceptable: UX flow and URL-sync contract must be protected.
- No trivial tests; verify user-visible behavior and policy rendering.

### Task 11.1: Create +page.server.ts
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/routes/hotels/search/+page.server.ts`

### Task 11.2: Wire search form to store
**Status:** 🟡 PARTIAL

### Task 11.3: Create city autocomplete component
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/lib/components/Hotels/CityAutocomplete.svelte`

### Task 11.4: Wire HotelSearchFilters to store
**Status:** 🟡 PARTIAL

### Task 11.5: Wire HotelSearchResultCard to results
**Status:** 🟡 PARTIAL

### Task 11.6: Add loading and error states
**Status:** 🟡 PARTIAL

### Task 11.9: Add package-only rate rendering rules
**Status:** ⬜ NOT STARTED

### Task 11.7: Implement URL params sync
**Status:** 🟡 PARTIAL

### Task 11.8: E2E test
**Status:** ⬜ NOT STARTED
**File:** `frontend/e2e/hotels-search.spec.ts`

**Acceptance Criteria:**
- [ ] Проверяется flow: ввод параметров -> submit -> результаты
- [ ] Проверяются loading/error/empty состояния
- [ ] Проверяется URL params sync и восстановление состояния после reload

---

### Task 11.10: Add unit/component tests for search page wiring
**Status:** ⬜ NOT STARTED

**Files:**
- `frontend/src/routes/hotels/search/+page.svelte.spec.ts`
- `frontend/src/lib/components/Hotels/CityAutocomplete.svelte.spec.ts`

**Acceptance Criteria:**
- [ ] Проверяется связка формы и store
- [ ] Проверяется рендер package-only карточек без standalone цены
- [ ] Проверяются ключевые edge cases autocomplete

---

## Summary

| Task | Status | File(s) |
|------|--------|---------|
| 11.1 | ⬜ | `frontend/src/routes/hotels/search/+page.server.ts` |
| 11.2 | 🟡 | Search form wiring |
| 11.3 | ⬜ | `frontend/src/lib/components/Hotels/CityAutocomplete.svelte` |
| 11.4 | 🟡 | Filter wiring |
| 11.5 | 🟡 | Result card wiring |
| 11.6 | 🟡 | Loading and error states |
| 11.7 | 🟡 | URL params sync |
| 11.8 | ⬜ | `frontend/e2e/hotels-search.spec.ts` |
| 11.9 | ⬜ | Package-only rendering rules |
| 11.10 | ⬜ | `frontend/src/routes/hotels/search/+page.svelte.spec.ts`, `frontend/src/lib/components/Hotels/CityAutocomplete.svelte.spec.ts` |

**Phase 11 Progress:** 0/10 tasks completed, 5 partial
