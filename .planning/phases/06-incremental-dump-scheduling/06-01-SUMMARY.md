---
plan: 06-01
completed_at: "2026-03-08"
tasks_completed: 2
files_modified:
  - cms/package.json
  - cms/tests/unit/etg/incremental-import.spec.ts
---

# Summary: 06-01 — Wave 0: Failing test stubs + package.json entry

## What was done

**Task 1:** Added `etg:import-hotels-incremental` script to `cms/package.json` following the same `cross-env NODE_OPTIONS=--no-deprecation tsx` pattern.

**Task 2:** Created `cms/tests/unit/etg/incremental-import.spec.ts` with 8 real failing test cases covering:
- `resolveTargetDate`: valid passthrough, yesterday default, invalid-date throw
- `parseIncrementalRecord`: active record (isDeleted: false), deleted record (isDeleted: true)
- `buildIncrementalOps`: active → upsert:true, deleted → upsert:false + isClosed:true, mixed array

RED state confirmed: tests fail with `Cannot find module` (implementation file does not exist yet).

## Key facts

- Test imports from `@/integrations/etg/scripts/import-hotels-incremental` (module to be created in 06-02)
- 8 test cases total, all real `expect()` assertions — none skipped
- `EtgIncrementalRecord` type exported from implementation (imported in tests)

## Commit

`25cd9f3 test(06-01): add failing stubs for incremental import pure functions + package.json script entry`
