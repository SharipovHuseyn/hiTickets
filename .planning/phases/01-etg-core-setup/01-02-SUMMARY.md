---
phase: 01-etg-core-setup
plan: 02
subsystem: api
tags: [etg, worldota, http-client, basic-auth, typescript, vitest, tdd, fetch, abort-controller]

# Dependency graph
requires:
  - phase: 01-etg-core-setup
    provides: EtgConfig interface and etgConfig singleton (from Plan 01)
provides:
  - EtgHttpClient class with POST-only Basic Auth transport
  - EtgRequestOptions interface (body + optional timeout override)
  - EtgHttpResponse<T> interface (ok, status, statusText, data, duration)
  - test-connection.ts sandbox verification script
  - index.ts re-exports for all ETG-01 + ETG-02 symbols
affects:
  - All phases that call ETG API (Phase 2 HotelProvider, Phase 3+ search)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Pre-computed auth header in constructor: Buffer.from(keyId:apiKey).toString('base64')"
    - "AbortController + setTimeout timeout pattern (mirrors travelpayouts HttpClient)"
    - "POST-only client: no method parameter — simplicity by design"
    - "Single-fetch-no-retry: ETG-01 explicitly disables retry logic"
    - "test-connection.ts script: dotenv/config first, tsx runner, exits 0/1"

key-files:
  created:
    - cms/src/integrations/etg/core/http-client.ts
    - cms/src/integrations/etg/scripts/test-connection.ts
    - cms/tests/unit/etg/http-client.spec.ts
  modified:
    - cms/src/integrations/etg/index.ts

key-decisions:
  - "EtgHttpClient uses Buffer.from().toString('base64') not btoa() for Node.js compatibility"
  - "Auth header pre-computed in constructor (not per-request) — credentials are immutable"
  - "URL joined as ${baseUrl}${endpoint} — baseUrl has no trailing slash, endpoints must start with '/'"
  - "No retry logic anywhere — ETG-01 explicit requirement; retries deferred to higher layers if ever needed"
  - "test-connection.ts uses 10s timeout override (not 120s default) for fast sandbox feedback"

patterns-established:
  - "ETG client pattern: config injected via constructor, not read from module-level singleton"
  - "Response shape: { ok, status, statusText, data, duration } — consistent interface for all ETG calls"

requirements-completed:
  - ETG-01

# Metrics
duration: 3min
completed: 2026-03-08
---

# Phase 1 Plan 2: ETG HTTP Client Summary

**EtgHttpClient class with HTTP Basic Auth (base64 credentials), AbortController timeout, POST-only interface, and 7/7 unit tests — sandbox live-call verification pending user checkpoint**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-08T09:16:47Z
- **Completed:** 2026-03-08T09:19:49Z (Tasks 1+2; Task 3 checkpoint pending)
- **Tasks:** 2 of 3 complete (Task 3 = human-verify checkpoint)
- **Files modified:** 4

## Accomplishments
- `EtgHttpClient` class: POST-only, Basic Auth header pre-computed in constructor, no retry logic
- `EtgRequestOptions` and `EtgHttpResponse<T>` interfaces exported from core module
- `test-connection.ts` manual sandbox verification script (dotenv/config, 10s timeout, exits 0/1)
- `index.ts` updated to re-export all ETG-01 + ETG-02 symbols
- 7/7 unit tests passing (vi.stubGlobal fetch mock, no real network calls)

## Task Commits

Each task was committed atomically:

1. **Task 1: RED — Write failing http-client.spec.ts** - `4e797b9` (test)
2. **Task 2: GREEN — Implement http-client.ts + test-connection.ts + index.ts** - `5dfe3ad` (feat)
3. **Task 3: checkpoint:human-verify** — pending sandbox live-call approval

**Plan metadata:** (committed after Task 3 approval)

## EtgHttpClient Public API (for Phase 2 HotelProvider reference)

```typescript
// Import from:
import { EtgHttpClient } from '@/integrations/etg/core/http-client';
// or from barrel:
import { EtgHttpClient, EtgRequestOptions, EtgHttpResponse } from '@/integrations/etg';

// Constructor:
const client = new EtgHttpClient(config: EtgConfig);

// Make POST request:
const result = await client.request<ResponseType>(
  '/api/b2b/v3/hotel/info/dump/info/',
  { body: { ... }, timeout?: number }  // timeout optional, defaults to config.timeout
);

// Response shape:
// { ok: boolean, status: number, statusText: string, data: ResponseType, duration: number }
```

## Files Created/Modified
- `cms/src/integrations/etg/core/http-client.ts` — EtgHttpClient class, EtgRequestOptions and EtgHttpResponse interfaces
- `cms/src/integrations/etg/scripts/test-connection.ts` — Manual sandbox verification script
- `cms/tests/unit/etg/http-client.spec.ts` — 7 unit tests (all passing)
- `cms/src/integrations/etg/index.ts` — Re-exports EtgHttpClient, EtgRequestOptions, EtgHttpResponse

## Decisions Made
- Used `Buffer.from(credentials).toString('base64')` not `btoa()` — Node.js native, no encoding edge cases
- Auth header pre-computed once in constructor — credentials are immutable per client instance
- URL construction: `${baseUrl}${endpoint}` — baseUrl without trailing slash, endpoints must start with `/`
- No retry logic — ETG-01 requirement is explicit; higher-level callers can implement retry if needed
- test-connection.ts uses 10s timeout (not 120s default) for fast failure feedback during development

## Deviations from Plan

### Auto-fixed Issues

None — plan executed exactly as written, with one minor note: the plan stated "6 tests" but the spec template contained 7 test cases (the `accepts per-request timeout override` test was listed separately). All 7 tests pass.

---

**Total deviations:** 0 auto-fixed
**Impact on plan:** None — plan followed exactly.

## Issues Encountered
- `api.int.spec.ts` fails in full test suite due to `ECONNREFUSED 127.0.0.1:6379` (Redis not running) — confirmed pre-existing failure unrelated to this plan (verified via git stash test). No fix needed; out of scope.

## User Setup Required
**ETG sandbox credentials required for Task 3 sandbox verification.** See the checkpoint below.

Required in `cms/.env`:
- `ETG_KEY_ID` — from ETG account manager
- `ETG_API_KEY` — from ETG account manager
- `ETG_MARKER` — any non-empty string for Phase 1 (e.g. `12345`)
- `ETG_BASE_URL` — optional, defaults to `https://api-sandbox.worldota.net`

## Next Phase Readiness
- HTTP client foundation complete — Phase 2 (HotelProvider) can use `EtgHttpClient` from `@/integrations/etg`
- All ETG-01 and ETG-02 symbols accessible via the index barrel
- Sandbox live-call verification pending (Task 3 checkpoint)

---
*Phase: 01-etg-core-setup*
*Completed: 2026-03-08*

## Self-Check: PASSED
- `cms/src/integrations/etg/core/http-client.ts` FOUND ✓
- `cms/src/integrations/etg/scripts/test-connection.ts` FOUND ✓
- `cms/tests/unit/etg/http-client.spec.ts` FOUND ✓
- `cms/src/integrations/etg/index.ts` exports EtgHttpClient FOUND ✓
- Commits `4e797b9` (test RED) and `5dfe3ad` (feat GREEN) FOUND ✓
