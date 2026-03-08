---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: milestone
status: planning
last_updated: "2026-03-08T09:15:13.897Z"
progress:
  total_phases: 10
  completed_phases: 0
  total_plans: 2
  completed_plans: 1
  percent: 50
---

# Project State

**Project:** RAMIS — Hotel Integration (ETG Affiliate API)
**Milestone:** Hotel Integration
**Started:** 2026-03-08
**Last Updated:** 2026-03-08

## Current Position

**Phase:** 01-etg-core-setup
**Plan:** Plan 01 complete, Plan 02 next
**Status:** Executing
**Progress:** [█████░░░░░] 50% (1/2 plans in Phase 01)

## Performance Metrics

**Phases complete:** 0 / 10
**Plans complete:** 1 / ?
**Requirements done:** 1 / 23

| Phase | Plan | Duration | Tasks | Files |
|-------|------|----------|-------|-------|
| 01-etg-core-setup | 01 | 5 min | 2 | 4 |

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

### Open Todos
- [ ] Obtain ETG affiliate marker ID from account manager (needed for Phase 10 / FRONT-02)
- [ ] Confirm Ostrovok deep-link URL format with ETG account manager (needed for Phase 8 / API-04)
- [ ] Submit IP whitelist request to ETG for production API access
- [ ] Decide cron mechanism for incremental dump (system cron vs Payload scheduled job)

### Blockers
None currently.

## Session Continuity

**To resume:** Read this file + .planning/ROADMAP.md + current phase plan in .planning/plans/
**Last session:** Completed 01-01-PLAN.md (ETG config module, TDD)
**Next action:** Execute Plan 02 (01-02-PLAN.md) — ETG HTTP client
