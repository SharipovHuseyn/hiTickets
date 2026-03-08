---
phase: 02-etg-provider-transformers
plan: 03
subsystem: api
tags: [etg, redis, caching, hotel-provider, http-client]

# Dependency graph
requires:
  - phase: 02-etg-provider-transformers
    provides: "types.ts (ETG types), transformers.ts (transformSerpResponse, transformHotelPageResponse), provider.spec.ts (4 failing RED tests)"
  - phase: 01-etg-core-setup
    provides: "EtgHttpClient, etgConfig, EtgConfig types"
provides:
  - "HotelProvider class with Redis-cached searchSerp() and getHotelPage() methods"
  - "hotelProvider singleton ready for Phase 7/8 API route consumption"
  - "Full ETG barrel re-export (etg/index.ts) including all Phase 2 types and functions"
  - "Fixed EtgHttpClient JSON parsing (text() + JSON.parse fallback instead of content-type sniffing)"
affects:
  - phase-07-hotel-serp-api
  - phase-08-hotel-page-api

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Constructor injection for testability: EtgHttpClient default + override in HotelProvider"
    - "Redis cache key: sorted-JSON base64 slice(0,24) prefix strategy"
    - "JSON parsing via response.text() + JSON.parse() fallback — resilient to missing content-type"

key-files:
  created:
    - cms/src/integrations/etg/providers/hotel/index.ts
  modified:
    - cms/src/integrations/etg/index.ts
    - cms/src/integrations/etg/core/http-client.ts

key-decisions:
  - "SERP cache TTL = 900s (15 min), HP cache TTL = 600s (10 min) — locked per ETG-03/ETG-04"
  - "Cache key format: etg:serp:{base64(sortedJSON).slice(0,24)} and etg:hp:{...}"
  - "EtgHttpClient always JSON.parse with text fallback — ETG API is JSON-only"
  - "hotelProvider singleton exported from etg/index.ts barrel for Phase 7/8 consumption"

patterns-established:
  - "Provider pattern: Redis L1 get → return cached | fetch + transform + set → return"
  - "EtgHttpClient JSON parsing: text() + JSON.parse catch — no content-type dependency"

requirements-completed: [ETG-03, ETG-04]

# Metrics
duration: 2min
completed: 2026-03-08
---

# Phase 2 Plan 03: HotelProvider Summary

**Redis-cached HotelProvider with searchSerp(900s) and getHotelPage(600s), ETG barrel updated, all 13 ETG hotel tests green**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-08T11:19:54Z
- **Completed:** 2026-03-08T11:22:40Z
- **Tasks:** 2 (GREEN + barrel update)
- **Files modified:** 3

## Accomplishments
- `HotelProvider` class implemented with Redis-backed `searchSerp()` (900s TTL) and `getHotelPage()` (600s TTL)
- `hotelProvider` singleton exported and wired into the ETG barrel (`etg/index.ts`)
- All 4 provider tests now pass (ETG-03, ETG-04 requirements satisfied)
- Full suite: 81 unit/integration tests pass, 0 new failures vs baseline

## Task Commits

Each task was committed atomically:

1. **GREEN + barrel update** - `7aaecca` (feat: implement HotelProvider with Redis-cached SERP and HP methods)

**Plan metadata:** _(to be added)_

## Files Created/Modified
- `cms/src/integrations/etg/providers/hotel/index.ts` - HotelProvider class + hotelProvider singleton (created)
- `cms/src/integrations/etg/index.ts` - Phase 2 barrel re-exports added
- `cms/src/integrations/etg/core/http-client.ts` - JSON parsing fix (text() + JSON.parse fallback)

## Decisions Made
- **SERP TTL = 900s, HP TTL = 600s** — per plan spec, locked in ETG-03/ETG-04
- **Cache key format** — `etg:{type}:{base64(sortedJSON).slice(0,24)}` as specified in research notes
- **EtgHttpClient parsing fix** — switched from content-type sniffing to `text() + JSON.parse()` because test mocks use `new Response(body)` which returns `text/plain` by default in Node.js; real ETG API always returns JSON anyway

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed EtgHttpClient content-type sniffing causing JSON parse failure**
- **Found during:** GREEN phase (provider cache-miss tests failing)
- **Issue:** `EtgHttpClient.request()` only called `response.json()` when `content-type: application/json` was present. Test mocks use `new Response(jsonBody, { status: 200 })` which produces `content-type: text/plain;charset=UTF-8` in Node.js. This caused the client to fall back to `response.text()`, returning a string instead of parsed JSON, causing transformers to return empty results.
- **Fix:** Replaced content-type check with `response.text()` + `JSON.parse()` with text fallback. ETG API is JSON-only (client sends `Accept: application/json`), so this is correct behavior in both test and production.
- **Files modified:** `cms/src/integrations/etg/core/http-client.ts`
- **Verification:** All 7 http-client tests still pass; all 4 provider tests now pass
- **Committed in:** 7aaecca (same task commit)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Bug fix required for correctness — provider tests could not pass without it. No scope creep.

## Issues Encountered
- `tests/int/api.int.spec.ts` fails due to `ioredis ECONNREFUSED 127.0.0.1:6379` — pre-existing infrastructure test requiring live Redis server. Present before this plan and unrelated to our changes.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- `hotelProvider` singleton and `HotelProvider` class available from `@/integrations/etg`
- ETG-03 and ETG-04 requirements fulfilled
- Phase 2 complete — all 3 plans executed (types → transformers → provider)
- Ready for Phase 7 (hotel SERP API route) and Phase 8 (hotel page API route)

---
*Phase: 02-etg-provider-transformers*
*Completed: 2026-03-08*
