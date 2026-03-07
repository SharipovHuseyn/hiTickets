---
phase: 1
slug: etg-core-setup
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-08
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 4.0.18 |
| **Config file** | `cms/vitest.config.mts` |
| **Quick run command** | `pnpm --filter cms test:int` |
| **Full suite command** | `pnpm --filter cms test:int && pnpm --filter cms test:e2e` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `pnpm --filter cms test:int`
- **After every plan wave:** Run `pnpm --filter cms test:int`
- **Before `/gsd-verify-work`:** Full suite must be green + manual `test-connection.ts` returns non-auth HTTP status
- **Max feedback latency:** ~10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 01-01-01 | 01 | 0 | ETG-02 | unit | `pnpm --filter cms test:int --reporter=verbose tests/unit/etg/config.spec.ts` | ❌ W0 | ⬜ pending |
| 01-01-02 | 01 | 0 | ETG-01 | unit | `pnpm --filter cms test:int --reporter=verbose tests/unit/etg/http-client.spec.ts` | ❌ W0 | ⬜ pending |
| 01-01-03 | 01 | 1 | ETG-02 | unit | `pnpm --filter cms test:int --reporter=verbose tests/unit/etg/config.spec.ts` | ✅ W0 | ⬜ pending |
| 01-01-04 | 01 | 1 | ETG-01 | unit | `pnpm --filter cms test:int --reporter=verbose tests/unit/etg/http-client.spec.ts` | ✅ W0 | ⬜ pending |
| 01-01-05 | 01 | 1 | ETG-01 | manual | `pnpm --filter cms tsx src/integrations/etg/scripts/test-connection.ts` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `cms/tests/unit/etg/config.spec.ts` — stubs + specs for ETG-02 (env var validation, default base URL, throws on missing)
- [ ] `cms/tests/unit/etg/http-client.spec.ts` — stubs + specs for ETG-01 unit behavior (Basic Auth header format, POST-only, timeout option); uses `vi.stubGlobal('fetch', ...)` to mock fetch
- [ ] `cms/src/integrations/etg/scripts/test-connection.ts` — manual verification script (ETG-01 live sandbox call)

*No new framework install needed — Vitest and `tsx` are already installed.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Live sandbox returns non-auth-error response | ETG-01 | Live API calls against a paid sandbox are not suitable for CI; per CONTEXT.md decision | Run `pnpm --filter cms tsx src/integrations/etg/scripts/test-connection.ts` — expect HTTP status != 401/403 |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
