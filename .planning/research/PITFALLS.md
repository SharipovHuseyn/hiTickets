# Domain Pitfalls

**Domain:** Hotel search portal — ETG Affiliate API integration (TypeScript / Next.js / Payload CMS v3 / MongoDB / Redis)
**Researched:** 2026-03-08
**Sources:** ETG/WorldOTA official docs (docs.emergingtravel.com), Next.js App Router docs, Payload CMS v3 docs

---

## Critical Pitfalls

Mistakes that cause rewrites, production outages, or data integrity failures.

---

### Pitfall 1: Caching the Hotelpage (HP) Response

**What goes wrong:** Developer sees SERP caching works fine, applies the same Redis caching strategy to `/hotel/page/` responses. Rates appear stale or unbookable at checkout.

**Why it happens:** ETG docs explicitly forbid caching HP responses. The `book_hash` embedded in each rate has a 24-hour lifetime, but the *availability* behind it can evaporate in minutes. A cached rate shown as available may fail at prebook/booking.

**Consequences:** Users click a rate, supplier rejects it. Support complaints, lost affiliate revenue, potential ETG contract violation.

**Prevention:**
- Cache HP responses in Redis with a **short TTL (≤10 min)** — this is acceptable as "near-live" for UX, but document why and ensure the TTL is never lengthened without re-reading ETG's terms.
- The PROJECT.md decision (10 min Redis L1 for hotelpage) is already correct — do not increase this TTL.
- Never store HP responses in MongoDB L2.

**Detection:** ETG docs state "do not cache hotelpage responses." Any PR adding MongoDB storage of HP data is a red flag.

---

### Pitfall 2: Zstd vs. Gzip Dump Decompression

**What goes wrong:** Developer assumes dump files are gzip (`.gz`) — a common format — and uses Node.js's built-in `zlib` module. Decompression fails silently or throws, blocking initial hotel import.

**Why it happens:** ETG changed dump format to Zstd (`.zst`). Older community posts/examples reference gzip. `zlib` does not handle Zstd.

**Consequences:** Hotel dump import fails. `Hotels` collection stays empty. Search returns empty enrichment (no names, photos, stars).

**Prevention:**
- Use the `@mongodb-js/zstd` or `fzstd` (pure-JS) or `node-zstd` package for decompression.
- Verify by inspecting the first bytes of the downloaded file: Zstd magic bytes are `0xFD 0x2F 0xB5 0x28`.
- Process as a stream — do not load entire compressed dump into memory.

**Detection:** Import script fails at decompression step, or produces zero records.

---

### Pitfall 3: Dump URL is Temporary (1-Hour Expiry)

**What goes wrong:** Developer stores the S3 presigned URL returned by the dump endpoint, then uses it in a scheduled job hours later. The download fails with 403/expired.

**Why it happens:** The dump endpoint returns a **temporary URL valid for 1 hour**. It is not a stable CDN URL.

**Consequences:** Scheduled dump job fails silently, `Hotels` collection stops updating, data goes stale.

**Prevention:**
- Always call the dump API endpoint immediately before downloading — never store the URL.
- In the scheduled job: Step 1 = call API to get fresh URL → Step 2 = immediately stream download.
- Add assertion: if time between URL fetch and download start exceeds 5 minutes, re-fetch URL.

**Detection:** Download step fails with HTTP 403 or "URL expired" error.

---

### Pitfall 4: Missing `residency` Parameter Causes Price Discrepancies

**What goes wrong:** Developer omits the `residency` field (passport country) from SERP and HP requests. Prices shown differ from what the hotel charges the guest. ETG disputes and chargebacks follow.

**Why it happens:** `residency` is an optional parameter in the API schema, so it's easy to skip. But ETG uses it for country-specific pricing (e.g., Russian residents get different rates than foreign tourists).

**Consequences:** Price shown ≠ price charged. Affiliate revenue disputes, user complaints, potential deactivation.

**Prevention:**
- Always pass `residency` (ISO 3166-1 alpha-2, lowercase) in all SERP and HP requests.
- Default to a sensible value for your user base (e.g., `"ru"` for hitickets.ru) with an option to override.
- Document this as a required field even if the API schema marks it optional.

**Detection:** Price shown in search ≠ price at booking confirmation. A/B test with and without residency to confirm.

---

### Pitfall 5: Sandbox ≠ Production Behavior (Different Hosts + Severe Limitations)

**What goes wrong:** Integration is built and tested entirely on sandbox. Goes to production and breaks: currency is wrong, rates are missing, region IDs don't work, etc.

