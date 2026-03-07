# Phase 1: ETG Core Setup - Research

**Researched:** 2026-03-08
**Domain:** TypeScript HTTP client with HTTP Basic Auth, environment-driven config, tsx dev scripts
**Confidence:** HIGH — all findings verified directly against the existing codebase; no speculative claims

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **Module structure:** Mirror travelpayouts — scaffold `cms/src/integrations/etg/core/` subdirectory now
- **Files:** `cms/src/integrations/etg/config.ts`, `cms/src/integrations/etg/core/http-client.ts`
- **Verification approach:** `tsx` dev script at `cms/src/integrations/etg/scripts/test-connection.ts`, run with `pnpm --filter cms tsx src/integrations/etg/scripts/test-connection.ts`; makes real POST to ETG sandbox; logs response status + body excerpt; no Vitest test for live sandbox call
- **Missing ETG credentials behavior:** Throw at startup — crash the CMS server with a clear error message if any required ETG env var is missing; validate all four vars when `getEtgConfig()` is first called during module initialization
- **`EtgHttpClient` is POST-only** — no GET support needed
- **Auth:** `Authorization: Basic base64(KEY_ID:API_KEY)` header on every request
- **Default timeout:** 120s (ETG SERP calls are slow)
- **Retries:** disabled for all ETG endpoints (no retry logic in this client)
- **`ETG_BASE_URL`** defaults to `https://api-sandbox.worldota.net` if not set
- **`ETG_MARKER`** is required (used later for affiliate links in Phase 8)
- **`EtgHttpClient` is not registered in `provider-registry.ts`** at this phase — that's Phase 2
- **New `EtgConfig` type** — ETG has different auth than `ProviderConfig` (no `token` field, uses `keyId`/`apiKey`)
- **Config exports:** named `getEtgConfig()` factory + eager `etgConfig` singleton — same as `getAviasalesConfig()` / `aviasalesConfig`
- **Logging prefix:** `[EtgHttpClient]` using `console.log` / `console.error`
- **No default exports** — named exports only

### Claude's Discretion
- Exact error message wording for missing env vars
- Whether to validate all four at once or fail-fast on first missing
- Log prefix convention — follow existing `[HttpClient]` pattern (decided: `[EtgHttpClient]`)

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| ETG-01 | `EtgHttpClient` exists — sends POST JSON requests with HTTP Basic Auth (`KEY_ID:API_KEY`), configurable timeout (default 120s for SERP), retries disabled for SERP endpoint | Existing `HttpClient` pattern + Node.js `fetch` + `Buffer.from().toString('base64')` for Basic Auth |
| ETG-02 | ETG config module reads `ETG_KEY_ID`, `ETG_API_KEY`, `ETG_BASE_URL` (default: `https://api-sandbox.worldota.net`), and `ETG_MARKER` from env vars | Existing `getEnv()` pattern in `travelpayouts/config.ts` — copy verbatim, adapt for ETG vars |
</phase_requirements>

---

## Summary

Phase 1 creates the foundational ETG HTTP infrastructure: a config module that reads four environment variables and throws clearly on any missing value, and an HTTP client class that sends POST JSON with HTTP Basic Auth. Both are pure TypeScript with zero new npm dependencies — they use the Node.js native `fetch` API (already used by the existing `HttpClient`) and the built-in `Buffer` global for base64 encoding.

The existing `travelpayouts/config.ts` provides the exact patterns to replicate: `getEnv()`, the factory function, and the eager singleton. The existing `travelpayouts/core/http-client.ts` provides the structural model (class with a `request<T>()` method, `AbortController` timeout, `console.log`/`console.error` with a prefix), but `EtgHttpClient` is purposely simpler — POST-only, no retry logic, no `buildUrl` query-param logic.

The verification script mirrors the `cms/src/scripts/` pattern (import dotenv/config, do work, `process.exit(0/1)`) and is run directly via `tsx`. No Vitest test is created for the live sandbox call; that is explicitly deferred. The phase gate is a manual check: run the test-connection script, confirm the response is not an auth error (HTTP 401/403).

