# Project State

**Project:** RAMIS — Hotel Integration (ETG Affiliate API)
**Milestone:** Hotel Integration
**Started:** 2026-03-08
**Last Updated:** 2026-03-08

## Current Position

**Phase:** Not started
**Plan:** -
**Status:** Planning complete, ready to execute
**Progress:** ░░░░░░░░░░ 0%

## Performance Metrics

**Phases complete:** 0 / 10
**Plans complete:** 0 / ?
**Requirements done:** 0 / 23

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

### Open Todos
- [ ] Obtain ETG affiliate marker ID from account manager (needed for Phase 10 / FRONT-02)
- [ ] Confirm Ostrovok deep-link URL format with ETG account manager (needed for Phase 8 / API-04)
- [ ] Submit IP whitelist request to ETG for production API access
- [ ] Decide cron mechanism for incremental dump (system cron vs Payload scheduled job)

### Blockers
None currently.

## Session Continuity

**To resume:** Read this file + .planning/ROADMAP.md + current phase plan in .planning/plans/
**Next action:** Run /gsd-plan-phase 1 to create Phase 1 execution plan