**Why it happens:** Sandbox has hardcoded limitations:
- Only 4 valid `region_id` values
- Max 5 rates per hotel
- Currency always USD, language always `en`
- Card payments unavailable
- `search_hash` behavior differs
- `dump_not_ready` errors reproducible by requesting any language ≠ `en`

**Consequences:** Integration appears to work in sandbox, fails or behaves unexpectedly in production.

**Prevention:**
- Use sandbox only for auth validation and basic request/response shape testing.
- Test with production credentials (after IP whitelisting) as early as possible.
- Never extrapolate sandbox behavior to production (rate counts, currency, region coverage).
- Keep sandbox and production config clearly separated via env vars (`ETG_HOST`, not just credentials).

**Detection:** Works in sandbox, fails or returns incorrect data in production.

---

### Pitfall 6: IP Whitelist Not Set Up Before Production Testing

**What goes wrong:** Developer gets production credentials, tries to hit production API, gets auth failures. Keeps retrying. Gets IP banned.

**Why it happens:** ETG requires server IPs to be whitelisted before production access. Repeated auth failures (wrong credentials or non-whitelisted IP) can trigger an IP ban.

**Consequences:** Production testing blocked. IP ban delays launch. Requires ETG support intervention to unban.

**Prevention:**
- Submit server IPs to ETG *before* any production API calls.
- Use sandbox for all development and testing until whitelist is confirmed.
- Implement exponential backoff on auth failures — never retry auth failures in a tight loop.
- Treat `401` responses as hard stops, not retry candidates.

**Detection:** Consistent `401` errors from production endpoint. Check ETG support whether IP is banned.

---

### Pitfall 7: Payload CMS Bulk Upsert Performance (1M Hotels)

**What goes wrong:** Developer uses Payload's standard `create`/`update` API to import hotels from the full dump. Import takes days, times out, or crashes.

**Why it happens:** Payload CMS v3 does not have native bulk upsert. Each Payload `create` call runs hooks, validation, access control, and individual MongoDB writes. At 1M documents, this is unusable.

**Consequences:** Initial hotel import fails or takes prohibitively long. Incremental updates also too slow.

**Prevention:**
- Bypass Payload's ORM layer for bulk operations. Use the underlying MongoDB driver directly (via `mongoose` or `mongodb` client) with `bulkWrite([{ updateOne: { filter, update, upsert: true } }])`.
- Use batch sizes of 500–1000 documents per `bulkWrite` call.
- Run as a background `tsx` script, never in a route handler.
- After bulk import, run Payload's `reindex` if needed for search indexes.

**Detection:** Import script running longer than 30 minutes for first 10k records is a signal to switch strategy.

---

### Pitfall 8: Missed Incremental Dump = Silent Data Staleness

**What goes wrong:** Scheduled incremental dump job fails one day (network issue, deploy during job window). No backfill happens. Hotels collection silently drifts from ETG's current inventory.

**Why it happens:** ETG provides no backfill for specific missed days. If you miss day N's incremental, you cannot request it later — you must wait for the next weekly full dump.

**Consequences:** Hotels collection shows stale data: wrong prices, wrong availability hints, hotels that no longer exist.

**Prevention:**
- Log every dump job run with outcome (success/failure, records processed, timestamp).
- Alert on missed incremental dump runs.
- If incremental misses exceed 3 consecutive days, trigger a full dump re-import.
- Store `last_successful_incremental` timestamp and compare against expected schedule.

**Detection:** `last_update` field in dump response shows a date older than yesterday.

---

### Pitfall 9: `search_hash` is `null` in Affiliate API SERP Response

**What goes wrong:** Developer reads the B2B API docs and expects a `search_hash` field in the SERP response for use in the HP call. It's `null` for the affiliate API. HP call uses `match_hash` instead.

**Why it happens:** ETG's B2B and Affiliate APIs share documentation, but behavior differs. `search_hash` is only populated in the full B2B context, not the affiliate SERP.

**Consequences:** HP call fails or returns no rates if `search_hash` is incorrectly passed where `match_hash` is needed.

**Prevention:**
- Use `match_hash` (from individual hotel object in SERP response) when calling `/hotel/page/`.
- Do not pass `search_hash` to HP — pass `match_hash`.
- Test HP calls explicitly and verify rates are returned.

**Detection:** HP call returns 0 rates or an error about invalid hash.

---

### Pitfall 10: Non-Included Taxes Shown in Rate Total