**Primary recommendation:** Copy-adapt from `travelpayouts/config.ts` + `travelpayouts/core/http-client.ts`. New code is < 120 lines total. The only non-obvious implementation detail is the Basic Auth header construction.

---

## Standard Stack

### Core
| Library / API | Version | Purpose | Why Standard |
|---------------|---------|---------|--------------|
| Node.js `fetch` (global) | Node ≥18 (already enforced by `package.json`) | HTTP requests | Already used in `HttpClient`; zero dependency overhead |
| `Buffer.from(str).toString('base64')` | Node built-in | Encode `KEY_ID:API_KEY` for HTTP Basic Auth | Standard Node.js pattern; no `btoa` needed in server-side TS |
| `AbortController` + `setTimeout` | Web API (global in Node ≥18) | Request timeout | Same as existing `HttpClient.fetchWithRetry` |
| `tsx` (devDependency `^4.21.0`) | Already installed | Run the verification script | Already used for `seed`, `migrate:*` scripts |
| `dotenv/config` (dependency `17.2.3`) | Already installed | Load `.env` in scripts | Already used in all `cms/src/scripts/*.ts` files |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `vitest` (devDep `4.0.18`) | Already installed | Unit tests for config validation (optional Wave 0 addition) | Could unit-test `getEtgConfig()` throws on missing var — see Validation Architecture |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Native `fetch` | `axios`, `got`, `undici` | Native `fetch` has zero deps and is already used; no reason to add a dependency for POST-only client |
| `Buffer.from` | `btoa()` | `btoa()` works in Node ≥18 but is browser-origin; `Buffer.from` is the idiomatic Node pattern |

**Installation:**
```bash
# No new dependencies — everything is already installed
```

---

## Architecture Patterns

### Recommended Project Structure
```
cms/src/integrations/etg/
├── config.ts                         # EtgConfig type, getEtgConfig(), etgConfig singleton
├── core/
│   └── http-client.ts                # EtgHttpClient class
├── scripts/
│   └── test-connection.ts            # Manual sandbox verification script
└── index.ts                          # Named re-exports (config + http-client)
```

> `index.ts` is optional for Phase 1 but mirrors the travelpayouts pattern (`travelpayouts/index.ts`) — recommended for consistency.

### Pattern 1: Config Module (copy-adapt from travelpayouts/config.ts)

**What:** Private `getEnv()` helper + named factory + eager singleton  
**When to use:** Every integration config in this codebase follows this pattern

```typescript
// cms/src/integrations/etg/config.ts
// Source: cms/src/integrations/travelpayouts/config.ts (project file)

function getEnv(name: string, required = true): string {
  const value = process.env[name];
  if (required && !value) {
    throw new Error(`Missing required env: ${name}`);
  }
  return value || '';
}

export interface EtgConfig {
  keyId: string;
  apiKey: string;
  baseUrl: string;
  marker: string;
  timeout: number;
}

export function getEtgConfig(): EtgConfig {
  return {
    keyId:   getEnv('ETG_KEY_ID'),
    apiKey:  getEnv('ETG_API_KEY'),
    baseUrl: getEnv('ETG_BASE_URL', false) || 'https://api-sandbox.worldota.net',
    marker:  getEnv('ETG_MARKER'),
    timeout: 120_000,  // 120s — ETG SERP calls are slow
  };
}

export const etgConfig = getEtgConfig();
```

**Key difference from travelpayouts:** `EtgConfig` has no `token` field; auth is `keyId` + `apiKey`. The `ETG_BASE_URL` is optional (has default); the other three are required.

### Pattern 2: HTTP Client Class (simplified from HttpClient)

**What:** POST-only class with Basic Auth, timeout, no retry  
**When to use:** All ETG API calls

