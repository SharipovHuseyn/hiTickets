# Phase 10: Frontend Hotel Service

**Status:** NOT STARTED
**Estimated:** 1 day
**Depends on:** Phase 8, Phase 9

---

## Goal

Frontend has API client, stores, and types for hotel data.

---

## Requirements

| ID | Description |
|----|-------------|
| FRONT-01 | API client and stores |
| TEST-01 | Frontend service unit/component/e2e regression coverage |

---

## Success Criteria

1. `HotelApiClient` class with `search()` and `getPage()` methods
2. `hotelSearchStore` Svelte store for search state
3. `hotelPageStore` Svelte store for hotel detail
4. TypeScript types synced from CMS
5. Frontend types include ETG-specific flags (`isPackage`, `bookHash`, residency-aware request params)
6. Unit tests validate client/store behavior for loading, errors, retries, and package-safe pricing mapping
7. Regression policy enforced: API contract adaptations require updating practical tests

---

## Deliverables

| File | Description |
|------|-------------|
| `frontend/src/lib/services/hotel-api.ts` | API client |
| `frontend/src/lib/stores/hotel-search.svelte.ts` | Search store |
| `frontend/src/lib/stores/hotel-page.svelte.ts` | Page store |
| `frontend/src/lib/types/hotels.ts` | Shared types |

---

## Execution Workflow (Mandatory)

- Base branch for this phase: `development`.
- Create a dedicated branch from `development`: `phase-10-frontend-service`.
- Switch to that branch and do all phase work there.
- After completing the full phase, make a phase commit.
- Merge the phase branch back into `development`.

```bash
git checkout development
git pull
git checkout -b phase-10-frontend-service
# phase work
git add <files>
git commit -m "phase 10: frontend hotel service"
git checkout development
git merge --no-ff phase-10-frontend-service
```

---

## Related

- [Tasks: Phase 10](./phase-10-tasks.md)
