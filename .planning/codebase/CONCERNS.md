# Codebase Concerns

**Analysis Date:** 2026-03-08
**Updated:** 2026-04-11 (ETG hotel integration)

---

## Tech Debt

### PAYLOAD_API_URL duplicated across 7+ frontend files
- Issue: `process.env.PAYLOAD_API_URL || 'http://localhost:3000/api'` is copy-pasted in every route and server file. A centralized `payload.ts` SDK client exists at `frontend/src/lib/server/cms/payload.ts` but is not used by the page server loaders.
- Files: `frontend/src/routes/airports/[slug]/flights/+page.server.ts`, `frontend/src/routes/cities/[slug]/flights/+page.server.ts`, `frontend/src/routes/airlines/[slug]/flights/+page.server.ts`, `frontend/src/routes/countries/[slug]/flights/+page.server.ts`, `frontend/src/routes/flights/routes/[origin]/[destination]/+page.server.ts`, `frontend/src/lib/server/cms/flights.ts`, `frontend/src/lib/server/cms/airport-facts.ts`
- Impact: Env var name typos or URL schema changes require hunting every file. Also inconsistency: one file uses `process.env.CMS_URL` (`frontend/src/routes/api/flights/country-cards/+server.ts`), another uses `VITE_PAYLOAD_API_URL` (`frontend/src/lib/api/popular-routes-client.ts`).
- Fix approach: Centralize into a single server-side constant module. Use the existing `frontend/src/lib/server/cms/payload.ts` or a new `frontend/src/lib/server/config.ts`.

### `type PayloadClient = any` in large route handlers
- Issue: `PayloadClient` is typed as `any` in two of the most complex files. This removes all type-safety for every payload call within those files.
- Files: `cms/src/app/api/v1/airports/[code]/page/route.ts:17`, `cms/src/app/api/v1/routes/flights/page/route.ts:20`
- Impact: No IDE autocomplete, runtime errors from payload API misuse go undetected at compile time. Both files are the largest in the codebase (429 and 534 lines respectively).
- Fix approach: Use the `Payload` type from the `payload` package directly (as done in `cms/src/integrations/travelpayouts/enrichment.ts`).

### Hardcoded production URL in schema builders
- Issue: `siteUrl` is hardcoded as `'https://hitickets.ru'` in two places. Additionally, `schema.url` for airlines is hardcoded with the same domain.
- Files: `frontend/src/lib/utils/schema-builders.ts:39`, `frontend/src/lib/utils/schema-builders.ts:197`
- Impact: JSON-LD schema will have wrong URLs in staging/development environments. Multiple TODOs acknowledge this is unfinished.
- Fix approach: Read from `PUBLIC_SITE_URL` env var or from the `SiteGlobals` CMS document. The `siteGlobals` argument is already passed to the function.

### `PayloadSecret` and `DATABASE_URI` silently fall back to empty string
- Issue: `process.env.PAYLOAD_SECRET || ''` and `process.env.DATABASE_URI || ''` default to empty strings rather than throwing at startup.
- Files: `cms/src/payload.config.ts:109`, `cms/src/payload.config.ts:114`
- Impact: CMS will start with no encryption secret (all tokens invalid) or attempt to connect to no database, causing obscure runtime failures rather than a clear startup error.
- Fix approach: Remove the `|| ''` fallback so missing vars throw at boot, matching the pattern in `cms/src/integrations/travelpayouts/config.ts` which uses `getEnv()` with `required=true`.

### `aviasalesConfig` and `tutuConfig` are module-level singletons that call `getEnv`
- Issue: These constants are evaluated at module import time (`cms/src/integrations/travelpayouts/config.ts:27,42`). If `TRAVELPAYOUTS_TOKEN` is missing, the entire module fails to import and crashes any route that transitively imports the integration.
- Files: `cms/src/integrations/travelpayouts/config.ts`
- Impact: Startup failure with a non-obvious error if the env var is missing. No graceful degradation.
- Fix approach: Use lazy initialization (getter function called at request time) or add a startup health check that surfaces missing vars clearly.