```typescript
// cms/src/integrations/etg/core/http-client.ts
// Source: cms/src/integrations/travelpayouts/core/http-client.ts (project file, simplified)

import type { EtgConfig } from '../config';

export interface EtgRequestOptions {
  body: unknown;       // always required — POST-only client
  timeout?: number;    // override config timeout for this call
}

export interface EtgHttpResponse<T> {
  ok: boolean;
  status: number;
  statusText: string;
  data: T;
  duration: number;
}

export class EtgHttpClient {
  private config: EtgConfig;
  private authHeader: string;

  constructor(config: EtgConfig) {
    this.config = config;
    // Compute once at construction — credentials don't change
    const credentials = `${config.keyId}:${config.apiKey}`;
    this.authHeader = `Basic ${Buffer.from(credentials).toString('base64')}`;
  }

  async request<T>(endpoint: string, options: EtgRequestOptions): Promise<EtgHttpResponse<T>> {
    const startTime = Date.now();
    const timeout = options.timeout ?? this.config.timeout;
    const url = `${this.config.baseUrl}${endpoint}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    console.log(`[EtgHttpClient] POST ${url}`);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': this.authHeader,
        },
        body: JSON.stringify(options.body),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const duration = Date.now() - startTime;

      let data: T;
      const contentType = response.headers.get('content-type');
      if (contentType?.includes('application/json')) {
        data = await response.json() as T;
      } else {
        data = await response.text() as T;
      }

      console.log(`[EtgHttpClient] Response ${response.status} in ${duration}ms`);

      return { ok: response.ok, status: response.status, statusText: response.statusText, data, duration };
    } catch (error) {
      clearTimeout(timeoutId);
      const duration = Date.now() - startTime;
      console.error(`[EtgHttpClient] Error after ${duration}ms:`, error);
      throw error;
    }
  }
}
```

### Pattern 3: Verification Script (mirror cms/src/scripts/*.ts)

**What:** Standalone `tsx` script that loads env, calls ETG sandbox, logs result  
**When to use:** Manual developer verification against live sandbox

```typescript
// cms/src/integrations/etg/scripts/test-connection.ts
// Source: cms/src/scripts/migrate-airport-relations.ts (project file pattern)

import 'dotenv/config';
import { etgConfig } from '../config';
import { EtgHttpClient } from '../core/http-client';

async function testConnection() {
  console.log('[ETG] Testing connection to sandbox...');
  console.log(`[ETG] Base URL: ${etgConfig.baseUrl}`);

  const client = new EtgHttpClient(etgConfig);

  // Minimal POST to a known ETG endpoint — adjust to actual sandbox endpoint
  const response = await client.request<unknown>('/api/b2b/v3/hotel/info/dump/info/', {
    body: {},
  });

  console.log(`[ETG] Status: ${response.status} ${response.statusText}`);
  console.log(`[ETG] Response excerpt:`, JSON.stringify(response.data).slice(0, 200));

  if (response.status === 401 || response.status === 403) {
    console.error('[ETG] Auth failed — check ETG_KEY_ID and ETG_API_KEY');
    process.exit(1);
  }

  console.log('[ETG] Connection OK');
  process.exit(0);
}

