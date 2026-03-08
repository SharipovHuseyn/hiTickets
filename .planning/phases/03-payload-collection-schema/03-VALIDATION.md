---
phase: 03
slug: payload-collection-schema
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-08
---

# Phase 03 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 4.0.18 |
| **Config file** | `cms/vitest.config.mts` |
| **Quick run command** | `pnpm --filter cms vitest run tests/unit/collections/` |
| **Full suite command** | `pnpm --filter cms vitest run` |
| **Estimated runtime** | ~3 seconds (pure schema shape assertions, no DB required) |

---

## Sampling Rate

- **After every task commit:** Run `pnpm --filter cms vitest run tests/unit/collections/`
- **After every plan wave:** Run `pnpm --filter cms vitest run`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** ~3 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 03-01-01 | 01 | 0 | REGION-01, REGION-02, DATA-01 | unit (schema shape stubs) | `pnpm --filter cms vitest run tests/unit/collections/` | ❌ W0 | ⬜ pending |
| 03-02-01 | 02 | 1 | REGION-01 | unit (schema shape) | `pnpm --filter cms vitest run tests/unit/collections/cities.spec.ts` | ❌ W0 | ⬜ pending |
| 03-02-02 | 02 | 1 | REGION-02 | unit (schema shape) | `pnpm --filter cms vitest run tests/unit/collections/countries.spec.ts` | ❌ W0 | ⬜ pending |
| 03-03-01 | 03 | 1 | DATA-01 | unit (schema shape) | `pnpm --filter cms vitest run tests/unit/collections/hotels.spec.ts` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `cms/tests/unit/collections/cities.spec.ts` — failing test asserting Cities config has `etgRegionId` field with `type: 'number'` and `index: true` inside a `collapsible` wrapper (REGION-01)
- [ ] `cms/tests/unit/collections/countries.spec.ts` — failing test asserting Countries config has `etgRegionId` field with `type: 'number'` and `index: true` inside a `collapsible` wrapper (REGION-02)
- [ ] `cms/tests/unit/collections/hotels.spec.ts` — failing tests asserting Hotels collection config has: correct slug (`'hotels'`), all required fields present (`etgHotelId`, `name`, `starRating`, `regionId`, `countryCode`, `coordinates`, `photos`, `amenities`, `description`, `isClosed`), correct types (`number`/`text`/`checkbox`/`json`/`group`), correct `index`/`unique`/`localized`/`defaultValue` values (DATA-01)

*Tests import collection config objects directly — no running Payload instance required.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| ETG collapsible section appears collapsed by default in Payload admin | DATA-01, REGION-01, REGION-02 | Requires running Payload admin UI; no headless test covers CSS `initCollapsed` behavior | Start `pnpm --filter cms dev`, open Cities admin page, confirm ETG section is collapsed on load |
| Hotels sidebar group "Отели" appears separately from "Страницы" group | DATA-01 | Admin sidebar grouping is visual-only; not exposed via Payload API | Open Payload admin, confirm "Отели" group contains Hotels only; "Страницы" still shows HotelsPage/HotelsHotelDetailsPage |
| Hotels collection shows no Create/Edit/Delete buttons for admin user | DATA-01 | Access control with `() => false` returns 403; UI hides buttons based on access check | Log into Payload admin as any user, navigate to Hotels — confirm no "Create" button, no edit icons on rows |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 3s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