### `{@html}` content rendering without sanitization
- Issue: CMS content is rendered directly via Svelte's `{@html ...}` in multiple routes. Content originates from the CMS (Lexical editor output) but is not sanitized before rendering.
- Files: `frontend/src/routes/airlines/[slug]/flights/+page.svelte:195`, `frontend/src/routes/privacy-policy/+page.svelte:13`, `frontend/src/routes/terms-of-use/+page.svelte:11`, `frontend/src/lib/components/PictureSeoBlock.svelte:61`, `frontend/src/lib/components/Section/TitleGroup.svelte:38`
- Impact: If the CMS admin account is compromised, or if CMS input validation is bypassed, attackers can inject arbitrary HTML/JS into pages (stored XSS).
- Fix approach: Run content through a sanitizer (e.g., `DOMPurify` on client, `sanitize-html` on server) before `{@html}` injection. JSON-LD in `frontend/src/lib/components/seo/JsonLd.svelte:26` is lower risk but should also be reviewed.

---

## Known Bugs

### Non-atomic find-then-update race condition in L2 cache writes
- Symptoms: Duplicate `travelpayouts-cache` documents can be created under concurrent requests for the same cache key.
- Files: `cms/src/integrations/travelpayouts/core/cache-manager.ts:144-173`
- Trigger: Two concurrent requests hit a cold cache at the same time. Both call `payload.find()` (returning empty), both then call `payload.create()`, resulting in a duplicate key violation (the field has `unique: true`), which causes a write error.
- Workaround: The error is caught and logged but data is not returned to cache, requiring re-fetch on next request.

### Geo detection uses plain HTTP to external API
- Symptoms: Geo-detection API calls may be intercepted in transit.
- Files: `frontend/src/lib/server/geo/index.ts:13`
- Trigger: `const TRAVELPAYOUTS_API_URL = 'http://api.travelpayouts.com'` — note `http://` not `https://`. The IP address of every user making a request is sent unencrypted.
- Workaround: None currently.

### Enrichment function has console.log left inline on function signature line
- Symptoms: `console.log` call is fused directly onto the line with the function body opening brace (missing newline), which could confuse some linters/parsers.
- Files: `cms/src/integrations/travelpayouts/enrichment.ts:238`
- Trigger: `): Promise<EnrichedFlight[]> {  console.log('[ENRICHMENT] Starting enrichment...` — no newline between `{` and `console.log`.

---

## Security Considerations

### No authentication on public CMS API proxy routes
- Risk: All `GET /api/v1/...` endpoints in the CMS are unauthenticated and publicly accessible. This includes the Travelpayouts proxy routes that forward requests to the paid external API.
- Files: `cms/src/app/api/v1/travelpayouts/flights/directions/route.ts`, `cms/src/app/api/v1/travelpayouts/flights/popular-routes/route.ts`, `cms/src/app/api/v1/travelpayouts/country-cards/route.ts`, and all other `cms/src/app/api/v1/` routes
- Current mitigation: Rate limiting on the outbound Travelpayouts API side (`cms/src/integrations/travelpayouts/core/rate-limiter.ts`). No inbound request rate limiting.
- Recommendations: Add IP-based rate limiting on the CMS API endpoints. Consider requiring a shared secret header for the frontend→CMS internal calls.

### `TravelpayoutsCache` collection has fully open create/update/delete access
- Risk: Any unauthenticated user can write, update, or delete cache entries via the Payload REST API (`POST /api/travelpayouts-cache`, `PATCH /api/travelpayouts-cache/:id`, `DELETE /api/travelpayouts-cache/:id`).
- Files: `cms/src/collections/TravelpayoutsCache/config.ts:12-17`
- Current mitigation: None.
- Recommendations: Change `create`, `update`, `delete` access to `isAdminOrAPIKey` or at minimum `({ req }) => Boolean(req.user)`.

### All cookies set with `httpOnly: false`
- Risk: All preference and geo cookies (`currency`, `locale`, `userGeo`) are set with `httpOnly: false`, making them readable to any JavaScript code running on the page, including third-party scripts.
- Files: `frontend/src/hooks.server.ts:17`, `frontend/src/hooks.server.ts:26`, `frontend/src/hooks.server.ts:81`, `frontend/src/routes/api/geo/+server.ts:41`
- Current mitigation: Cookies only contain non-sensitive preference data (locale, currency, city IATA code). No session tokens.
- Recommendations: This is a deliberate design choice (comment says "Доступно в JavaScript") but should be re-evaluated if more sensitive data is ever added to cookies.

