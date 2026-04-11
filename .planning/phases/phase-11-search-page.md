# Phase 11: Frontend Hotel Search Page

**Status:** NOT STARTED
**Estimated:** 2 days
**Depends on:** Phase 10

---

## Goal

`/hotels/search` page wired to live CMS data.

---

## Requirements

| ID | Description |
|----|-------------|
| FRONT-02 | Search page wiring |
| FRONT-03 | Search results rendering |
| TEST-01 | Search UX tests with non-regression guarantees |

---

## Success Criteria

1. Search form: city autocomplete, date picker, guests
2. Form submission calls `HotelApiClient.search()`
3. Results rendered using `HotelSearchResultCard`
4. Loading/error/empty states
5. URL params sync (shareable URLs)
6. Package-only rates (`isPackage`) render without standalone hotel price
7. Unit/component tests cover form-state transitions, validation, and rendering policies
8. E2E test validates critical user flow and protects against regressions in search journey

---

## Deliverables

| File | Description |
|------|-------------|
| `frontend/src/routes/hotels/search/+page.server.ts` | Server load |
| `frontend/src/routes/hotels/search/+page.svelte` | Page (wire existing) |

---

## Execution Workflow (Mandatory)

- Base branch for this phase: `development`.
- Create a dedicated branch from `development`: `phase-11-search-page`.
- Switch to that branch and do all phase work there.
- After completing the full phase, make a phase commit.
- Merge the phase branch back into `development`.

```bash
git checkout development
git pull
git checkout -b phase-11-search-page
# phase work
git add <files>
git commit -m "phase 11: frontend hotel search page"
git checkout development
git merge --no-ff phase-11-search-page
```

---

## Related

- [Tasks: Phase 11](./phase-11-tasks.md)
