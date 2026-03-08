---
phase: 03-payload-collection-schema
verified: 2026-03-08T13:25:00Z
status: passed
score: 11/11 must-haves verified
re_verification: false
human_verification:
  - test: "Open a City record in Payload admin, verify ETG section appears collapsed"
    expected: "ETG collapsible section visible at bottom of fields, collapsed by default; expanding reveals 'ETG Region ID' (empty)"
    why_human: "Admin UI behaviour requires a running Payload instance with DB"
  - test: "Open Hotels list in Payload admin, verify no Create button"
    expected: "No Create/Edit/Delete buttons visible; 'Отели' group appears in sidebar separate from Авиабилеты/Страницы"
    why_human: "Access-control UI effect requires a running Payload instance"
---

# Phase 03: Payload Collection Schema — Verification Report

**Phase Goal:** Extend the Cities and Countries Payload collections with an ETG region identifier field, and create a new Hotels collection with the full static-data schema required for the hotel dump import (Phase 5).
**Verified:** 2026-03-08T13:25:00Z
**Status:** ✅ PASSED
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| #  | Truth | Status | Evidence |
|----|-------|--------|----------|
| 1  | Three test files exist that describe the schema shape for Phase 3 | ✓ VERIFIED | `cms/tests/unit/collections/{cities,countries,hotels}.spec.ts` all present; commit `35a70df` |
| 2  | Cities collection has `etgRegionId` inside a collapsible ETG wrapper | ✓ VERIFIED | Lines 286-303 of `Cities/config.ts`: `type:'collapsible'`, `initCollapsed:true`, `etgRegionId` number `index:true` |
| 3  | Countries collection has `etgRegionId` inside a collapsible ETG wrapper | ✓ VERIFIED | Lines 205-223 of `Countries/config.ts`: identical collapsible pattern; commit `5737003` |
| 4  | ETG collapsible is collapsed by default in admin | ✓ VERIFIED | `admin.initCollapsed: true` in both Cities and Countries configs |
| 5  | Hotels collection exists with slug='hotels' and admin.group='Отели' | ✓ VERIFIED | `Hotels/config.ts` L3-8: `slug:'hotels'`, `group:'Отели'` |
| 6  | Hotels is read-only (create/update/delete return false) | ✓ VERIFIED | `Hotels/config.ts` L10-14: `create:()=>false`, `update:()=>false`, `delete:()=>false` |
| 7  | All 10 Hotels fields present with correct types, indexes, localization | ✓ VERIFIED | See artifact detail below; all 15 spec assertions GREEN |
| 8  | `etgHotelId` has unique+index (required for Phase 5 bulkWrite upserts) | ✓ VERIFIED | `Hotels/config.ts` L20-22: `unique:true`, `index:true` |
| 9  | `name`, `amenities`, `description` are localized; `photos` is NOT | ✓ VERIFIED | `Hotels/config.ts` L30,94,103 have `localized:true`; L83-88 photos has no `localized` |
| 10 | Hotels registered in `payload.config.ts` collections array | ✓ VERIFIED | L28 import; L79 appears in `collections:[..., Hotels]` |
| 11 | All 23 unit test assertions pass GREEN | ✓ VERIFIED | `pnpm vitest run tests/unit/collections/` → **3 passed, 23 tests passed** |

**Score:** 11/11 truths verified

---

## Required Artifacts

### Plan 01 — Test Files

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `cms/tests/unit/collections/cities.spec.ts` | 4 REGION-01 assertions on Cities ETG collapsible | ✓ VERIFIED | 29 lines; imports `Cities` directly; 4 `it()` assertions; currently GREEN after Plan 02 |
| `cms/tests/unit/collections/countries.spec.ts` | 4 REGION-02 assertions on Countries ETG collapsible | ✓ VERIFIED | 29 lines; imports `Countries` directly; 4 `it()` assertions; currently GREEN |
| `cms/tests/unit/collections/hotels.spec.ts` | 15 DATA-01 assertions on Hotels schema | ✓ VERIFIED | 101 lines; `findField`/`findSubField` helpers inline; 15 `it()` assertions covering all fields; GREEN |

### Plan 02 — Cities/Countries Implementation

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `cms/src/collections/Cities/config.ts` | ETG collapsible with `etgRegionId` number field, `index:true`, `initCollapsed:true` | ✓ VERIFIED | Lines 285-303: exact collapsible block appended after `image` upload field |
| `cms/src/collections/Countries/config.ts` | Same ETG collapsible pattern | ✓ VERIFIED | Lines 205-223: identical block appended after `airports` relationship |

### Plan 03 — Hotels Collection

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `cms/src/collections/Hotels/config.ts` | Full Hotels `CollectionConfig` with 10 fields, read-only access, `Отели` group | ✓ VERIFIED | 119 lines; all 10 fields present; access functions correct; no stubs |
| `cms/src/payload.config.ts` | Hotels imported and registered in `collections[]`; NOT in `seoPlugin` | ✓ VERIFIED | L28 import; L79 `collections[..., Hotels]`; L134-163 seoPlugin does NOT include `hotels` |

---

## Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `cities.spec.ts` | `Cities/config.ts` | `import { Cities } from '@/collections/Cities/config'` | ✓ WIRED | Import present at line 3; collapsible lookup at lines 7-12 asserts on real config |
| `countries.spec.ts` | `Countries/config.ts` | `import { Countries } from '@/collections/Countries/config'` | ✓ WIRED | Import at line 3; identical lookup pattern |
| `hotels.spec.ts` | `Hotels/config.ts` | `import { Hotels } from '@/collections/Hotels/config'` | ✓ WIRED | Import at line 3; 15 assertions on Hotels.fields, Hotels.access, Hotels.admin |
| `payload.config.ts` | `Hotels/config.ts` | `import { Hotels } from './collections/Hotels/config'` + `collections[..., Hotels]` | ✓ WIRED | Line 28 (import) + line 79 (registration) confirmed |

---

## Requirements Coverage

| Requirement | Source Plan(s) | Description | Status | Evidence |
|-------------|---------------|-------------|--------|----------|
| **REGION-01** | 03-01, 03-02 | `etgRegionId` (number, indexed) added to `Cities` collection | ✓ SATISFIED | `Cities/config.ts` L293-297: `name:'etgRegionId'`, `type:'number'`, `index:true`; cities.spec.ts 4/4 GREEN |
| **REGION-02** | 03-01, 03-02 | `etgRegionId` (number, indexed) added to `Countries` collection | ✓ SATISFIED | `Countries/config.ts` L214-217: identical field; countries.spec.ts 4/4 GREEN |
| **DATA-01** | 03-01, 03-03 | `Hotels` collection with all required fields | ✓ SATISFIED (with noted deviation) | hotels.spec.ts 15/15 GREEN; all fields present; see deviation note below |

### Orphaned Phase-3 Requirements
REQUIREMENTS.md Traceability table maps only REGION-01, REGION-02, DATA-01 to Phase 3 — no orphaned requirements.

### DATA-01 Deviation Note
REQUIREMENTS.md describes `etgHotelId` as `(string, unique index)` and `photos` as `(array of URLs)`, `amenities` as `(array of strings)`.
CONTEXT.md explicitly overrides these with:
- `etgHotelId` → `number` (numeric comparisons needed for Phase 5 bulkWrite)
- `photos` → `json` storing `{url, tmpl}` objects (tmpl needed for CDN image sizing)
- `amenities` → `json` localized (per-language grouped objects from ETG dump)
- `description` → `json` localized (field added — was absent from REQUIREMENTS.md but present in ETG dump)

These deviations are intentional and documented in 03-CONTEXT.md and all three SUMMARY files. The spec tests in hotels.spec.ts already encode the CONTEXT.md decisions (tests assert `type:'number'` for etgHotelId, `type:'json'` for photos/amenities), and all 15 tests pass. REQUIREMENTS.md DATA-01 text is stale — the CONTEXT.md decisions are the authoritative contract for Phase 5.

---

## Anti-Patterns Scan

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `Cities/config.ts` | 262 | `placeholder: 'Самое интересное о городе {cityName}'` | ℹ️ Info | Legitimate admin UI input placeholder — not a code stub |
| `Countries/config.ts` | 108 | `placeholder: 'Самое интересное о стране {countryName}'` | ℹ️ Info | Same — admin UI placeholder text, not a stub |

No TODO/FIXME/HACK comments found. No stub returns (`return null`, `return {}`, `return []`, `=> {}`). No console.log-only implementations. No empty access handlers. All access functions return concrete boolean values.

---

## Human Verification Required

### 1. ETG Collapsible in Payload Admin

**Test:** Start `pnpm --filter cms dev`, open a City record in Payload admin (e.g. create or edit any existing city)
**Expected:** An "ETG" section appears at the bottom of the fields list, collapsed by default; clicking/expanding it reveals an "ETG Region ID" number field (empty until Phase 4 runs); same pattern in Countries
**Why human:** Admin UI collapse/expand behavior requires a running Payload + MongoDB instance

### 2. Hotels Read-Only in Payload Admin

**Test:** Navigate to the Hotels collection in Payload admin
**Expected:** "Отели" group visible in sidebar; Hotels list view shows no "Create New" button; clicking into any record shows no Edit/Delete controls
**Why human:** Access-control UI enforcement requires a running Payload instance; `() => false` functions are API-level but admin badge visibility needs live rendering

---

## Gaps Summary

No gaps. All automated checks pass:
- 3/3 test files exist and are substantive (not stubs)
- 23/23 unit test assertions are GREEN (confirmed by running `pnpm vitest run tests/unit/collections/`)
- Both Cities and Countries have the correct `collapsible` ETG section (not `group`, preserving flat MongoDB storage)
- Hotels collection matches all 15 spec assertions exactly
- Hotels is imported and registered in `payload.config.ts`; NOT added to `seoPlugin`
- TypeScript compiles cleanly (`pnpm tsc --noEmit` produces no errors)
- All 5 commits exist in git history (`35a70df`, `66ec6a0`, `55fc70e`, `5737003`, `00b338d`)
- REQUIREMENTS.md traceability table marks REGION-01, REGION-02, DATA-01 as Complete for Phase 3

Two items flagged for **human verification** (UI behavior, not blocking):
1. ETG collapsible appearance in Payload admin (visual)
2. Hotels read-only UI enforcement in Payload admin (visual)

---

_Verified: 2026-03-08T13:25:00Z_
_Verifier: Claude (gsd-verifier)_
