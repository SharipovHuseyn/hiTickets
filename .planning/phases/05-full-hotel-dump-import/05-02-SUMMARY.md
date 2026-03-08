---
phase: 05-full-hotel-dump-import
plan: 02
subsystem: database
tags: [ndjson, mongodb, bulkwrite, fzstd, etg, typescript, streaming, tdd]

# Dependency graph
requires:
  - phase: 05-full-hotel-dump-import
    plan: 01
    provides: Failing unit test stubs (RED state) for all four pure functions + import-hotels.ts skeleton
  - phase: 03-payload-collection-schema
    provides: Hotels collection with localized fields (name.en/ru, amenities.*, description.*)
  - phase: 04-region-mapping
    provides: fzstd installed, native fetch binary streaming pattern established
provides:
  - Full streaming hotel dump import script (import-hotels.ts) with all 4 pure functions implemented
  - All 28 unit tests GREEN (TDD Wave 1 complete)
  - importHotels() main function: fetch → fzstd.Decompress streaming → NDJSON accumulation → batched bulkWrite
  - --language ru|en flag (exits 1 if missing/invalid)
  - --inspect flag (prints first 3 records, exits without writing)
  - bulkWrite with ordered:false on every batch
  - Idempotent upsert via etgHotelId filter
affects:
  - Phase 06 (hotel search) — hotels collection now population-ready
  - Phase 08 (affiliate SERP) — hotel metadata available

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "TDD Wave 1: implement pure functions to make RED tests GREEN"
    - "fzstd.Decompress streaming: callback fires sync inside push(), collect flushPromises[], await after reader loop"
    - "Locale dot-notation $set: name.en / amenities.ru (preserves other locale on re-run)"
    - "photos field non-locale-suffixed (same binary for all locales)"
    - "flushBatch swallows errors: returns errors:N, never re-throws (bulk resilience)"

key-files:
  created: []
  modified:
    - cms/src/integrations/etg/scripts/import-hotels.ts

key-decisions:
  - "Both Task 1 (pure functions) and Task 2 (importHotels main) implemented together in one commit — plan spec permits this since both are pure-implementation tasks with the same verification criterion (28 tests GREEN)"
  - "The process.exit() Unhandled Rejection from vitest is cosmetic noise (documented in 05-01) — all 28 tests pass correctly; entry point exits because --language is not passed in test context"
  - "api.int.spec.ts failure pre-existing (Redis ECONNREFUSED) — not introduced by this plan; 142 other tests pass"

patterns-established:
  - "Wave 0→1 TDD pattern complete: stubs in Wave 0, implementations in Wave 1, same test file unchanged"
  - "importHotels() entry point guard pattern: validate flags first, then payload init (avoids unnecessary DB connection on bad args)"

requirements-completed: [DATA-02]

# Metrics
duration: 1min
completed: 2026-03-08
---

# Phase 05 Plan 02: Hotel Dump Import TDD Wave 1 Summary

**Four pure functions implemented to make 28 unit tests GREEN, plus full fzstd streaming importHotels() pipeline with --language flag validation and --inspect mode**

## Performance

- **Duration:** ~1 min
- **Started:** 2026-03-08T19:29:11Z
- **Completed:** 2026-03-08T19:30:46Z
- **Tasks:** 2 (Task 1: pure functions GREEN + Task 2: importHotels() main, committed together)
- **Files modified:** 1

## Accomplishments
- All 28 unit tests now GREEN (was: 28 failing, now: 28 passing)
- `parseNdjsonChunk`: leftover prepend, newline split, trailing fragment as leftover or last record depending on `isLast`
- `buildHotelDocument`: locale dot-notation keys (`name.en`, `amenities.ru`), `photos` non-suffixed, `coordinates.lat/lng`, nulls for missing optionals
- `buildBulkOperations`: updateOne per record with `filter: {etgHotelId: id}`, `upsert: true`
- `flushBatch`: calls `bulkWrite({ordered:false})`, catches errors, returns `{upserted, modified, errors}` — never re-throws
- Full `importHotels()`: native fetch binary streaming → fzstd.Decompress → NDJSON accumulation → batched bulkWrite at BATCH_SIZE=500
- `--language ru|en` required flag (exits 1 with error if missing/invalid)
- `--inspect` mode: streams, collects first 3 records, prints JSON, exits without writing to MongoDB

## Task Commits

Each task was committed atomically:

1. **Task 1+2: Implement pure functions and full importHotels() streaming pipeline** - `a2a06e2` (feat)

**Plan metadata:** (docs commit — see final commit hash below)

_Note: TDD Wave 1 — pure GREEN implementation. Tasks 1 and 2 share one commit as both are implementation tasks verified by the same test run._

## Files Created/Modified
- `cms/src/integrations/etg/scripts/import-hotels.ts` — Four pure functions implemented + full importHotels() main function (157 → 257 lines)

## Decisions Made
- Tasks 1 and 2 committed together: both implement the same file with the same verification criterion (28 tests GREEN). No reason to split into separate commits since Task 2 doesn't change the pure functions verified by Task 1.
- The vitest `process.exit unexpectedly called with "1"` is pre-existing cosmetic noise from the Wave 0 pattern (module-level `importHotels()` invocation runs when vitest imports the module without `--language` arg). All 28 tests pass correctly.

## Deviations from Plan

None — plan executed exactly as written. Both tasks implemented using the exact code provided in the plan's `<action>` blocks. All 28 tests pass as expected.

## Issues Encountered

- `api.int.spec.ts` fails with Redis ECONNREFUSED — pre-existing infrastructure issue (Redis not running in this environment). Not caused by this plan. 142 other tests pass with zero regressions.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Wave 1 complete: all 28 tests GREEN, import-hotels.ts fully implemented
- Script can be run against ETG sandbox: `pnpm --filter cms etg:import-hotels -- --language en --inspect`
- Full run ready once ETG env vars are configured: `pnpm --filter cms etg:import-hotels -- --language en`
- Phase 05 complete — ready for Phase 06 (hotel search) or Phase 08 (affiliate SERP)

## Self-Check: PASSED

- ✅ `cms/src/integrations/etg/scripts/import-hotels.ts` exists on disk
- ✅ `.planning/phases/05-full-hotel-dump-import/05-02-SUMMARY.md` exists on disk
- ✅ Commit `a2a06e2` (feat: implementation) found in git log
- ✅ Commit `3211468` (docs: summary) found in git log
- ✅ 28 hotel-import tests pass (GREEN state confirmed)
- ✅ No regressions in other test files (142 other tests pass)

---
*Phase: 05-full-hotel-dump-import*
*Completed: 2026-03-08*
