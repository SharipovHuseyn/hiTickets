---
phase: 4
slug: region-mapping
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-08
---

# Phase 4 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 4.0.18 |
| **Config file** | `cms/vitest.config.mts` |
| **Quick run command** | `pnpm --filter cms test:int -- --reporter=verbose tests/unit/etg/region-mapping.spec.ts` |
| **Full suite command** | `pnpm --filter cms test:int` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `pnpm --filter cms test:int -- --reporter=verbose tests/unit/etg/region-mapping.spec.ts`
- **After every plan wave:** Run `pnpm --filter cms test:int`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 04-01-01 | 01 | 0 | REGION-03 | unit (stubs) | `pnpm --filter cms test:int -- tests/unit/etg/region-mapping.spec.ts` | ❌ W0 | ⬜ pending |
| 04-02-01 | 02 | 1 | REGION-03 (name match) | unit | `pnpm --filter cms test:int -- tests/unit/etg/region-mapping.spec.ts` | ❌ W0 | ⬜ pending |
| 04-02-02 | 02 | 1 | REGION-03 (haversine) | unit | `pnpm --filter cms test:int -- tests/unit/etg/region-mapping.spec.ts` | ❌ W0 | ⬜ pending |
| 04-02-03 | 02 | 1 | REGION-03 (overrides) | unit | `pnpm --filter cms test:int -- tests/unit/etg/region-mapping.spec.ts` | ❌ W0 | ⬜ pending |
| 04-02-04 | 02 | 1 | REGION-03 (script run) | manual | `pnpm --filter cms tsx src/integrations/etg/scripts/map-regions.ts` | ❌ W0 (script) | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `cms/tests/unit/etg/region-mapping.spec.ts` — failing stubs for `matchByName`, `haversineKm`, `applyOverrides`
- [ ] `fzstd` installed: `pnpm --filter cms add fzstd`
- [ ] `map-regions` entry in `cms/package.json` scripts

*All three are addressed in Plan 01 (Wave 0).*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Full script downloads ETG dump, decompresses, writes etgRegionId to MongoDB | REGION-03 | Requires live ETG API + MongoDB connection; no mock feasible for integration | Run `pnpm --filter cms tsx src/integrations/etg/scripts/map-regions.ts`; verify non-zero matched count in logs and a sample city has etgRegionId set in MongoDB |
| Unmatched ETG regions logged to stdout | REGION-03 | Output depends on live ETG data | Run script with 2>/dev/null redirect; JSONL output visible on stdout |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