### PAYLOAD_SECRET falls back to empty string (weak encryption)
- Risk: An empty Payload secret means all JWT tokens are signed with an empty string — trivially forgeable.
- Files: `cms/src/payload.config.ts:109`
- Current mitigation: If the env var is missing, the app would start but login tokens could be forged.
- Recommendations: Remove the `|| ''` fallback.

---

## Performance Bottlenecks

### No request timeout on frontend→CMS fetches
- Problem: Page server load functions call the CMS API (`fetch(url.toString())`) without any timeout or `AbortSignal`. If the CMS is slow or unresponsive, the frontend request will hang indefinitely, potentially exhausting server resources.
- Files: `frontend/src/routes/airports/[slug]/flights/+page.server.ts:54`, `frontend/src/routes/countries/[slug]/flights/+page.server.ts:33`, `frontend/src/routes/cities/[slug]/flights/+page.server.ts:28`, `frontend/src/routes/airlines/[slug]/flights/+page.server.ts:40`, `frontend/src/routes/flights/routes/[origin]/[destination]/+page.server.ts:23`
- Cause: Native `fetch` has no default timeout.
- Improvement path: Add `signal: AbortSignal.timeout(10000)` to each fetch call.

### Large unbounded DB reads in API routes
- Problem: Several routes fetch up to 1000 records from MongoDB in a single query with no pagination.
- Files: `cms/src/app/api/v1/page-static.ts:86` (airports by country, limit 1000), `cms/src/app/api/v1/countries/utils/build-refs.ts:55` and `:112` (limit 1000), `cms/src/integrations/travelpayouts/core/cache-manager.ts:236` (limit 1000 for bulk invalidation)
- Cause: No cursor-based pagination for administrative/aggregation queries.
- Improvement path: Either add true pagination with cursors, or ensure indexes exist on the queried fields (`country`, `iataCode`).

### `getPayload()` called inside every request handler (18 call sites)
- Problem: Each API route calls `await getPayload({ config })` on every request. While Payload caches the instance internally, the config resolution and async initialization overhead runs per request.
- Files: All 18 route handlers under `cms/src/app/api/v1/`
- Cause: No shared singleton wrapper around `getPayload` at the module level.
- Improvement path: Create a module-level cached promise: `const payloadPromise = getPayload({ config }); export const getPayloadInstance = () => payloadPromise;`.

### Enrichment fetches run 3 separate sequential queries per batch
- Problem: `enrichFlights()` makes 3 sequential `payload.find()` calls (cities, then airports, then airlines) rather than parallelizing them.
- Files: `cms/src/integrations/travelpayouts/enrichment.ts:259-308`
- Cause: Sequential `await` — each query waits for the previous to complete.
- Improvement path: Wrap all three queries in `Promise.all([citiesQuery, airportsQuery, airlinesQuery])`.

### No cache stampede protection in `getCachedOrBuild`
- Problem: The cache-aside utility has no locking mechanism. On a cold cache (e.g., after Redis restart), many concurrent requests for the same key will all miss, all call `onMiss()`, and all attempt to write to the cache simultaneously.
- Files: `cms/src/app/api/v1/page-cache-utils.ts:90-127`
- Cause: No mutex, promise deduplication, or lock before `onMiss` execution.
- Improvement path: Use a per-key in-flight promise map to deduplicate concurrent misses.

---

## Fragile Areas

### Monolithic page route handlers (429–534 lines each)
- Files: `cms/src/app/api/v1/routes/flights/page/route.ts` (534 lines), `cms/src/app/api/v1/airports/[code]/page/route.ts` (429 lines), `cms/src/app/api/v1/countries/[code]/page/route.ts` (352 lines)
- Why fragile: All data-fetching, caching, enrichment, and response-building logic lives in a single `GET` function. Adding new fields or changing caching behavior requires modifying these large files with many interdependencies.
- Safe modification: Read the full file before making any changes. Each handler has multiple `getCachedOrBuild` sections that must all return compatible shapes with the response type.
- Test coverage: Integration tests exist for some endpoints (`cms/tests/int/route-flights-page.int.spec.ts`) but do not test individual sub-functions within the handlers.

### Dual payload-types.ts files (must stay in sync)
- Files: `cms/src/payload-types.ts` (4585 lines), `frontend/src/lib/server/cms/payload-types.ts` (4585 lines — exact copy)
- Why fragile: Any schema change in Payload CMS regenerates `cms/src/payload-types.ts` but does not automatically update the frontend copy. The frontend can silently use stale type definitions.
- Safe modification: After any CMS schema change and `payload generate:types` run, manually copy `cms/src/payload-types.ts` to `frontend/src/lib/server/cms/payload-types.ts`.
- Test coverage: No tests verify type consistency between the two files.