testConnection().catch((err) => {
  console.error('[ETG] Connection test failed:', err);
  process.exit(1);
});
```

Run: `pnpm --filter cms tsx src/integrations/etg/scripts/test-connection.ts`

### Anti-Patterns to Avoid

- **Re-exporting from travelpayouts:** ETG config and types live in `cms/src/integrations/etg/` only. Do NOT import `ProviderConfig` or `HttpClient` from the travelpayouts module — ETG is a peer integration, not a consumer.
- **Lazy auth header computation:** Compute `authHeader` once in the constructor. Computing `Buffer.from(...)` on every request is wasteful and unnecessary.
- **Optional body in `request()`:** ETG is POST-only. Making `body` optional invites mistakes. Make it required in `EtgRequestOptions`.
- **Using `btoa()` for base64:** `btoa()` works in Node ≥18 but is semantically browser-side. Use `Buffer.from(str).toString('base64')` for server-side Node.js code consistency.
- **Calling `getEtgConfig()` multiple times:** The `etgConfig` singleton is evaluated at import time. Multiple calls to `getEtgConfig()` would re-read `process.env` each time. Use the singleton.
- **Registering in provider-registry:** Explicitly deferred to Phase 2. Don't touch `provider-registry.ts` in Phase 1.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| base64 encoding | Custom encoder | `Buffer.from(str).toString('base64')` | Built into Node.js |
| Request timeout | Custom timer class | `AbortController` + `setTimeout` | Web standard, already used in codebase |
| JSON serialization | Custom serializer | `JSON.stringify` / `response.json()` | Standard JS, no edge cases for this use |

**Key insight:** This phase has no complex external dependencies. The risk is in the config layer (startup crash on missing env) and the auth header format, both of which are solved by direct patterns from the existing codebase.

---

## Common Pitfalls

### Pitfall 1: `etgConfig` Singleton Throws Before `.env` Is Loaded
**What goes wrong:** `etgConfig = getEtgConfig()` is evaluated at module import time. If the module is imported before `dotenv` loads `.env`, env vars are missing and the startup error fires — but it looks like the wrong vars are missing.
**Why it happens:** Next.js and `tsx` scripts have different env loading sequences. In Next.js, env files are loaded by the framework before any module code runs. In `tsx` scripts, you must explicitly `import 'dotenv/config'` at the top of the entry file.
**How to avoid:** In the `test-connection.ts` script, `import 'dotenv/config'` must be the first import. In the CMS server context (Next.js), env is loaded by the framework before the integration module is first imported.
**Warning signs:** Error message says `Missing required env: ETG_KEY_ID` even though `.env` has the var set.

### Pitfall 2: Partial Basic Auth Header (Missing `Basic ` Prefix)
**What goes wrong:** The Authorization header value is `KEY_ID:API_KEY` in base64 without the `Basic ` scheme prefix, causing HTTP 401.
**Why it happens:** The scheme prefix is easily forgotten.
**How to avoid:** Always construct as `` `Basic ${Buffer.from(`${keyId}:${apiKey}`).toString('base64')}` ``.
**Warning signs:** ETG returns 401 even with correct credentials.

### Pitfall 3: `ETG_BASE_URL` With Trailing Slash
**What goes wrong:** If `ETG_BASE_URL` ends with `/` and endpoint starts with `/`, the resulting URL has `//` in the path, which some servers reject.
**Why it happens:** Inconsistent slash handling between base URL and endpoint path.
**How to avoid:** Construct URL as `` `${config.baseUrl}${endpoint}` `` and document that `baseUrl` must NOT have a trailing slash, and endpoints must start with `/`. Or use `new URL(endpoint, config.baseUrl)` which handles this correctly.
**Warning signs:** HTTP 404 or 400 from ETG sandbox despite seemingly correct credentials.

### Pitfall 4: 120s Timeout in the Test Script Hanging the Terminal
**What goes wrong:** The test-connection script uses the 120s default timeout. If the sandbox is unreachable (network issue, IP not whitelisted in production), the developer waits 2 minutes before seeing an error.
**Why it happens:** 120s is correct for production SERP calls; it's aggressive for a connectivity test.
**How to avoid:** In `test-connection.ts`, pass `timeout: 10_000` (10s) explicitly to `client.request()` so the override path is exercised and the script fails fast.
**Warning signs:** Script appears to hang for a long time before printing an error.

### Pitfall 5: IP Whitelist Rejection Misread as Auth Error
**What goes wrong:** ETG production API requires IP whitelist approval. A whitelist rejection may look like a 401/403 auth error.
**Why it happens:** The phase uses the **sandbox** URL by default; this pitfall only applies if someone points `ETG_BASE_URL` at production before whitelist approval.
**How to avoid:** Keep `ETG_BASE_URL` as sandbox until whitelist is confirmed. The STATE.md already documents this: "IP whitelist required for ETG production API — develop with sandbox until whitelist confirmed."
**Warning signs:** Auth errors only against the production URL, not sandbox.

