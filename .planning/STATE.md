---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: Hotel Integration
status: executing
last_updated: "2026-04-11T19:30:00.000Z"
progress:
  total_phases: 12
  completed_phases: 2
  total_tasks: 112
  completed_tasks: 26
  percent: 23
---

# Project State

**Project:** RAMIS — Hotel Integration (ETG Affiliate API)
**Milestone:** Hotel Integration
**Model:** Affiliate (бронирование на стороне Ostrovok, без собственного booking flow)
**Started:** 2026-03-08
**Last Updated:** 2026-04-11

## Current Position

**Phase:** 03 - Zstd Decompression Infrastructure
**Status:** In progress
**Progress:** [██░░░░░░░░] 23% (2/12 phases complete)

## Phase Overview

| # | Phase | Tasks | Status | Est. |
|---|-------|-------|--------|------|
| 1 | ETG Core Setup | 6/6 | COMPLETED | - |
| 2 | Payload Collections Schema | 11/11 | COMPLETED | - |
| 3 | Zstd Decompression Infrastructure | 6/7 | IN PROGRESS | 1 day |
| 4 | Region Dump Import | 3/8 | IN PROGRESS | 1 day |
| 5 | Full Hotel Dump Import | 0/13 | Pending | 2 days |
| 6 | Incremental Dump + Scheduling | 0/12 | Pending | 1 day |
| 7 | ETG Provider + Transformers | 0/9 | Pending | 2 days |
| 8 | Hotel Search API Route | 0/10 | Pending | 1 day |
| 9 | Hotel Page API Route | 0/7 | Pending | 1 day |
| 10 | Frontend Hotel Service | 0/6 | Pending | 1 day |
| 11 | Frontend Hotel Search Page | 0/10 | IN PROGRESS | 2 days |
| 12 | Frontend Hotel Detail Page | 0/13 | Pending | 2 days |

**Total:** ~14 working days remaining

## Performance Metrics

**Phases complete:** 2 / 12
**Tasks complete:** 26 / 112
**Requirements done:** Needs recount against current phase task definitions

## Key Decisions

- ETG dumps are Zstd-compressed (.zst) — use `fzstd` npm package (not node:zlib)
- Dump import uses MongoDB bulkWrite (not Payload ORM) — ~10x faster for bulk operations
- Live rates: Redis L1 only, no MongoDB L2. SERP TTL: 15min, HP TTL: 10min
- `match_hash` (not `search_hash`) used in hotel page API call
- Hotels collection populated via background tsx scripts (same pattern as existing seeds)
- etgRegionId on Cities/Countries (not a separate mapping table)
- Region matching: exact name → coordinate proximity (haversine < 15km) → manual JSON override
- IP whitelist required for ETG production API — develop with sandbox until whitelist confirmed
- EtgHttpClient is standalone (not subclass of existing HttpClient) — different auth + POST-only
- Batch size: 500 records per bulkWrite operation
- Localization source of truth: Payload `localization` config; import scripts support `--all-locales` or explicit `--locale`

## Blockers

| Blocker | Impact | Status |
|---------|--------|--------|
| ETG IP whitelist | Production API blocked | Pending request |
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
**Last session:** 2026-04-11 — Synced planning status with implemented ETG artifacts and updated phase task trackers.
**Next action:** Close Phase 3/4 partial gaps (region type unification, dump method contract clarity, README/env alignment), then start Phase 5.
