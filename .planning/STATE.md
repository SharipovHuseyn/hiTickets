---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: milestone
status: executing
last_updated: "2026-03-08T09:20:56.092Z"
progress:
  total_phases: 10
  completed_phases: 1
  total_plans: 2
  completed_plans: 2
  percent: 100
---

# Project State

**Project:** RAMIS — Hotel Integration (ETG Affiliate API)
**Milestone:** Hotel Integration
**Started:** 2026-03-08
**Last Updated:** 2026-03-08

## Current Position

**Phase:** 01-etg-core-setup
**Plan:** Plan 02 complete (checkpoint pending user verify); Phase 01 complete
**Status:** Checkpoint: awaiting ETG sandbox live-call verification (Task 3, 01-02)
**Progress:** [██████████] 100% (2/2 plans in Phase 01)

## Performance Metrics

**Phases complete:** 1 / 10
**Plans complete:** 2 / ?
**Requirements done:** 2 / 23

| Phase | Plan | Duration | Tasks | Files |
|-------|------|----------|-------|-------|
| 01-etg-core-setup | 01 | 5 min | 2 | 4 |
| 01-etg-core-setup | 02 | 3 min | 2 | 4 |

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

### Open Todos
- [ ] Obtain ETG affiliate marker ID from account manager (needed for Phase 10 / FRONT-02)
- [ ] Confirm Ostrovok deep-link URL format with ETG account manager (needed for Phase 8 / API-04)
- [ ] Submit IP whitelist request to ETG for production API access
- [ ] Decide cron mechanism for incremental dump (system cron vs Payload scheduled job)

### Blockers
None currently.

## Session Continuity

**To resume:** Read this file + .planning/ROADMAP.md + current phase plan in .planning/plans/
**Last session:** 2026-03-08 — completed 01-02 Tasks 1+2; paused at Task 3 checkpoint (ETG sandbox verify)
**Next action:** After user confirms sandbox live-call OK → Phase 01 complete, execute Phase 02 planning