---

## Code Examples

### Basic Auth Header Construction (Node.js)
```typescript
// Verified: Node.js built-in Buffer API — no external library
const credentials = `${keyId}:${apiKey}`;
const authHeader = `Basic ${Buffer.from(credentials).toString('base64')}`;
// Example: keyId="user", apiKey="pass" → "Basic dXNlcjpwYXNz"
```

### `getEnv()` Pattern (from project: travelpayouts/config.ts)
```typescript
// Source: cms/src/integrations/travelpayouts/config.ts (project file)
function getEnv(name: string, required = true): string {
  const value = process.env[name];
  if (required && !value) {
    throw new Error(`Missing required env: ${name}`);
  }
  return value || '';
}
```

### AbortController Timeout (from project: travelpayouts/core/http-client.ts)
```typescript
// Source: cms/src/integrations/travelpayouts/core/http-client.ts (project file)
const controller = new AbortController();
const timeoutId = setTimeout(() => controller.abort(), timeout);
try {
  const response = await fetch(url, { ...init, signal: controller.signal });
  clearTimeout(timeoutId);
  return response;
} catch (error) {
  clearTimeout(timeoutId);
  throw error;
}
```

### tsx Script Entry Pattern (from project: cms/src/scripts/*.ts)
```typescript
// Source: cms/src/scripts/migrate-airport-relations.ts (project file)
import 'dotenv/config';  // MUST be first
// ... imports ...

async function main() {
  // ... work ...
  process.exit(0);
}

main().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
```

### Env Vars to Add in `.env.example`
```bash
# ETG (Ostrovok / worldota) Hotel API
ETG_KEY_ID=
ETG_API_KEY=
ETG_BASE_URL=https://api-sandbox.worldota.net
ETG_MARKER=
```

---

## State of the Art

| Old Approach | Current Approach | Impact |
|--------------|------------------|--------|
| `node-fetch` or `axios` for HTTP | Native `fetch` (Node ≥18) | Zero dep; already used in codebase |
| `btoa()` for base64 | `Buffer.from().toString('base64')` | Idiomatic Node; consistent with server-side TS |
| Separate `axios` instances per integration | Standalone class per integration | Simpler, explicit, no shared state |

---

## Open Questions

1. **Which ETG sandbox endpoint to use in `test-connection.ts`?**
   - What we know: The REQUIREMENTS.md mentions `/api/b2b/v3/search/serp/region/` and `/api/b2b/v3/hotel/page/` as the real endpoints; the sandbox base URL is `https://api-sandbox.worldota.net`
   - What's unclear: A minimal "ping" or "dump info" endpoint that requires no body payload and returns quickly — for the test script
   - Recommendation: Use `/api/b2b/v3/hotel/info/dump/info/` (ETG dump info endpoint, typically lightweight POST) with an empty `{}` body. The script just needs a non-401 response to confirm auth works. The planner should document that the actual endpoint used in the test script is a team decision.

2. **ETG_MARKER — is it actually known?**
   - What we know: STATE.md records "Obtain ETG affiliate marker ID from account manager (needed for Phase 10 / FRONT-02)" as an open todo
   - What's unclear: Whether a placeholder value can be used for Phase 1 testing (ETG_MARKER is required by config, but not used by the HTTP client in Phase 1)
   - Recommendation: `ETG_MARKER` should be required in `getEtgConfig()` (as per CONTEXT.md decisions), but the test-connection script doesn't need to send it. Use any non-empty placeholder string in local `.env` for Phase 1; real value needed in Phase 8.

---

## Validation Architecture

> `nyquist_validation: true` in `.planning/config.json` — this section is included.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.0.18 |
| Config file | `cms/vitest.config.mts` |
| Quick run command | `pnpm --filter cms test:int` |
| Full suite command | `pnpm --filter cms test:int && pnpm --filter cms test:e2e` |

