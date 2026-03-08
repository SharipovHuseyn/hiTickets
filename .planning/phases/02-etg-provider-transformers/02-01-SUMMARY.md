---
phase: 02-etg-provider-transformers
plan: 01
subsystem: testing
tags: [vitest, tdd, etg, hotel, types, typescript]

# Dependency graph
requires:
  - phase: 01-etg-core-setup
    provides: EtgHttpClient, etgConfig, redisCache mock pattern
provides:
  - Failing test stubs for ETG-03, ETG-04, ETG-05, ETG-06, TEST-01, TEST-02
  - Raw ETG API types (RawSerpResponse, RawHotelPageResponse, etc.)
  - Normalized output types (HotelSearchResult, NormalizedRate, HotelPageResult)
  - SerpRequestParams and HotelPageRequestParams request types
affects:
  - 02-02-PLAN (implements transformers to make transformers.spec.ts green)
  - 02-03-PLAN (implements HotelProvider to make provider.spec.ts green)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "TDD Wave 0: failing stubs exist before production code implementation"
    - "vi.mock() hoisting pattern for redisCache and etgConfig in provider tests"
    - "vi.stubGlobal('fetch') for HTTP mocking in unit tests"

key-files:
  created:
    - cms/src/integrations/etg/providers/hotel/types.ts
    - cms/tests/unit/etg/hotel/transformers.spec.ts
    - cms/tests/unit/etg/hotel/provider.spec.ts
  modified: []

key-decisions:
  - "NormalizedRate.matchHash is '' (empty string) placeholder — hotel page response doesn't include it; carried from SERP in Phase 8"
  - "ETG cache TTLs: SERP=900s (15min), HP=600s (10min) — encoded in test assertions"
  - "Cache key prefixes: etg:serp:* and etg:hp:* — encoded in test assertions via stringMatching"
  - "boardType field mapped from raw meal field (ro/breakfast/bb/hb/fb/ai) — Wave 1 must implement this mapping"

patterns-established:
  - "Wave 0 TDD pattern: write failing stubs first, Wave 1 makes them green"
  - "vi.mock hoisting before dynamic import for mocking order correctness in ESM"

requirements-completed: [ETG-03, ETG-04, ETG-05, ETG-06, TEST-01, TEST-02]

# Metrics
duration: 2min
completed: 2026-03-08
---

# Phase 02 Plan 01: ETG Provider Transformers — Wave 0 Failing Test Stubs

**Vitest TDD stubs (9 transformer tests + 4 provider cache tests) and complete ETG hotel type definitions — Wave 0 RED state before implementation**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-08T11:12:29Z
- **Completed:** 2026-03-08T11:14:18Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- Created `types.ts` with all raw ETG API shapes (SERP + Hotel Page) and normalized output types ready for Phase 7+ consumers
- Wrote `transformers.spec.ts` with 9 failing test cases covering SERP normalization (ETG-05, TEST-01) and Hotel Page transformation (ETG-06, TEST-02)
- Wrote `provider.spec.ts` with 4 failing test cases covering HotelProvider Redis cache hit/miss for both searchSerp and getHotelPage (ETG-03, ETG-04)
- Confirmed RED state: test runner reports 2 failed suites due to missing imports (transformers.ts and providers/hotel/index.ts do not exist yet)

## Task Commits

Each task was committed atomically:

1. **Task 1: Create types.ts with raw ETG types + normalized output types** - `a7ffc7e` (feat)
2. **Task 2: Write failing test stubs — transformers.spec.ts and provider.spec.ts** - `77b7853` (test)

**Plan metadata:** (docs commit — see below)

## Files Created/Modified
- `cms/src/integrations/etg/providers/hotel/types.ts` — Raw ETG API shapes (RawSerpResponse, RawSerpHotel, RawHotelPageResponse, etc.) + normalized output types (HotelSearchResult, NormalizedRate, HotelPageResult) + request param types
- `cms/tests/unit/etg/hotel/transformers.spec.ts` — 9 failing test stubs for transformSerpResponse and transformHotelPageResponse
- `cms/tests/unit/etg/hotel/provider.spec.ts` — 4 failing test stubs for HotelProvider cache hit/miss behavior

## Decisions Made
- `NormalizedRate.matchHash` is `''` empty string placeholder — hotel page response doesn't return match_hash; it's carried forward from SERP in Phase 8
- ETG cache TTLs encoded in test assertions: SERP=900s, HP=600s
- Cache key prefix pattern `etg:serp:*` / `etg:hp:*` encoded in test assertions — Wave 1 must match exactly
- `boardType` field maps raw `meal` values (ro/breakfast/bb/hb/fb/ai) — Wave 1 transformer must implement this mapping

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Wave 0 RED state confirmed: both spec files fail on missing module imports
- Wave 1 plans (02-02 and 02-03) implement production code (transformers.ts and providers/hotel/index.ts) to make these tests green
- All type contracts are established — Wave 1 implementors should not redefine types, only implement functions

---
*Phase: 02-etg-provider-transformers*
*Completed: 2026-03-08*