### Legacy double-serialization format in L2 cache
- Files: `cms/src/integrations/travelpayouts/core/cache-manager.ts:77-93`
- Why fragile: Old cache documents store data as a JSON string (double-serialized). New documents store data as an object. The manager checks `typeof doc.data === 'string'` to determine format. If a bug causes a new-format entry to contain a string, it will be silently double-deserialized and produce incorrect data.
- Safe modification: Do not store string values directly in the `data` field. Monitor the log line `[CacheManager] L2 hit (legacy format)` — if it appears frequently, migrate old documents and remove the compatibility branch.

### Hotel routes have placeholder UI but no server-side data loading
- Files: `frontend/src/routes/hotels/+page.svelte` (267 lines, placeholder data), `frontend/src/routes/hotels/search/+page.svelte` (882 lines, placeholder data), `frontend/src/routes/hotels/[slug]/+page.svelte` (0 bytes — empty)
- Why fragile: The hotels landing and search pages render full UI with hardcoded placeholder data but have no `+page.server.ts` files — no actual API calls. The hotel detail page (`[slug]`) is completely empty. Users navigating to these routes see fake data that may mislead.
- Safe modification: Adding real data requires ETG API integration (Phases 7-12). Until then, the placeholder data serves as a UI development scaffold only. Consider adding a visible "demo data" banner.

### Empty skeleton routes for railways (6+ files, 0 lines each)
- Files: All files under `frontend/src/routes/railways/` (`.svelte` files are 0 bytes, except route pages with basic UI)
- Why fragile: These routes exist in the router but render nothing. Navigating to `/railways` returns a 200 with an empty page — no 404, no error, no "coming soon" message.
- Safe modification: Either remove the empty route files or add placeholder content. Adding real implementations requires corresponding CMS globals (partially defined — e.g., `RailwaysPage` globals exist in `cms/src/payload.config.ts`).

---

## ETG Integration Concerns

### ETG API requires IP whitelisting
- Risk: ETG/Worldota API endpoints require server IP to be pre-registered in the partner portal. Deploying to a new server or changing IP addresses will break all hotel API calls until the new IP is whitelisted.
- Impact: Blocks development/testing from any non-whitelisted IP. Sandbox environment may have separate whitelisting requirements.
- Mitigation: Document whitelisting procedure. Keep sandbox credentials available for development with known IPs.

### ETG content must not be indexed for search/SEO
- Risk: ETG contract prohibits indexing hotel photos, descriptions, and reviews for search engines. Using `{@html}` with ETG content or rendering it in SSR without `noindex` meta tags violates the agreement.
- Impact: Contract violation could result in API access revocation.
- Mitigation: All ETG content pages must include `<meta name="robots" content="noindex">` or serve content only via client-side rendering. ETG photos must not have SEO alt-text. Reviews and POI data must not appear in sitemaps.

### ETG dump download links expire after ~24 hours
- Risk: The `/api/b2b/v3/hotel/info/dump/` endpoint returns a signed URL that expires. If the import job fails mid-download and retries after expiry, it must re-request the dump link.
- Impact: Long-running or interrupted imports need retry logic that handles link re-acquisition.
- Mitigation: Import pipeline should check link freshness before download and re-request if near expiry.

### TripAdvisor reviews must not be displayed
- Risk: ETG reviews dump may include TripAdvisor-sourced reviews. Displaying these violates TripAdvisor terms.
- Impact: Legal liability.
- Mitigation: Filter reviews by source during import — only store/display reviews where `source !== "tripadvisor"`.

### fzstd dependency not yet installed
- Risk: ETG dump files are compressed with Zstandard (`.jsonl.zst`). The `fzstd` npm package is planned but not yet in `cms/package.json`.
- Impact: Dump import pipeline (Phase 5) cannot run until the dependency is installed.
- Mitigation: Install `fzstd` as part of Phase 5 implementation.

---

## Scaling Limits

### In-memory L1 cache limited to 1000 entries
- Current capacity: `cacheConfig.maxL1Size: 1000` entries in memory map (`cms/src/integrations/travelpayouts/config.ts:57`)
- Limit: When Redis is unavailable, the fallback in-memory map holds at most 1000 entries with no eviction policy documented in the class.
- Scaling path: Implement LRU eviction in the memory cache fallback, or ensure Redis is always available in production.