> Note: `vitest.config.mts` includes `tests/unit/**/*.spec.ts` — unit tests for ETG config validation would go in `tests/unit/etg/*.spec.ts`.

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| ETG-01 | `EtgHttpClient` POSTs with `Authorization: Basic ...` header, configurable timeout, no retry | unit | `pnpm --filter cms test:int --reporter=verbose tests/unit/etg/http-client.spec.ts` | ❌ Wave 0 |
| ETG-01 | Live sandbox returns non-auth-error response | manual-only | `pnpm --filter cms tsx src/integrations/etg/scripts/test-connection.ts` | ❌ Wave 0 (script) |
| ETG-02 | `getEtgConfig()` throws with clear message when any required var is missing | unit | `pnpm --filter cms test:int --reporter=verbose tests/unit/etg/config.spec.ts` | ❌ Wave 0 |
| ETG-02 | `ETG_BASE_URL` defaults to sandbox URL when not set | unit | same config.spec.ts | ❌ Wave 0 |

**Manual-only justification for ETG-01 live call:** Live API calls against a paid sandbox are not suitable for CI. The test-connection.ts script provides the manual verification path per CONTEXT.md decision.

### Sampling Rate
- **Per task commit:** `pnpm --filter cms test:int` (runs all unit + int specs, ~seconds)
- **Per wave merge:** `pnpm --filter cms test:int`
- **Phase gate:** All unit tests green + manual `test-connection.ts` script returns non-auth HTTP status

### Wave 0 Gaps
- [ ] `cms/tests/unit/etg/config.spec.ts` — covers ETG-02 (env var validation, default base URL, throws on missing)
- [ ] `cms/tests/unit/etg/http-client.spec.ts` — covers ETG-01 unit behavior (Basic Auth header format, POST-only, timeout option passed through); use `vi.stubGlobal('fetch', ...)` to mock `fetch`
- [ ] `cms/src/integrations/etg/scripts/test-connection.ts` — manual verification script (ETG-01 live call)

> No new framework install needed — Vitest and `tsx` are already installed.

---

## Sources

### Primary (HIGH confidence)
- `cms/src/integrations/travelpayouts/config.ts` — `getEnv()` pattern, factory + singleton, named exports only
- `cms/src/integrations/travelpayouts/core/http-client.ts` — `request<T>()` shape, `AbortController` timeout, logging prefix convention
- `cms/src/scripts/migrate-airport-relations.ts` — `tsx` script entry pattern (`import 'dotenv/config'`, `process.exit`)
- `cms/vitest.config.mts` — test include globs, framework config
- `cms/tests/unit/travelpayouts/` — unit test file naming and import conventions
- `cms/package.json` — installed deps (tsx 4.21.0, vitest 4.0.18, dotenv 17.2.3), Node ≥18 requirement, pnpm workspace filter pattern
- `cms/.env.example` — existing env var documentation format
- `cms/tsconfig.json` — `@/*` alias maps to `./src/*`; ES2022 target
- `.planning/phases/01-etg-core-setup/01-CONTEXT.md` — all locked decisions
- `.planning/STATE.md` — IP whitelist note, open todos
- Node.js built-in `Buffer` API — stable, no version concerns

### Secondary (MEDIUM confidence)
- ETG sandbox base URL `https://api-sandbox.worldota.net` — from CONTEXT.md (sourced from user knowledge of ETG API)
- ETG endpoint `/api/b2b/v3/hotel/info/dump/info/` for test script — inferred from REQUIREMENTS.md endpoint list; specific test endpoint TBD by team

### Tertiary (LOW confidence)
- None

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — verified from project package.json and existing code
- Architecture: HIGH — directly mirrors existing travelpayouts patterns in the same repo
- Pitfalls: HIGH (3), MEDIUM (2) — timeout/auth pitfalls from code analysis; IP whitelist from STATE.md

**Research date:** 2026-03-08
**Valid until:** 2026-09-08 (stable domain; ETG API changes would only affect Phase 2+)
