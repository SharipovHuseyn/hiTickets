---
phase: 01-etg-core-setup
plan: 01
subsystem: api
tags: [etg, worldota, ostrovok, config, environment, typescript, vitest, tdd]

# Dependency graph
requires: []
provides:
  - EtgConfig TypeScript interface (keyId, apiKey, baseUrl, marker, timeout)
  - getEtgConfig() factory function reading from process.env
  - etgConfig singleton (throws loudly at startup if required vars missing)
  - index.ts re-export barrel for ETG integration
  - cms/.env.example ETG block documenting all 4 required env vars
affects:
  - 01-etg-core-setup (plans 02+)
  - All phases that import from @/integrations/etg

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "getEnv() helper pattern: throws descriptive error on missing required env vars"
    - "Singleton-as-startup-guard: export const config = getConfig() causes loud crash if env missing"
    - "TDD with vi.resetModules() + dynamic import() for module-level singleton isolation"
    - "rejects.toThrow() assertion for errors thrown at module import time (not call time)"

key-files:
  created:
    - cms/src/integrations/etg/config.ts
    - cms/src/integrations/etg/index.ts
    - cms/tests/unit/etg/config.spec.ts
  modified:
    - cms/.env.example

key-decisions:
  - "Test assertions for singleton load-time errors use rejects.toThrow() (not expect(() => fn()).toThrow()) because the singleton throws during module import, not on explicit function call"
  - "etgConfig singleton exported from config.ts; fails loudly at startup if required ETG vars are not set"
  - "ETG_BASE_URL is optional with sandbox URL fallback; ETG_KEY_ID, ETG_API_KEY, ETG_MARKER are required"

patterns-established:
  - "ETG integration pattern: config.ts → index.ts barrel; new modules added to index.ts in subsequent plans"
  - "Error message format: 'Missing required env: {VAR_NAME}' — tests assert on the var name substring"

requirements-completed:
  - ETG-02

# Metrics
duration: 5min
completed: 2026-03-08
---

# Phase 1 Plan 1: ETG Config Module Summary

**EtgConfig type + getEtgConfig() factory + etgConfig singleton with startup-guard pattern, backed by 5 passing Vitest unit tests**

## Performance

- **Duration:** 5 min
- **Started:** 2026-03-08T09:08:30Z
- **Completed:** 2026-03-08T09:14:12Z
- **Tasks:** 2 (RED + GREEN)
- **Files modified:** 4

## Accomplishments
- `EtgConfig` TypeScript interface with keyId, apiKey, baseUrl, marker, timeout fields
- `getEtgConfig()` factory that reads from process.env with defaults and validation
- `etgConfig` singleton that fails loudly at startup if any required env var is missing
- `index.ts` barrel re-exporting all three for consumption by Phase 2 HTTP client
- `.env.example` ETG block documenting all 4 env vars with sandbox/production notes
- 5/5 unit tests passing with module-isolation pattern using vi.resetModules() + dynamic import()

## Task Commits

Each task was committed atomically:

1. **Task 1: RED — Write failing config.spec.ts test scaffold** - `6f95e0a` (test)
2. **Task 2: GREEN — Implement config.ts + index.ts + .env.example update** - `82200b3` (feat)

**Plan metadata:** (docs: complete plan — committed after summary)

## Files Created/Modified
- `cms/src/integrations/etg/config.ts` — EtgConfig interface, getEtgConfig() factory, etgConfig singleton
- `cms/src/integrations/etg/index.ts` — Named re-exports barrel for Phase 2+ consumption
- `cms/tests/unit/etg/config.spec.ts` — 5 unit tests for config behavior
- `cms/.env.example` — ETG block with ETG_KEY_ID, ETG_API_KEY, ETG_BASE_URL, ETG_MARKER

## EtgConfig Interface Shape (for Plan 02 reference)

```typescript
export interface EtgConfig {
  keyId: string;    // ETG_KEY_ID env var (required)
  apiKey: string;   // ETG_API_KEY env var (required)
  baseUrl: string;  // ETG_BASE_URL env var (optional, defaults to 'https://api-sandbox.worldota.net')
  marker: string;   // ETG_MARKER env var (required)
  timeout: number;  // Always 120_000 (120 seconds, hardcoded)
}
```

## Decisions Made
- Used `rejects.toThrow()` for tests that check missing required vars — because the singleton runs at module load time, the error occurs during `import()`, not when calling `getEtgConfig()` directly. Tests adapted from the plan spec to correctly catch this.
- Error message format: `Missing required env: ${name}` — consistent with travelpayouts pattern. Tests assert on var name substring (e.g., `'ETG_KEY_ID'`).
- ETG_BASE_URL defaults to sandbox URL (`https://api-sandbox.worldota.net`) for safe local development without IP whitelisting.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Corrupted pnpm node_modules prevented test runner from starting**
- **Found during:** Task 1 (RED phase verification)
- **Issue:** pnpm virtual store had empty/zero-byte files where symlinks should be (`@vitest/utils` etc.), making vitest crash at startup with `ERR_MODULE_NOT_FOUND`
- **Fix:** Removed `cms/node_modules` and ran `pnpm install` to get a fresh, correct installation (44s)
- **Files modified:** node_modules (not committed)
- **Verification:** `vitest run tests/unit/travelpayouts/cache-manager.spec.ts` passed (11 tests)
- **Committed in:** N/A (dependency resolution only)

**2. [Rule 1 - Bug] Test assertions incorrect for singleton load-time errors**
- **Found during:** Task 2 (GREEN phase — 3 of 5 tests failing)
- **Issue:** Plan spec used `expect(() => getEtgConfig()).toThrow('ETG_KEY_ID')` — but the singleton `export const etgConfig = getEtgConfig()` throws at module import time, not at explicit `getEtgConfig()` call. The `await import(...)` itself rejects, making the destructuring of `getEtgConfig` impossible.
- **Fix:** Changed the 3 "throws when X is missing" tests from `expect(() => fn()).toThrow()` to `await expect(import(...)).rejects.toThrow()` — this correctly tests the startup-guard behavior
- **Files modified:** `cms/tests/unit/etg/config.spec.ts`
- **Verification:** All 5 tests now GREEN
- **Committed in:** `82200b3` (Task 2 commit, updated spec included)

---

**Total deviations:** 2 auto-fixed (1 blocking / environment, 1 bug / test assertion pattern)
**Impact on plan:** Both fixes essential for test execution and correctness. The test assertion fix makes the tests accurately verify the stated "crashes loudly at startup" behavior. No scope creep.

## Issues Encountered
None — both deviations were caught and fixed during execution without blocking the overall plan.

## User Setup Required
None — no external service configuration required beyond the env vars documented in `.env.example`. ETG credentials (ETG_KEY_ID, ETG_API_KEY, ETG_MARKER) must be obtained from ETG account manager before running the CMS in a non-test environment.

## Next Phase Readiness
- ETG config foundation complete — Plan 02 (HTTP client) can consume `etgConfig` and `EtgConfig` type from `@/integrations/etg`
- `cms/src/integrations/etg/index.ts` is ready to receive new exports as each plan adds modules

---
*Phase: 01-etg-core-setup*
*Completed: 2026-03-08*
