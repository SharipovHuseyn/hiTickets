---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: Hotel Integration
status: executing
last_updated: "2026-04-11T21:21:00.000Z"
progress:
  total_phases: 12
  completed_phases: 4
  total_tasks: 112
  completed_tasks: 42
  percent: 38
---

# Project State

**Project:** RAMIS — Hotel Integration (ETG Affiliate API)
**Milestone:** Hotel Integration
**Model:** Affiliate (бронирование на стороне Ostrovok, без собственного booking flow)
**Started:** 2026-03-08
**Last Updated:** 2026-04-11

## Current Position

**Phase:** 05 - Full Hotel Dump Import
**Status:** Starting
**Progress:** [████░░░░░░] 38% (4/12 phases complete)

## Phase Overview

| # | Phase | Tasks | Status | Est. |
|---|-------|-------|--------|------|
| 1 | ETG Core Setup | 6/6 | COMPLETED | - |
| 2 | Payload Collections Schema | 11/11 | COMPLETED | - |
| 3 | Zstd Decompression Infrastructure | 7/7 | COMPLETED | - |
| 4 | Region Dump Import | 8/8 | COMPLETED | - |
| 5 | Full Hotel Dump Import | 0/14 | IN PROGRESS | 2 days |
| 6 | Incremental Dump + Scheduling | 0/12 | Pending | 1 day |
| 7 | ETG Provider + Transformers | 0/9 | Pending | 2 days |
| 8 | Hotel Search API Route | 0/10 | Pending | 1 day |
| 9 | Hotel Page API Route | 0/7 | Pending | 1 day |
| 10 | Frontend Hotel Service | 0/6 | Pending | 1 day |
| 11 | Frontend Hotel Search Page | 0/10 | Pending | 2 days |
| 12 | Frontend Hotel Detail Page | 0/13 | Pending | 2 days |

**Total:** ~12 working days remaining

## Performance Metrics

**Phases complete:** 4 / 12
**Tasks complete:** 42 / 112
**Requirements done:** All Phase 1-4 requirements complete

## Key Decisions

- ETG Test key works on production API (not sandbox) — use `https://api.worldota.net`
- ETG dumps are Zstd-compressed (.zst) — use native Node.js zstd (node 24+) for streaming
- Dump import uses MongoDB bulkWrite (not Payload ORM) — ~10x faster for bulk operations
- Live rates: Redis L1 only, no MongoDB L2. SERP TTL: 15min, HP TTL: 10min
- `match_hash` (not `search_hash`) used in hotel page API call
- Hotels collection populated via background tsx scripts (same pattern as existing seeds)
- etgRegionId on Cities/Countries (not a separate mapping table)
- Region matching: IATA code (primary) → name+country (fallback)
- IP whitelist required for ETG production API — develop with sandbox until whitelist confirmed
- EtgHttpClient is standalone (not subclass of existing HttpClient) — different auth + POST-only
- Batch size: 500 records per bulkWrite operation
- Localization source of truth: Payload `localization` config; import scripts support `--all-locales` or explicit `--locale`
- `ETG_MARKER` is optional for dump imports, required only for affiliate URL generation (Phase 9+)

## Blockers

| Blocker | Impact | Status |
|---------|--------|--------|
| ETG IP whitelist | Production API blocked for booking | Pending request |
| ETG affiliate marker | Affiliate URLs won't work | Pending request |
| Ostrovok deep-link format | Phase 9 blocked | Need confirmation |

## Open Todos

- [ ] Obtain ETG affiliate marker ID from account manager
- [ ] Confirm Ostrovok deep-link URL format with ETG
- [ ] Submit IP whitelist request for production API

## Frontend TypeScript Errors (Pre-existing)

These errors exist in the hotels UI and should be fixed during Phase 11-12:
- `frontend/src/routes/hotels/+page.svelte`: StepLink type mismatch (null vs undefined)
- `frontend/src/routes/hotels/search/+page.svelte`: sortBy prop doesn't exist
- `frontend/src/lib/components/Hotels/HotelSearchFilters.svelte`: Missing props (sortBy, onSortChange, showSort, hideHeader)

## Session Continuity

**To resume:** Read this file + `.planning/ROADMAP.md`
**Last session:** 2026-04-11 — Applied review fixes (C1-C5, C7), updated tests, synced planning docs. Ready for Phase 5.
**Next action:** Implement Phase 5 — Full Hotel Dump Import (types, transformers, importers, scripts).
