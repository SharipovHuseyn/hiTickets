---
phase: 03-payload-collection-schema
plan: "03"
subsystem: database
tags: [payload, collections, hotels, mongodb, schema, tdd]

# Dependency graph
requires:
  - phase: 03-payload-collection-schema
    provides: "Failing hotels.spec.ts test (RED) specifying Hotels schema shape"
provides:
  - "Hotels CollectionConfig at cms/src/collections/Hotels/config.ts"
  - "Hotels registered in payload.config.ts collections[] array"
  - "hotels.spec.ts GREEN (15 assertions, DATA-01)"
affects:
  - "Phase 5 (dump import script — writes to Hotels collection field names)"
  - "Phase 8 (hotel SERP pages — reads Hotels records for display)"
  - "Phase 10 (hotel detail pages — deep-links using Hotels.etgHotelId)"

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Read-only collection pattern: access.create/update/delete = () => false (NOT admin.readOnly which is UI-only)"
    - "Localized JSON fields: amenities and description use type='json' + localized=true for per-language ETG content"
    - "Non-localized JSON: photos uses type='json' without localized (URLs are locale-independent)"

key-files:
  created:
    - cms/src/collections/Hotels/config.ts
  modified:
    - cms/src/payload.config.ts

key-decisions:
  - "etgHotelId type is 'number' (overrides REQUIREMENTS.md which said text — CONTEXT.md decision)"
  - "coordinates uses 'lng' subfield (not 'lon') — matches ETG dump field names; Cities uses 'lon' but Hotels uses 'lng'"
  - "photos is NOT localized — photo URLs are locale-independent"
  - "amenities and description ARE localized — per-language content from ETG dump"
  - "isClosed is type='checkbox' — MongoDB stores boolean, not string"
  - "Hotels NOT added to seoPlugin — no SEO page for Hotels in v1"

patterns-established:
  - "Hotels collection pattern: group field 'coordinates' with lat/lng as direct children (no MongoDB nesting)"
  - "Access control via functions returning false — stronger than admin.readOnly (enforces at API level)"

requirements-completed: [DATA-01]

# Metrics
duration: 1min
completed: 2026-03-08
---

# Phase 3 Plan 03: Hotels Collection Schema Summary

**Hotels Payload collection with 10 fields (etgHotelId unique-indexed, name/amenities/description localized, photos non-localized, isClosed checkbox) — hotels.spec.ts GREEN with 15 assertions**

## Performance

- **Duration:** 1 min
- **Started:** 2026-03-08T13:18:32Z
- **Completed:** 2026-03-08T13:20:15Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- Created `cms/src/collections/Hotels/config.ts` with all 10 required fields matching DATA-01 specification
- Hotels registered in `payload.config.ts` collections array (import + collections[] entry)
- hotels.spec.ts turns GREEN with 15 passing assertions covering slug, admin group, access control, and all field types/options
- TypeScript compiles cleanly (tsc --noEmit passes)
- All 3 collection spec files GREEN simultaneously: cities (4), countries (4), hotels (15) = 23 total

## Task Commits

Each task was committed atomically:

1. **Task 1: Create Hotels collection config** - `55fc70e` (feat)
2. **Task 2: Register Hotels in payload.config.ts** - `5737003` (feat — committed in 03-02, confirmed present)

**Plan metadata:** (see final docs commit)

_Note: Task 2's payload.config.ts changes were already committed in 03-02 (anticipatory registration). This plan's execution confirmed the content was correct and all tests pass._

## Files Created/Modified
- `cms/src/collections/Hotels/config.ts` — Hotels CollectionConfig with 10 fields, read-only access, 'Отели' admin group
- `cms/src/payload.config.ts` — Hotels imported and added to collections[] array

## Decisions Made
- `etgHotelId` type is `'number'` (CONTEXT.md overrides REQUIREMENTS.md which said 'text') — ensures Phase 5 bulkWrite numeric comparisons work
- `coordinates` group uses `lng` subfield (not `lon`) — matches ETG API dump field names exactly; Cities collection uses `lon` but Hotels must use `lng`
- `photos` has NO `localized: true` — photo URLs are locale-independent, no translation needed
- `amenities` and `description` have `localized: true` — ETG provides per-language content dumps
- `isClosed` uses `type: 'checkbox'` — MongoDB stores boolean, not string
- Hotels NOT added to seoPlugin — no SEO page in v1

## Deviations from Plan

None - plan executed exactly as written.

(Note: payload.config.ts was pre-modified in plan 03-02 to include Hotels import and registration. Task 2 confirmed correctness rather than introducing changes. All verification criteria were met.)

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Phase 3 is complete: all 3 schema plans (01=RED tests, 02=Cities/Countries schema, 03=Hotels schema) executed
- All unit tests GREEN: cities.spec.ts (4), countries.spec.ts (4), hotels.spec.ts (15)
- TypeScript clean
- Phase 5 (dump import script) can now write to Hotels collection using the locked field names
- Phase 8 (hotel SERP) can read Hotels records
- etgHotelId has unique+index — MongoDB ready for upsert operations

## Self-Check: PASSED

- ✅ `cms/src/collections/Hotels/config.ts` — exists
- ✅ `cms/src/payload.config.ts` — contains Hotels import and registration
- ✅ hotels.spec.ts — 15 tests GREEN
- ✅ All 3 spec files — 23 tests GREEN
- ✅ TypeScript — compiles cleanly
- ✅ Task 1 commit `55fc70e` — confirmed in git log

---
*Phase: 03-payload-collection-schema*
*Completed: 2026-03-08*
