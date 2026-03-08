---
phase: 03-payload-collection-schema
plan: "02"
subsystem: database
tags: [payload, collections, schema, etg, cities, countries, collapsible, vitest, tdd]

# Dependency graph
requires:
  - phase: 03-payload-collection-schema
    plan: "01"
    provides: "Failing vitest specs for Cities/Countries etgRegionId schema (REGION-01, REGION-02)"
provides:
  - "Cities collection with etgRegionId number field inside collapsible ETG section (REGION-01 GREEN)"
  - "Countries collection with etgRegionId number field inside collapsible ETG section (REGION-02 GREEN)"
  - "Both cities.spec.ts and countries.spec.ts passing GREEN (8 assertions total)"
affects:
  - "04-region-dump-script (consumes etgRegionId on Cities/Countries for region matching)"
  - "07-search-api (queries etgRegionId via payload.find where etgRegionId equals N)"

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "collapsible (not group) for ETG metadata — stored at document root, not nested in MongoDB"
    - "etgRegionId stored flat: query is WHERE etgRegionId = N (not etg.etgRegionId = N)"
    - "admin.initCollapsed: true keeps ETG section collapsed by default in Payload admin UI"

key-files:
  created: []
  modified:
    - cms/src/collections/Cities/config.ts
    - cms/src/collections/Countries/config.ts
    - cms/src/payload.config.ts

key-decisions:
  - "Used collapsible (not group) — collapsible is UI-only wrapper, fields stored at document root"
  - "ETG block appended to END of fields[] — does not interfere with existing fields"
  - "payload.config.ts Hotels registration included in Task 2 commit — Hotels config was already present from parallel work"

patterns-established:
  - "ETG metadata pattern: collapsible wrapper with initCollapsed: true, etgRegionId as number field with index: true"

requirements-completed: [REGION-01, REGION-02]

# Metrics
duration: 1min
completed: 2026-03-08
---

# Phase 3 Plan 02: Add etgRegionId to Cities and Countries Collections Summary

**Collapsible ETG section with indexed etgRegionId number field added to both Cities and Countries Payload collection configs — 8/8 assertions GREEN**

## Performance

- **Duration:** 1 min
- **Started:** 2026-03-08T13:18:29Z
- **Completed:** 2026-03-08T13:19:46Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- Added ETG collapsible section (type: 'collapsible', initCollapsed: true) to Cities collection
- Added ETG collapsible section (type: 'collapsible', initCollapsed: true) to Countries collection
- Both collections now have `etgRegionId` (number, index: true) queryable at document root (no nesting)
- cities.spec.ts: 4/4 GREEN (REGION-01), countries.spec.ts: 4/4 GREEN (REGION-02), hotels.spec.ts: 15/15 GREEN
- TypeScript compiles cleanly: `pnpm tsc --noEmit` passes with zero errors

## Task Commits

Each task was committed atomically:

1. **Task 1: Add etgRegionId collapsible to Cities config** - `66ec6a0` (feat)
2. **Task 2: Add etgRegionId collapsible to Countries config** - `5737003` (feat)

**Plan metadata:** (see final docs commit)

## Files Created/Modified
- `cms/src/collections/Cities/config.ts` - Added ETG collapsible section with etgRegionId at end of fields array
- `cms/src/collections/Countries/config.ts` - Added ETG collapsible section with etgRegionId at end of fields array
- `cms/src/payload.config.ts` - Registered Hotels collection (Hotels config was already present from parallel work in Plan 03)

## Decisions Made
- Used `type: 'collapsible'` (not `type: 'group'`) — collapsible is a UI-only wrapper; fields are stored at the document root in MongoDB, so `payload.find({ where: { etgRegionId: { equals: N } } })` works without path nesting
- Payload config Hotels registration committed with Task 2 — it was an unstaged diff from the prior Hotels collection creation (Plan 03 was already executed)

## Deviations from Plan

None - plan executed exactly as written.

The hotels.spec.ts showing GREEN (15/15) instead of the expected RED state is not a deviation from this plan — it indicates Plan 03 was already executed prior to this plan (commit `55fc70e` confirms Hotels collection was created). The success criteria for Plan 02 remain fully met.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- REGION-01 and REGION-02 complete — Phase 4 region dump script can now populate etgRegionId on matching cities/countries
- Phase 7 search API can resolve etgRegionId from cityCode via payload.find with direct field query
- All 23 tests in unit/collections/ suite are GREEN

## Self-Check

- ✅ `cms/src/collections/Cities/config.ts` — modified with ETG collapsible
- ✅ `cms/src/collections/Countries/config.ts` — modified with ETG collapsible
- ✅ Task 1 commit `66ec6a0` — confirmed in git log
- ✅ Task 2 commit `5737003` — confirmed in git log
- ✅ cities.spec.ts: 4/4 GREEN
- ✅ countries.spec.ts: 4/4 GREEN
- ✅ TypeScript: `pnpm tsc --noEmit` passes

## Self-Check: PASSED

---
*Phase: 03-payload-collection-schema*
*Completed: 2026-03-08*
