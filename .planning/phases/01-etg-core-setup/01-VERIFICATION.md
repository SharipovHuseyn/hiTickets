---
phase: 01-etg-core-setup
verified: 2026-03-08T14:30:00Z
status: human_needed
score: 3/3 must-haves verified (automated)
human_verification:
  - test: "Run `pnpm --filter cms tsx src/integrations/etg/scripts/test-connection.ts` with real ETG credentials in cms/.env"
    expected: "Script logs '[ETG] Connection OK ✓' and exits 0. Any HTTP status != 401/403 (including 200, 404, 422) counts as PASS."
    why_human: "Live sandbox call requires real ETG_KEY_ID and ETG_API_KEY — cannot mock this in CI. Unit tests use vi.stubGlobal(fetch). The SUMMARY claims HTTP 404 was returned (auth passed), but this needs the human who ran it to confirm."
---

# Phase 1: ETG Core Setup — Verification Report

**Phase Goal:** Developers can make authenticated requests to the ETG sandbox API from the CMS
**Verified:** 2026-03-08T14:30:00Z
**Status:** human_needed (all automated checks pass; one item requires human confirmation)
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | EtgHttpClient sends POST JSON with HTTP Basic Auth (KEY_ID:API_KEY) and a manual test call against sandbox returns a non-auth-error response | ✓ VERIFIED (automated) / ? HUMAN (live call) | Unit tests 1–7 all pass: Authorization header test verifies `Basic ${Buffer.from('key:secret').toString('base64')}`. Live sandbox call documented in SUMMARY as HTTP 404 (auth passed) — needs human confirmation. |
| 2 | All four ETG env vars are read from environment; missing required vars throw a clear startup error; ETG_MARKER intentionally optional | ✓ VERIFIED | `config.ts` lines 21–27: ETG_KEY_ID and ETG_API_KEY required (throw `Missing required env: <NAME>`); ETG_BASE_URL optional with sandbox fallback; ETG_MARKER intentionally optional (documented decision in commit `c9835be`). Tests confirm all behaviours (5/5 pass). |
| 3 | A developer can swap ETG_BASE_URL to the production URL without code changes | ✓ VERIFIED | `config.ts` line 23: `getEnv('ETG_BASE_URL', false) \|\| 'https://api-sandbox.worldota.net'`. `http-client.ts` line 33: `url = \`${this.config.baseUrl}${endpoint}\``. Setting ETG_BASE_URL=https://api.worldota.net in .env routes all requests there — zero code changes required. `.env.example` documents both URLs. |

