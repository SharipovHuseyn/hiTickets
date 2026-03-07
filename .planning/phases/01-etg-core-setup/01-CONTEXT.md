# Phase 1: ETG Core Setup - Context

**Gathered:** 2026-03-08
**Status:** Ready for planning

<domain>
## Phase Boundary

Create the ETG HTTP client and config module so developers can make authenticated POST JSON requests to the ETG sandbox API from the CMS. This phase delivers infrastructure only — no provider layer, no caching, no transformers. Those come in Phase 2.

</domain>

<decisions>
## Implementation Decisions

### Module structure
- Mirror the travelpayouts structure: scaffold `cms/src/integrations/etg/core/` subdirectory now
- Files: `cms/src/integrations/etg/config.ts`, `cms/src/integrations/etg/core/http-client.ts`
- Consistent with existing integration conventions — easier to extend in Phase 2

### Verification approach
- Provide a `tsx` dev script: `cms/src/integrations/etg/scripts/test-connection.ts`
- Run with: `pnpm --filter cms tsx src/integrations/etg/scripts/test-connection.ts`
- Script makes a real POST to the ETG sandbox and logs the response status + body excerpt
- Satisfies ETG-01's "manual test call against sandbox returns a non-auth-error response"
- No Vitest test for the live sandbox call (not suitable for CI)

### Missing ETG credentials behavior
- Throw at startup — crash the CMS server with a clear error message if any required ETG env var is missing
- Matches the requirement: "missing vars throw a clear startup error"
- Pattern: validate all four vars (`ETG_KEY_ID`, `ETG_API_KEY`, `ETG_BASE_URL`, `ETG_MARKER`) when `getEtgConfig()` is first called during module initialization

### Claude's Discretion
- Exact error message wording for missing env vars
- Whether to validate all four at once or fail-fast on first missing
- Log prefix convention (e.g., `[EtgHttpClient]`) — follow existing `[HttpClient]` pattern

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `getEnv(name, required)` pattern from `cms/src/integrations/travelpayouts/config.ts` — reuse this exact pattern for ETG config (copy, don't import — ETG is a separate integration)
- `ProviderConfig` type from `cms/src/integrations/travelpayouts/types.ts` — ETG has different enough auth that a new `EtgConfig` type is warranted (no `token` field, uses `keyId`/`apiKey` for Basic Auth)

### Established Patterns
- Config module exports a named `getEtgConfig()` factory + an eager `etgConfig` singleton — same as `getAviasalesConfig()` / `aviasalesConfig`
- HTTP client is a class with a `request<T>()` method returning a typed response — same shape as `HttpClient`, but implementation differs (Basic Auth header vs token query param, POST-only)
- Logging with `[EtgHttpClient]` prefix using `console.log` / `console.error`
- No default exports — named exports only

### Integration Points
- New directory: `cms/src/integrations/etg/` (peer to `cms/src/integrations/travelpayouts/`)
- Add ETG env vars to `cms/.env.example` alongside existing Travelpayouts vars
- `EtgHttpClient` is **not** registered in `provider-registry.ts` at this phase — that's Phase 2's concern

</code_context>

<specifics>
## Specific Ideas

- `EtgHttpClient` is POST-only — no GET support needed
- Auth: `Authorization: Basic base64(KEY_ID:API_KEY)` header on every request
- Default timeout: 120s (ETG SERP calls are slow)
- Retries: **disabled** for all ETG endpoints (no retry logic in this client)
- `ETG_BASE_URL` defaults to `https://api-sandbox.worldota.net` if not set
- `ETG_MARKER` is required (used later for affiliate links in Phase 8)

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 01-etg-core-setup*
*Context gathered: 2026-03-08*
