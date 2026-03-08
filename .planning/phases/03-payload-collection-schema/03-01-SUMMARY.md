---
phase: 03-payload-collection-schema
plan: "01"
subsystem: testing
tags: [vitest, tdd, payload, collections, cities, countries, hotels, schema]

# Dependency graph
requires: []
provides:
  - "Failing test suite specifying etgRegionId schema for Cities (REGION-01)"
  - "Failing test suite specifying etgRegionId schema for Countries (REGION-02)"
  - "Failing test suite specifying full Hotels collection schema (DATA-01)"
  - "cms/tests/unit/collections/ directory with three RED spec files"
affects:
  - "03-02 (Cities/Countries schema changes — must make cities/countries tests GREEN)"
  - "03-03 (Hotels collection creation — must make hotels tests GREEN)"

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "TDD RED phase: test files import collection config objects directly, no Payload instance needed"
    - "Hotels import error is intentional RED state — test suite error is a valid failure signal"
    - "CollapsibleField / NumberField type guards used to search nested fields"

key-files:
  created:
    - cms/tests/unit/collections/cities.spec.ts
    - cms/tests/unit/collections/countries.spec.ts
    - cms/tests/unit/collections/hotels.spec.ts
  modified: []

key-decisions:
  - "Hotels import error (module not found) is the correct RED signal — no placeholder file needed"
  - "findField / findSubField helpers scoped to hotels.spec.ts — not shared util, tests are self-contained"
  - "Type guard pattern `(f): f is CollapsibleField => 'type' in f && f.type === 'collapsible'` used for collapsible lookup"

patterns-established:
  - "Collection spec pattern: import config directly, assert on fields array shape"
  - "Nested field lookup: find collapsible first, then search its fields[] for named subfield"

requirements-completed: [REGION-01, REGION-02, DATA-01]

# Metrics
duration: 1min
completed: 2026-03-08
---

# Phase 3 Plan 01: Failing Schema Tests for Cities, Countries, Hotels Summary

**Three RED vitest spec files asserting ETG schema shape on Cities, Countries, and Hotels collection configs — import-only, no DB required**

## Performance

- **Duration:** 1 min
- **Started:** 2026-03-08T13:14:44Z
- **Completed:** 2026-03-08T13:16:15Z
- **Tasks:** 1
- **Files modified:** 3

## Accomplishments
- Written three failing test files under `cms/tests/unit/collections/` specifying the exact schema required by Phase 3
- Cities and Countries specs each have 4 RED assertions for the ETG collapsible field group containing `etgRegionId`
- Hotels spec fails with a module import error — intentional RED: collection file doesn't exist yet
- All tests import collection configs directly (TypeScript objects) — zero runtime dependencies on Payload or MongoDB

## Task Commits

Each task was committed atomically:

1. **Task 1: Write failing schema tests for Cities, Countries, and Hotels** - `35a70df` (test)

**Plan metadata:** (see final docs commit)

_Note: TDD RED phase — 1 commit (test only). GREEN phase commits will follow in Plans 02 and 03._

## Files Created/Modified
- `cms/tests/unit/collections/cities.spec.ts` - 4 RED assertions: collapsible ETG section with etgRegionId (REGION-01)
- `cms/tests/unit/collections/countries.spec.ts` - 4 RED assertions: collapsible ETG section with etgRegionId (REGION-02)
- `cms/tests/unit/collections/hotels.spec.ts` - 14 RED assertions: Hotels slug, admin group, access control, all schema fields (DATA-01)

## Decisions Made
- Hotels test file imports from `@/collections/Hotels/config` which does not exist — import failure is the correct RED state; no placeholder stub created
- `findField` / `findSubField` helpers defined inline in hotels.spec.ts rather than extracted to a shared util — each spec file is fully self-contained

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Plan 02 (Cities + Countries schema changes) will implement the ETG collapsible group and make cities.spec.ts + countries.spec.ts GREEN
- Plan 03 (Hotels collection creation) will create Hotels config and make hotels.spec.ts GREEN
- Test command: `pnpm --filter cms vitest run tests/unit/collections/`

## Self-Check: PASSED

- ✅ `cms/tests/unit/collections/cities.spec.ts` — exists
- ✅ `cms/tests/unit/collections/countries.spec.ts` — exists
- ✅ `cms/tests/unit/collections/hotels.spec.ts` — exists
- ✅ `cms/tests/unit/collections/` commit `35a70df` — confirmed in git log

---
*Phase: 03-payload-collection-schema*
*Completed: 2026-03-08*