### MongoDB `travelpayouts-cache` collection has no TTL index
- Current capacity: Collection grows unbounded — expired documents are only excluded by the `expiresAt: { greater_than: now }` query filter on read.
- Limit: Over time, the collection accumulates millions of expired documents, slowing all cache reads.
- Scaling path: Add a MongoDB TTL index on `expiresAt` in the collection definition (Payload's `indexes` field), or add a periodic cleanup job.

---

## Dependencies at Risk

### 4 deprecated Aviasales API types still defined (unused in active code)
- Risk: `CheapestTicketsParams`, `DirectFlightsParams`, `PopularRoutesParams`, `CheapByMonthParams` are marked `@deprecated` in types and endpoints files. While the active code uses the newer `PricesForDatesParams` and `GroupedPricesParams`, the deprecated types remain in the codebase and could be accidentally used.
- Impact: Calling deprecated Travelpayouts API endpoints may return unexpected results or fail entirely as the vendor removes them.
- Migration plan: Remove deprecated type definitions in `cms/src/integrations/travelpayouts/providers/aviasales/types.ts:539-588` and `cms/src/integrations/travelpayouts/providers/aviasales/endpoints.ts:76-91`.

---

## Missing Critical Features

### No request-level rate limiting on the CMS public API
- Problem: The CMS exposes a public HTTP API with no inbound rate limiting. Only the outbound Travelpayouts API calls are rate-limited.
- Blocks: Protection against DoS attacks and API key exhaustion via abuse of the Travelpayouts proxy.

### No fetch timeout on frontend→CMS server-side requests
- Problem: SSR page load functions have no timeout for CMS API calls.
- Blocks: Graceful degradation when CMS is slow — users will see hanging requests instead of fallback content.

### Flight search page is empty stub
- Problem: `frontend/src/routes/flights/search/+page.svelte` is 0 bytes.
- Blocks: Users navigating to `/flights/search` see a blank page.

---

## Test Coverage Gaps

### CMS page route handlers have no direct unit tests
- What's not tested: The business logic inside `cms/src/app/api/v1/airports/[code]/page/route.ts`, `cms/src/app/api/v1/cities/[code]/page/route.ts`, `cms/src/app/api/v1/airlines/[code]/page/route.ts`, `cms/src/app/api/v1/countries/[code]/page/route.ts`, and `cms/src/app/api/v1/routes/flights/page/route.ts`
- Files: 5 route handlers totalling ~1921 lines
- Risk: Cache key construction bugs, enrichment failures, edge cases in empty data handling all go undetected.
- Priority: High

### L2 cache race condition is untested
- What's not tested: Concurrent write to `travelpayouts-cache` collection when two requests miss simultaneously
- Files: `cms/src/integrations/travelpayouts/core/cache-manager.ts:144-173`
- Risk: Duplicate document errors in production under load, causing cache misses and extra external API calls.
- Priority: Medium

### Frontend route load functions lack server-side tests
- What's not tested: Error paths in `+page.server.ts` files (CMS timeout, 500 responses, malformed JSON)
- Files: All `frontend/src/routes/*/+page.server.ts` files
- Risk: Silent failures when the CMS API returns unexpected responses.
- Priority: Medium

### Hotels frontend has placeholder UI but no data integration tests
- What's not tested: Hotel landing and search pages use hardcoded placeholder data — no integration tests verify data flow from ETG API → CMS → frontend. Hotel detail page is empty.
- Files: `frontend/src/routes/hotels/+page.svelte`, `frontend/src/routes/hotels/search/+page.svelte`, `frontend/src/routes/hotels/[slug]/+page.svelte`
- Risk: When real ETG data is wired up (Phases 10-12), integration issues between ETG schema, CMS collections, and frontend expectations will only be caught manually.
- Priority: Low (blocked by ETG integration implementation)

### Railways CMS globals are defined but their frontend pages are empty
- What's not tested: No tests verify data flow for railway routes (pages don't exist yet)
- Files: `frontend/src/routes/railways/`
- Risk: When pages are implemented, integration issues may emerge.
- Priority: Low (blocked by feature implementation)

---

*Concerns audit: 2026-03-08, updated 2026-04-11 (ETG hotel integration)*
