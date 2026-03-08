---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: milestone
status: executing
stopped_at: Completed 07-02-PLAN.md
last_updated: "2026-03-09T00:30:00.000Z"
progress:
  total_phases: 10
  completed_phases: 7
  total_plans: 16
  completed_plans: 16
  percent: 70
---

# Project State

**Project:** RAMIS — Hotel Integration (ETG Affiliate API)
**Milestone:** Hotel Integration
**Started:** 2026-03-08
**Last Updated:** 2026-03-09

## Current Position

**Phase:** 07-hotel-search-api ✅ COMPLETE
**Plan:** 02 complete (3/3 integration tests GREEN, route implemented)
**Status:** Phase 07 complete — ready for Phase 08
**Progress:** [███████░░░] 70% (7/10 phases complete)

## Performance Metrics

**Phases complete:** 7 / 10
**Plans complete:** 16 / 16 (phases 1-7)
**Requirements done:** 14 / 23

| Phase | Plan | Duration | Tasks | Files |
|-------|------|----------|-------|-------|
| 01-etg-core-setup | 01 | 5 min | 2 | 4 |
| 01-etg-core-setup | 02 | 3 min | 2 | 4 |
| 02-etg-provider-transformers | 01 | 2 min | 2 | 3 |
| 02-etg-provider-transformers | 02 | 1 min | 1 | 1 |
| 02-etg-provider-transformers | 03 | 2 min | 2 | 3 |
| Phase 03-payload-collection-schema P01 | 1 min | 1 tasks | 3 files |
| Phase 03-payload-collection-schema P02 | 1 min | 2 tasks | 3 files |
| Phase 03-payload-collection-schema P03 | 1 min | 2 tasks | 2 files |
| Phase 04-region-mapping P01 | 3 min | 2 tasks | 3 files |
| Phase 04-region-mapping P02 | 3min | 2 tasks | 2 files |
| Phase 05-full-hotel-dump-import P01 | 5min | 3 tasks | 3 files |
| Phase 05-full-hotel-dump-import P02 | 1min | 2 tasks | 1 files |
| Phase 07-hotel-search-api P01 | 2min | 1 task | 1 file |
| Phase 07-hotel-search-api P02 | 3min | 2 tasks | 1 file |

## Accumulated Context

### Key Decisions
- ETG dumps are Zstd-compressed (.zst) — use `fzstd` npm package (not node:zlib)
- Dump import uses MongoDB bulkWrite (not Payload ORM) — ~10x faster for bulk operations
- Live rates: Redis L1 only, no MongoDB L2. SERP TTL: 15min, HP TTL: 10min
- `match_hash` (not `search_hash`) used in hotel page API call
- Hotels collection populated via background tsx scripts (same pattern as existing seeds)
- etgRegionId on Cities/Countries (not a separate mapping table)
- Region matching: exact name → coordinate proximity (haversine < 15km) → manual JSON override
- IP whitelist required for ETG production API — develop with sandbox until whitelist confirmed
- EtgHttpClient is standalone (not subclass of existing HttpClient) — different auth + POST-only
- [01-01] etgConfig singleton throws at module load time — tests use rejects.toThrow() not expect(() => fn()).toThrow()
- [01-01] Error message format: 'Missing required env: {VAR_NAME}' — tests assert on var name substring
- [01-02] EtgHttpClient uses Buffer.from().toString('base64') not btoa() for Node.js compatibility
- [01-02] Auth header pre-computed in constructor (not per-request) — credentials are immutable
- [01-02] No retry logic in EtgHttpClient — ETG-01 explicit requirement; retries deferred to higher layers
- **[CONFIRMED] ETG integration model = affiliate links only** — search API + hotel DB + affiliate link generation; NO booking flow, NO payment processing. Booking happens entirely in Ostrovok's interface. (Confirmed by ETG account manager — see .planning/etg-affiliate-spec.md)
- Affiliate SERP base URL: `https://www.ostrovok.ru/hotels/?q={region_id}` — Phase 8 builds on this
- Affiliate Hotel Page base URL: `https://www.ostrovok.ru/rooms/{hotel_id}/` — Phase 10 deep-links here
- `partner_slug` and `utm_source` = same value (affiliate contract ID from ETG ЛК, key 16463)
- `partner_extra` = optional per-request attribution string, visible in ETG dashboard for order filtering
- Guests param encoding: `2`=2 adults, `2-2`=2 rooms 2 adults each, `2and9`=2 adults + child age 9, `2and9.12`=2 adults + children ages 9 and 12, rooms separated by `-` (e.g. `2and9.12-2`)
- Sandbox test hotels (use in all dev/test calls): `test_hotel` (full feature set incl. all tax types, board types, cancellation policies) and `test_hotel_do_not_book` (avoids accidental bookings)

