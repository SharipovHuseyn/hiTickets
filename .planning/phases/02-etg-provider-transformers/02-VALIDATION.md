---
phase: 2
slug: etg-provider-transformers
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-08
---

# Phase 2 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest (existing) |
| **Config file** | `cms/vitest.config.mts` |
| **Quick run command** | `pnpm --filter cms test run tests/unit/etg/hotel/` |
| **Full suite command** | `pnpm --filter cms test run` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `pnpm --filter cms test run tests/unit/etg/hotel/`
- **After every plan wave:** Run `pnpm --filter cms test run`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 02-01-01 | 01 | 0 | ETG-05, ETG-06, TEST-01, TEST-02 | unit | `pnpm --filter cms test run tests/unit/etg/hotel/transformers.spec.ts` | ❌ W0 | ⬜ pending |
| 02-01-02 | 01 | 0 | ETG-03, ETG-04 | unit | `pnpm --filter cms test run tests/unit/etg/hotel/provider.spec.ts` | ❌ W0 | ⬜ pending |
| 02-02-01 | 02 | 1 | ETG-05, ETG-06, TEST-01, TEST-02 | unit | `pnpm --filter cms test run tests/unit/etg/hotel/transformers.spec.ts` | ❌ W0 | ⬜ pending |
| 02-02-02 | 02 | 1 | ETG-03, ETG-04 | unit | `pnpm --filter cms test run tests/unit/etg/hotel/provider.spec.ts` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `cms/tests/unit/etg/hotel/transformers.spec.ts` — failing stubs for ETG-05, ETG-06, TEST-01, TEST-02
- [ ] `cms/tests/unit/etg/hotel/provider.spec.ts` — failing stubs for ETG-03, ETG-04
- [ ] `cms/src/integrations/etg/providers/hotel/types.ts` — raw + normalized type definitions (needed by test imports)

*Framework install not needed — Vitest already configured at `cms/vitest.config.mts`.*

---

## Manual-Only Verifications

*All phase behaviors have automated verification.*

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