**What goes wrong:** Developer adds all taxes to the displayed rate. Rates with `included_by_supplier: false` taxes get a different total at the hotel. User surprise at checkout ("hidden fees").

**Why it happens:** ETG rate objects include taxes that may or may not be included in the displayed price. `included_by_supplier: false` means the guest pays those taxes separately at the hotel.

**Consequences:** Misleading price display. User complaints. Potential consumer protection issues.

**Prevention:**
- Always check `included_by_supplier` flag on each tax line.
- Display `included_by_supplier: false` taxes as "+ taxes at property" below the rate, never add to total.
- Show rate total as ETG provides, with taxes-at-property clearly noted.

**Detection:** Rate total shown in UI ≠ rate total in ETG response data.

---

### Pitfall 11: `maxDuration` in Next.js Does Not Enforce a Server Timeout

**What goes wrong:** Developer sets `export const maxDuration = 100` in the route segment config, assuming ETG's 100s SERP timeout is covered. The request hangs indefinitely in self-hosted Node.js.

**Why it happens:** `maxDuration` is a hint to deployment platforms (Vercel, etc.), not a Node.js runtime timeout. In self-hosted Next.js, it has no effect.

**Consequences:** Slow ETG responses can hang route handlers indefinitely, exhausting server connections.

**Prevention:**
- Implement `AbortController` with `setTimeout` in the ETG HTTP client for all requests.
- Recommended timeouts: SERP = 30s (not 100s — ETG's own best practices recommendation), HP = 15s.
- Do not rely on `maxDuration` for timeout enforcement.

**Detection:** Route handler appears to hang when ETG is slow. No timeout error is thrown.

---

### Pitfall 12: Treating `hotels_not_found` as an Error

**What goes wrong:** Developer adds generic error handling that returns HTTP 500 on any ETG error. `hotels_not_found` (valid response for a region with no matching hotels) triggers a 500 to the frontend.

**Why it happens:** ETG returns structured error responses for "empty" results rather than an empty array. This is a semantic difference from REST conventions.

**Consequences:** Frontend shows an error state instead of "no results found" for valid searches.

**Prevention:**
- Handle `hotels_not_found` as a normal empty-results response (HTTP 200, empty list).
- Map `invalid_region_id` to a 400-level response ("This city cannot be searched for hotels").
- Only propagate genuine errors (auth failures, rate limits, server errors) as 5xx.

**Detection:** Frontend shows error state on valid searches for cities with no ETG hotels.

---

## Moderate Pitfalls

---

### Pitfall 13: Children Ages as Non-Integer Types

**What goes wrong:** Children ages passed as strings or floats (e.g., `"7"` or `7.0`). ETG rejects the request.

**Prevention:** Always pass children ages as a plain integer array (e.g., `[7, 15]`). Validate at the route handler level before forwarding to ETG. Max 4 children per room, max age 17.

---

### Pitfall 14: Using `id` (String Slug) Instead of `hid` (Numeric) for Hotels

**What goes wrong:** Developer uses the string `id` field from older ETG responses as the hotel identifier. ETG is deprecating `id` in favor of `hid` (numeric).

**Prevention:** Use `hid` (numeric) as the primary hotel identifier in the `Hotels` collection and all API calls. Store both `hid` and `id` during transition, but index and query on `hid`.

---

### Pitfall 15: SERP Response Size Overwhelming Redis

**What goes wrong:** A SERP response for a popular city (Istanbul, Moscow) can contain hundreds of hotels × multiple rates = 500KB–2MB JSON. Storing this in Redis as a single key causes memory pressure and slow cache reads.

**Prevention:**
- Store SERP responses with a short TTL (15 min) — don't trade correctness for storage.
- Consider storing only hotel IDs + rate summary in Redis and re-fetching static data from MongoDB on cache hit.
- Monitor Redis memory usage after launch and adjust if needed.

---

### Pitfall 16: Rate Limit Violations Causing IP Ban

**What goes wrong:** Retry logic on rate limit errors (429) retries immediately. Repeated violations escalate to an IP ban.

**Prevention:**
- Respect `X-RateLimit-Reset` header — wait until reset timestamp before retrying.
- Implement exponential backoff with jitter.
- Never retry on `401` (auth failure) — treat as hard stop, alert.
- Log all rate limit hits for ETG usage monitoring.

---

### Pitfall 17: Payload Admin UI Performance with Large Hotels Collection

**What goes wrong:** Payload admin panel is used to browse/search the `Hotels` collection. With 500K–1M documents, list view times out, count queries time out, filters are unusable.

**Prevention:**
- Never use Payload admin to manage the Hotels collection in bulk.
- Add MongoDB indexes on `hid`, `name`, `region_id`, `country_id` to speed up targeted admin queries.
- Consider limiting Hotels collection in admin to filtered views (e.g., featured hotels only).
- Dump processing should go through direct MongoDB driver, not Payload admin.

---

## Minor Pitfalls

---

### Pitfall 18: `book_hash` Lifetime Confusion

**What goes wrong:** Developer assumes the `book_hash` from an HP response has the same short lifetime as a SERP `match_hash`. Implements unnecessary re-fetching.

**Prevention:** `book_hash` lifetime is 24 hours (from HP response). `match_hash` from SERP is shorter. Document these explicitly in the ETG provider layer. No need to re-fetch HP just to refresh `book_hash`.

---

### Pitfall 19: Sandbox `dump_not_ready` During Development

**What goes wrong:** Developer tries to test dump processing in sandbox and consistently gets `dump_not_ready` errors.

**Prevention:** Trigger `dump_not_ready` in sandbox by requesting language ≠ `en` (documented in ETG sandbox docs). For actual dump processing tests, download a real sandbox dump only with `language: "en"`. Better yet, download once and use the local file for repeated import testing.

---

### Pitfall 20: Incremental Dump Does Not Signal Deletions

**What goes wrong:** Developer assumes hotels absent from the incremental dump have been removed from ETG inventory. Flags or deletes those records in the `Hotels` collection.

**Prevention:** Hotels absent from the incremental dump are simply "unchanged," not deleted. Only the weekly full dump reflects the true current hotel inventory. Never delete based on incremental dump absence.

---

## Integration Gotchas Quick-Reference

| Gotcha | Correct Behavior |
|--------|-----------------|
| Auth format | HTTP Basic Auth: `KEY_ID` = username, `API_KEY` = password |
| Sandbox host | `api-sandbox.worldota.net` (different host, not just different creds) |
| Dump format | Zstd (`.zst`), NOT gzip — use `fzstd` or `@mongodb-js/zstd` |
| Dump URL expiry | 1 hour — re-call API before every download |
| HP caching | Never store in MongoDB L2. Redis L1 ≤10 min is acceptable |
| `residency` field | Always pass — omitting causes price discrepancies |
| `search_hash` in SERP | Is `null` for affiliate API — use `match_hash` per hotel instead |
| `hotels_not_found` | Normal empty result — return 200 + empty list, not 500 |
| Children ages | Integer array only, max 4 children, max age 17 |
| Hotel identifier | Use `hid` (numeric), not `id` (string slug) |
| `maxDuration` | Not a runtime timeout in self-hosted Node.js — use `AbortController` |
| Incremental deletions | Absence ≠ deleted — only full dump reflects true inventory |

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|-------------|---------------|------------|
| ETG provider setup | IP whitelist not ready → production blocked | Submit IPs before any production calls |
| Hotel dump import | Zstd decompression, Payload bulk upsert, URL expiry | Use MongoDB `bulkWrite`, `fzstd`, re-fetch URL before download |
| Regions mapping | Region IDs in sandbox limited to 4 — false sense of coverage | Use production credentials for region coverage testing |
| SERP endpoint | `residency` omitted, `hotels_not_found` treated as error, timeout handling | Enforce `residency`, map ETG errors to HTTP semantics, use `AbortController` (30s) |
| HP endpoint | Caching in L2, `search_hash` vs `match_hash` confusion | Never cache in MongoDB L2, use `match_hash` from SERP |
| Price display | Non-included taxes added to total | Always check `included_by_supplier` flag |
| Scheduled jobs | Missed incremental dump, no alerting | Log every run, alert on failure, trigger full dump after 3 consecutive misses |

---

## Sources

- ETG Best Practices: https://docs.emergingtravel.com/docs/best-practices-for-apiv3/
- ETG Auth & Rate Limits: https://docs.emergingtravel.com/docs/fundamentals/authorization/
- ETG Errors: https://docs.emergingtravel.com/docs/fundamentals/errors/
- ETG Sandbox: https://docs.emergingtravel.com/docs/fundamentals/sandbox/
- ETG Full Dump: https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-dump/
- ETG Incremental Dump: https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-incremental-dump/
- ETG SERP: https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/
- ETG Hotelpage: https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/
- Next.js maxDuration: https://nextjs.org/docs/app/api-reference/file-conventions/route-segment-config#maxduration
- Payload CMS v3 Database: https://payloadcms.com/docs/database/overview