**Score:** 3/3 truths verified (automated). 1 item (live sandbox call) needs human confirmation.

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `cms/src/integrations/etg/config.ts` | EtgConfig type, getEtgConfig() factory, etgConfig singleton | ✓ VERIFIED | 32 lines. Exports: `EtgConfig` interface, `getEtgConfig()`, `etgConfig`. `getEnv()` helper throws `Missing required env: ${name}` for missing required vars. |
| `cms/src/integrations/etg/index.ts` | Named re-exports barrel | ✓ VERIFIED | 18 lines. Re-exports `EtgConfig`, `getEtgConfig`, `etgConfig`, `EtgRequestOptions`, `EtgHttpResponse`, `EtgHttpClient`, plus constants from `constants.ts` (bonus — added in separate commit). |
| `cms/src/integrations/etg/core/http-client.ts` | EtgHttpClient class, EtgRequestOptions and EtgHttpResponse interfaces | ✓ VERIFIED | 79 lines. Class implemented with pre-computed auth header in constructor, POST-only, AbortController timeout, no retry logic. All interfaces exported. |
| `cms/src/integrations/etg/scripts/test-connection.ts` | Manual sandbox verification script | ✓ VERIFIED | 38 lines. `import 'dotenv/config'` is first line. Imports `etgConfig` and `EtgHttpClient`, makes POST to `/api/b2b/v3/hotel/info/dump/info/`, exits 0 on non-auth success, exits 1 on 401/403 or exception. 10s timeout override for fast feedback. |
| `cms/tests/unit/etg/config.spec.ts` | Unit tests for ETG-02 config behaviour | ✓ VERIFIED | 56 lines. 5 tests: happy path, baseUrl default, throws on missing KEY_ID, throws on missing API_KEY, optional MARKER returns ''. All 5 pass. |
| `cms/tests/unit/etg/http-client.spec.ts` | Unit tests for ETG-01 http-client behaviour | ✓ VERIFIED | 95 lines. 7 tests: Authorization header, POST method, Content-Type, JSON body, response shape, no-retry (single fetch call), timeout override. All 7 pass. |
| `cms/.env.example` | Documents all four ETG_* env vars | ✓ VERIFIED | Lines 29–37. ETG block documents ETG_KEY_ID, ETG_API_KEY, ETG_BASE_URL (with sandbox default), ETG_MARKER (with note that it's optional until Phase 8). |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `cms/src/integrations/etg/config.ts` | `process.env` | `getEnv()` at module import time | ✓ WIRED | Line 4: `const value = process.env[name]`. Pattern confirmed: `process.env[name]` at lines 4, 21, 22, 23, 27. |
| `cms/src/integrations/etg/index.ts` | `cms/src/integrations/etg/config.ts` | Named re-export | ✓ WIRED | Lines 4–5: `export type { EtgConfig } from './config'; export { getEtgConfig, etgConfig } from './config'`. |
| `cms/src/integrations/etg/core/http-client.ts` | `cms/src/integrations/etg/config.ts` | `import type { EtgConfig } from '../config'` | ✓ WIRED | Line 3: `import type { EtgConfig } from '../config'`. Used as constructor parameter type and `this.config` throughout. |
| `cms/src/integrations/etg/core/http-client.ts` | `global fetch` | `fetch()` call with Authorization header | ✓ WIRED | Line 41: `await fetch(url, {...})`. Line 46: `'Authorization': this.authHeader`. `authHeader` = `Basic ${Buffer.from(credentials).toString('base64')}` (line 27). |
| `cms/src/integrations/etg/scripts/test-connection.ts` | `cms/src/integrations/etg/core/http-client.ts` | `import { EtgHttpClient }` | ✓ WIRED | Line 8: `import { EtgHttpClient } from '../core/http-client'`. Used at line 14: `const client = new EtgHttpClient(etgConfig)`. |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| ETG-01 | 01-02-PLAN.md | `EtgHttpClient` exists — sends POST JSON with Basic Auth, configurable timeout, retries disabled | ✓ SATISFIED | `http-client.ts` implements all. 7 unit tests verify Auth header, POST method, JSON body, no-retry (single fetch call confirmed), timeout override. Live sandbox call documented as HTTP 404 (auth accepted). |
| ETG-02 | 01-01-PLAN.md | ETG config reads ETG_KEY_ID, ETG_API_KEY, ETG_BASE_URL (default sandbox), ETG_MARKER from env vars | ✓ SATISFIED | `config.ts` reads all four. KEY_ID and API_KEY required (throw on missing). BASE_URL optional with sandbox fallback. MARKER intentionally optional (post-planning documented decision — not a gap). |

**Note on ETG_MARKER:** The PLAN originally specified ETG_MARKER as required and the PLAN must_haves included a truth "throws when ETG_MARKER is missing". Post-execution, ETG_MARKER was made optional via commit `c9835be` with the documented rationale: marker is an affiliate partner_slug not sent in API requests — only needed in Phase 8 link generation. The verifier accepts this as a **documented intentional deviation**, not a gap. ETG-02 in REQUIREMENTS.md states the config "reads... ETG_MARKER from env vars" — which is still satisfied (it reads it; it just doesn't require it to be set). The verification prompt also explicitly flags this as an intentional decision.

---

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| None | — | — | — | — |

**Scan results:**
- No TODO/FIXME/HACK/PLACEHOLDER comments in any ETG source file
- No `return null`, `return {}`, `return []`, or empty arrow functions in implementation files
- No console.log-only handler stubs
- No empty catch blocks
- `test-connection.ts` has intentional `process.exit(0)` — not a stub, it's the correct pattern for a script

---

### Human Verification Required

#### 1. Live ETG Sandbox Authentication

**Test:** Run `pnpm --filter cms tsx src/integrations/etg/scripts/test-connection.ts` with real `ETG_KEY_ID` and `ETG_API_KEY` set in `cms/.env`

**Expected output:**
```
[ETG] Testing connection to sandbox...
[ETG] Base URL: https://api-sandbox.worldota.net
[EtgHttpClient] POST https://api-sandbox.worldota.net/api/b2b/v3/hotel/info/dump/info/
[EtgHttpClient] Response <STATUS> in <MS>ms
[ETG] Status: <STATUS> <STATUS_TEXT>
[ETG] Response excerpt: ...
[ETG] Connection OK ✓
```

**Pass condition:** Any HTTP status that is NOT 401 or 403 (200, 404, 422 all indicate auth passed).

**Fail condition:** HTTP 401/403, or script throws an exception with ECONNREFUSED (network issue, not an auth issue).

**Why human:** Live network call to ETG sandbox requires real credentials. Unit tests mock `fetch` — they cannot validate that the Base64 encoding of the actual production KEY_ID:API_KEY is accepted by ETG's auth system.

**Note from SUMMARY:** The user ran this verification during plan execution and observed HTTP 404, which was recorded as "Connection OK ✓". If that run was completed successfully, this item is already satisfied — the human simply needs to confirm their earlier run produced a non-auth-error status.

---

### Gaps Summary

No gaps found. All automated checks pass:
- All 12 ETG unit tests pass (5 config + 7 http-client)
- All 4 required artifacts are substantive (not stubs)
- All 5 key links are wired and verified
- Both requirements (ETG-01, ETG-02) are satisfied by the implementation
- No anti-patterns detected

The only open item is human confirmation of the live sandbox call — which the SUMMARY indicates was already performed successfully (HTTP 404 returned, "Connection OK ✓" logged).

The pre-existing `api.int.spec.ts` failure (timeout connecting to Payload/MongoDB) is unrelated to this phase — it exists since the initial project setup commit (`acba7c5`) and is caused by no database being available in the test environment.

---

### Documented Deviations (Accepted)

1. **ETG_MARKER made optional** (commit `c9835be`): Originally planned as required; changed after discovering marker is not sent in API requests. Validated at Phase 8 usage point instead of startup. Both the commit message and `.env.example` comment document this decision clearly. REQUIREMENTS.md ETG-02 is still satisfied.

2. **`constants.ts` added** (commit `4d4b50b`): Extra file capturing affiliate link constants from ETG account manager. Not in the original plan but is additive and does not affect any plan requirement. Re-exported from `index.ts`.

3. **7 tests instead of 6 in http-client.spec.ts**: Plan stated "6 tests" but spec template had 7 (timeout override test listed separately). All 7 pass — this is strictly additive coverage.

---

*Verified: 2026-03-08T14:30:00Z*
*Verifier: Claude (gsd-verifier)*