- [02-01] NormalizedRate.matchHash is '' empty string placeholder — hotel page response lacks match_hash; carried from SERP in Phase 8
- [02-01] Cache key prefixes: etg:serp:* / etg:hp:* — encoded in test assertions; Wave 1 must match exactly
- [02-01] boardType maps raw meal values (ro/breakfast/bb/hb/fb/ai) — Wave 1 transformer must implement mapping
- [02-02] transformSerpResponse uses show_amount (total stay) NOT daily_prices[0] (per-night) for price field
- [02-02] taxesIncluded defaults to true when tax_data absent — no extra taxes = included by default

- [02-03] SERP TTL = 900s, HP TTL = 600s — locked per ETG-03/ETG-04
- [02-03] Cache key format: etg:{type}:{base64(sortedJSON).slice(0,24)} — matches test assertions exactly
- [02-03] EtgHttpClient JSON parsing: text() + JSON.parse() fallback — ETG API is JSON-only, content-type sniffing was incorrect
- [02-03] hotelProvider singleton exported from etg/index.ts barrel — Phases 7/8 consume via @/integrations/etg

- [03-02] ETG metadata uses collapsible (not group) — stored at document root, query: WHERE etgRegionId = N (not etg.etgRegionId = N)

- [04-01] fzstd@0.1.1 confirmed as Zstd library (pure JS, no native build) — installed in cms workspace
- [04-01] TDD RED stubs pin haversineKm/matchByName/applyOverrides signatures; cities-first precedence for applyOverrides

- [04-02] Payload select TS narrowing: 'as never' on select input collapses docs array to never[] — use 'as unknown as { docs: Array<...> }' shaped assertion on the result instead
- [04-02] map-regions.ts: native fetch() required for binary dump (NOT EtgHttpClient.request() which calls .text()+JSON.parse()); unmatched regions printed to stdout JSONL for curation

- [05-01] import type { AnyBulkWriteOperation } from 'mongodb' — type-only import, vite strips at bundle time, no direct mongodb dep needed in cms package.json
- [05-01] buildHotelDocument $set keys: locale fields use dot-notation suffix (name.en, amenities.ru), photos is NOT locale-suffixed, coordinates use coordinates.lat/coordinates.lng (Payload group notation)

- [05-02] fzstd.Decompress callback fires synchronously inside .push() — collect flushPromises[] inside callback, await Promise.all(flushPromises) after reader loop completes
- [05-02] importHotels() validates --language flag before getPayload() call — avoids unnecessary DB connection on bad args
- [05-02] BATCH_SIZE=500 for bulkWrite batches; ordered:false on every batch for partial-failure resilience
- [05-fix] import-hotels.ts top-level invocation must be guarded by ESM isMain check — prevents process.exit during vitest import

- [06-01] incremental dump uses same ETG endpoint as full dump — date in POST body switches to incremental mode
- [06-02] buildIncrementalOps: deleted records use upsert:false + $set:{isClosed:true} only; active records use upsert:true + full hotel $set
- [06-02] resolveTargetDate: `new Date('not-a-date').getTime()` is NaN — use isNaN() check to detect bad dates
- [06-02] flushIncrementalBatch tracks closedCount at parse time (before bulkWrite), not from bulkWrite result
- [06-cron] **Cron mechanism = ofelia** (Docker image `mcuadros/ofelia`) — separate container in docker-compose.yml, communicates with cms container via Docker socket (/var/run/docker.sock), triggers `docker exec cms pnpm etg:import-hotels-incremental` via labels on the cms service. Payload built-in jobs queue rejected: runs inside Next.js process (not suitable for long-running tasks), not recommended for dedicated servers with streaming workloads. System crontab rejected: not Docker-native, couples host to container internals. Two nightly runs: ru at 02:00, en at 03:00 to avoid MongoDB contention.

- [07-02] etgHotelId in Hotels collection is a number, ETG SERP hids are strings — use String(h.etgHotelId) as map key for hotelMap
- [07-02] Hotels not in CMS → hotel: null in HotelCard (not filtered out)
- [07-02] cachedJsonResponse sets Cache-Control: public, s-maxage=900, stale-while-revalidate=1800 — tests assert on s-maxage=900

### Open Todos
- [ ] Obtain ETG affiliate marker ID (partner_slug) from ETG ЛК key 16463 (needed for Phase 8 / API-04 affiliate link generation)
- [x] Confirm Ostrovok deep-link URL format with ETG account manager — DONE (see .planning/etg-affiliate-spec.md)
- [ ] Submit IP whitelist request to ETG for production API access
- [x] Decide cron mechanism for incremental dump — DONE: ofelia in docker-compose.yml (see Key Decisions)

### Blockers
None currently.

## Session Continuity

**To resume:** Read this file + .planning/ROADMAP.md + next phase plan
**Last session:** 2026-03-09T00:30:00.000Z
**Stopped at:** Phase 07 complete — hotel search API route implemented, 153 tests passing
**Next action:** Plan Phase 08 (`/gsd-plan-phase 08`) — Hotel Page API Route
