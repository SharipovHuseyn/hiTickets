---
phase: 5
slug: full-hotel-dump-import
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-08
---

# Phase 5 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 4.0.18 |
| **Config file** | `cms/vitest.config.mts` |
| **Quick run command** | `pnpm --filter cms test:int -- --reporter=verbose tests/unit/etg/hotel-import.spec.ts` |
| **Full suite command** | `pnpm --filter cms test:int` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `pnpm --filter cms test:int -- --reporter=verbose tests/unit/etg/hotel-import.spec.ts`
- **After every plan wave:** Run `pnpm --filter cms test:int`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 05-01-01 | 01 | 0 | DATA-02 | unit (stubs) | `pnpm --filter cms test:int -- tests/unit/etg/hotel-import.spec.ts` | ❌ W0 | ⬜ pending |
| 05-02-01 | 02 | 1 | DATA-02 (pure fns) | unit | `pnpm --filter cms test:int -- tests/unit/etg/hotel-import.spec.ts` | ❌ W0 | ⬜ pending |
| 05-02-02 | 02 | 1 | DATA-02 (pipeline) | unit | `pnpm --filter cms test:int -- tests/unit/etg/hotel-import.spec.ts` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `cms/tests/unit/etg/hotel-import.spec.ts` — failing stubs for `parseNdjsonChunk`, `buildHotelDocument`, `buildBulkOperations`, `flushBatch`
- [ ] `cms/src/integrations/etg/scripts/import-hotels.ts` — skeleton with exported stubs
- [ ] `etg:import-hotels` script entry in `cms/package.json`

*All three are addressed in Plan 01 (Wave 0).*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Full script downloads ETG hotel dump, decompresses, upserts Hotels in MongoDB in batches of 500 | DATA-02 | Requires live ETG API + MongoDB connection; multi-GB dump not feasible to mock | Run `pnpm --filter cms etg:import-hotels --language en`; verify batch-size log output, total processed count, no crash |
| Idempotency: re-run does not duplicate hotels | DATA-02 | Requires live MongoDB state comparison | Run script twice; check `db.hotels.countDocuments()` is same after second run |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
