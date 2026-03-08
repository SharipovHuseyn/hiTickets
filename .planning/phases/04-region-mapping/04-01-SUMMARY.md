---
phase: 04-region-mapping
plan: 01
subsystem: testing
tags: [vitest, tdd, fzstd, zstd, etg, region-mapping, haversine]

# Dependency graph
requires:
  - phase: 03-payload-collection-schema
    provides: etgRegionId field on Cities/Countries collections
provides:
  - "fzstd@0.1.1 installed in cms workspace (pure JS Zstd decompression)"
  - "Failing unit test stubs for haversineKm, matchByName, applyOverrides (RED phase)"
  - "etg:map-regions npm script entry in cms/package.json"
affects: [04-region-mapping]

# Tech tracking
tech-stack:
  added: [fzstd@0.1.1]
  patterns: ["TDD RED phase — tests import from not-yet-created map-regions.ts to pin function signatures"]

key-files:
  created:
    - cms/tests/unit/etg/region-mapping.spec.ts
  modified:
    - cms/package.json
    - cms/pnpm-lock.yaml

key-decisions:
  - "Used fzstd@0.1.1 (pure JS) not @mongodb-js/zstd or node-zstd (require native build toolchain)"
  - "10 test cases across 3 describe blocks — exceeds the minimum 8 required by plan"
  - "Cities-first precedence documented in applyOverrides test comment for clarity"

patterns-established:
  - "TDD RED: test file imports from non-existent module to confirm wire-up before implementation"

requirements-completed: [REGION-03]

# Metrics
duration: 3min
completed: 2026-03-08
---

# Phase 4 Plan 01: Region Mapping TDD RED — Summary

**fzstd@0.1.1 installed and 10 failing test stubs written for haversineKm, matchByName, and applyOverrides using Vitest — RED state confirmed with "Failed to resolve import" on the not-yet-created map-regions.ts**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-08T18:39:18Z
- **Completed:** 2026-03-08T18:42:53Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- fzstd@0.1.1 added to cms dependencies (pure JS Zstd — no native toolchain needed)
- etg:map-regions convenience script added to cms/package.json following existing pattern
- 10 failing test stubs created across haversineKm (3), matchByName (3), applyOverrides (4) describe blocks
- RED state confirmed: all tests fail with "Failed to resolve import" — Wave 1 can start with clear contracts

## Task Commits

Each task was committed atomically:

1. **Task 1: Install fzstd dependency** - `f88cfa9` (chore)
2. **Task 2: Write failing test stubs** - `35bfbb9` (test — TDD RED)

**Plan metadata:** (docs commit follows)

_Note: TDD RED phase — 2 commits as expected (chore + test). GREEN commits will follow in Plan 02._

## Files Created/Modified
- `cms/tests/unit/etg/region-mapping.spec.ts` - 10 failing unit test stubs for haversineKm, matchByName, applyOverrides
- `cms/package.json` - Added fzstd@0.1.1 dependency + etg:map-regions script entry
- `cms/pnpm-lock.yaml` - Updated lockfile after fzstd install

## Decisions Made
- Used `fzstd@0.1.1` (pure JS Zstd) as confirmed project decision — avoids native build toolchain requirements of alternatives
- 10 test cases written (plan required ≥8): 3 haversine, 3 matchByName, 4 applyOverrides (precedence test is valuable contract)
- `applyOverrides` cities-over-countries precedence documented in test comment for Wave 1 implementer clarity

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
- pnpm workspace root (`--filter cms`) command failed — no root pnpm workspace.yaml exists; ran pnpm directly in cms/ directory instead (Rule 3 auto-fix)
- `api.int.spec.ts` is a pre-existing failure (requires running API server) — not caused by our changes; confirmed by checking before/after test run

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Ready for Phase 04 Plan 02 (Wave 1: implement haversineKm, matchByName, applyOverrides in map-regions.ts)
- Test contracts are pinned — implementer has unambiguous function signatures and behavior expectations
- No blockers

---
*Phase: 04-region-mapping*
*Completed: 2026-03-08*

## Self-Check: PASSED
- ✅ `cms/tests/unit/etg/region-mapping.spec.ts` exists on disk
- ✅ `cms/package.json` exists on disk
- ✅ Commit `f88cfa9` (chore: fzstd install) found in git log
- ✅ Commit `35bfbb9` (test: RED stubs) found in git log
