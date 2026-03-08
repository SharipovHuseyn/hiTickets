---
phase: 05-full-hotel-dump-import
plan: 01
subsystem: testing
tags: [vitest, tdd, ndjson, mongodb, etg, typescript, bulkwrite]

# Dependency graph
requires:
  - phase: 04-region-mapping
    provides: fzstd installed, TDD RED stub pattern established (test(04-01) commit pattern)
  - phase: 03-payload-collection-schema
    provides: Hotels collection with localized fields (name.en, name.ru, amenities.*, description.*)
provides:
  - Failing unit test stubs for parseNdjsonChunk, buildHotelDocument, buildBulkOperations, flushBatch
  - import-hotels.ts skeleton with exported stub functions (throws 'not implemented')
  - etg:import-hotels script entry in cms/package.json
  - Behavior contracts pinned via 28 failing tests — RED state ready for Wave 1 implementation
affects:
  - 05-02 (Wave 1 implementation turns these tests GREEN)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "TDD Wave 0: stub exports + failing tests pin contracts before implementation"
    - "Inline mock db parameter for flushBatch tests (no Vitest mocking library needed)"
    - "Dot-notation keys in $set document (coordinates.lat, name.en) for Payload group/locale fields"

key-files:
  created:
    - cms/src/integrations/etg/scripts/import-hotels.ts
    - cms/tests/unit/etg/hotel-import.spec.ts
  modified:
    - cms/package.json

key-decisions:
  - "process.exit() in importHotels() entry point causes vitest 'Unhandled Rejection' warning — cosmetic noise only; tests fail as intended, import resolution confirmed working"
  - "28 tests written (exceeds minimum of 15) to fully cover all edge cases per <behavior> spec"
  - "EtgHotelRecord interface placed in import-hotels.ts and exported (re-used by test as type import)"

patterns-established:
  - "Wave 0 pattern: create skeleton + failing tests; Wave 1 implements to GREEN"
  - "inline mock db for flushBatch: pass db as explicit parameter to avoid global payload dependency in unit tests"

requirements-completed: [DATA-02]

# Metrics
duration: 5min
completed: 2026-03-08
---

# Phase 05 Plan 01: Hotel Dump Import TDD Wave 0 Summary

**28 failing unit tests pinning NDJSON chunk parsing, locale-aware MongoDB $set mapping, bulk operation building, and error-swallowing flushBatch contracts — RED state confirmed, ready for Wave 1 implementation**

## Performance

- **Duration:** ~5 min (continuation agent — Task 1 already done)
- **Started:** 2026-03-08T19:22:00Z (continuation)
- **Completed:** 2026-03-08T19:26:13Z
- **Tasks:** 3 (Task 1 previously committed as 48d02c0; Tasks 2 & 3 completed here)
- **Files modified:** 3

## Accomplishments
- `import-hotels.ts` skeleton created with 4 exported pure function stubs + EtgHotelRecord interface
- 28 failing tests written covering all four functions with full edge-case coverage (>15 required)
- RED state confirmed: all 28 tests fail with "not implemented", import resolution works (not "module not found")
- Existing test suite unaffected: 22 tests across config.spec.ts, http-client.spec.ts, region-mapping.spec.ts still pass

## Task Commits

Each task was committed atomically:

1. **Task 1: Add etg:import-hotels script to cms/package.json** - `48d02c0` (chore)
2. **Task 2: Create import-hotels.ts skeleton with stub exports** - `7f1d940` (feat)
3. **Task 3: Write failing test stubs for all four pure functions** - `81ed02d` (test)

**Plan metadata:** (docs commit — see below)

_Note: This is a TDD plan — RED phase only. GREEN phase is Plan 02._

## Files Created/Modified
- `cms/package.json` - Added `etg:import-hotels` tsx script entry (mirrors etg:map-regions pattern)
- `cms/src/integrations/etg/scripts/import-hotels.ts` - Script skeleton with 4 exported stub functions + EtgHotelRecord type + importHotels() entry stub
- `cms/tests/unit/etg/hotel-import.spec.ts` - 28 failing unit tests for all 4 pure functions

## Decisions Made
- `process.exit()` in the module's entry point triggers a vitest "Unhandled Rejection" warning when vitest intercepts `process.exit(0)`. This is cosmetic noise — all 28 tests fail correctly with "not implemented". Wave 1 implementation will not be affected since tests import only the pure exported functions, not the entry point behavior.
- Went with 28 tests (plan required ≥15) to fully cover the `<behavior>` spec including all isLast edge cases, both locale variants, null vs undefined distinction, and all four flushBatch behaviors.
- `AnyBulkWriteOperation` imported as `import type` from `mongodb` — this is a type-only erasable import; vite/esbuild strips it at bundle time so no runtime resolution needed. The mongodb package is transitively available via `@payloadcms/db-mongodb` but not directly installed — `import type` avoids the issue cleanly.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Discovered `import-hotels.ts` was already present as untracked file**
- **Found during:** Task 2
- **Issue:** The skeleton file existed on disk but was not committed — it was created outside of Task 1's commit scope
- **Fix:** Verified file content matched plan spec exactly (all 4 exports, correct stub bodies, correct JSDoc), then committed as Task 2
- **Files modified:** cms/src/integrations/etg/scripts/import-hotels.ts
- **Verification:** All exports confirmed via `grep -E "^export (function|interface|async)"`, content matches plan template exactly
- **Committed in:** 7f1d940 (Task 2 commit)

---

**Total deviations:** 1 auto-handled (file pre-existed, verified and committed as-is)
**Impact on plan:** Zero scope creep — file matched spec exactly. Task 2 execution was verify-and-commit rather than create-and-commit.

## Issues Encountered

- `pnpm --filter cms tsx --no-emit` did not work (pnpm workspace filter expects workspace packages, cms is in a separate non-workspace directory). Used `node_modules/.bin/vitest run` directly within the cms directory instead. The verify criterion was adapted: ran the test suite itself to confirm import resolution works (tests fail with "not implemented", not "module not found").
- `tsc --noEmit` reports `Cannot find module 'mongodb'` because mongodb is only in the `.pnpm` internal store. Since the import is `import type` (type-erased), vitest/vite handles it correctly at bundle time — this is not a functional issue.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- RED state confirmed: 28 failing tests, all with "not implemented" errors
- Wave 1 (Plan 02) can proceed immediately to implement the 4 pure functions
- Existing tests unaffected (22 passing, 0 regressions)
- Function signatures pinned: `parseNdjsonChunk`, `buildHotelDocument`, `buildBulkOperations`, `flushBatch`

## Self-Check: PASSED

- ✅ `cms/src/integrations/etg/scripts/import-hotels.ts` exists on disk
- ✅ `cms/tests/unit/etg/hotel-import.spec.ts` exists on disk
- ✅ `.planning/phases/05-full-hotel-dump-import/05-01-SUMMARY.md` exists on disk
- ✅ Commit `48d02c0` (Task 1) found in git log
- ✅ Commit `7f1d940` (Task 2) found in git log
- ✅ Commit `81ed02d` (Task 3) found in git log
- ✅ 28 tests fail with "not implemented" (RED state confirmed, not "module not found")
- ✅ 22 existing tests pass (no regressions)

---
*Phase: 05-full-hotel-dump-import*
*Completed: 2026-03-08*
