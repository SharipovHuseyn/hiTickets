# ETG Hotel Integration Review

Date: 2026-04-11  
Version: v1  
Scope: Roadmap/tasks vs actual implementation in `cms/`, `frontend/`, `devops/`

---

## 1) Audit Goal

Validate ETG hotel integration implementation against:

- `.planning/ROADMAP.md`
- `.planning/STATE.md`
- `.planning/phases/*`

Record all:

- deviations from plan
- code inconsistencies/risks
- improvement recommendations

---

## 2) Executive Findings

1. Planning trackers are significantly stale.
   - `ROADMAP.md`, `STATE.md`, and phase task files still report only Phase 1 complete.
   - Actual codebase already contains substantial implementation from Phases 2-4.

2. Delivery is uneven.
   - Data schema and ETG infra foundations exist.
   - Core product flow layers (provider, API routes, frontend data wiring, scheduler) are mostly missing.

3. There are concrete correctness and consistency issues in implemented ETG code.
   - Duplicate/conflicting region types.
   - Locale handling mismatch in region matching.
   - Docs/config drift.
   - Memory-risk mismatch vs roadmap success criteria for dump processing.

4. Frontend hotels pages are mostly UI scaffolding with placeholder data.
   - Search page has TODO/stub behavior.
   - Detail route exists but is empty.

---

## 3) Phase-by-Phase Plan vs Reality

| Phase | Planned Status (docs) | Actual Implementation | Audit Status |
|---|---|---|---|
| 1. ETG Core Setup | Complete | Implemented (`config`, `http-client`, exports, test script, tests) | Aligned |
| 2. Payload Collections Schema | Not started | Largely implemented (`EtgHotels`, `EtgReviews`, `EtgPoi`, `EtgRoomGroup`, Cities/Countries extensions, types present in CMS+frontend) | Implemented but tracker stale |
| 3. Zstd Infrastructure | Not started | Implemented (`fzstd`, decompressor, JSONL parser, batch processor, dump downloader, tests) | Partially aligned (quality caveat) |
| 4. Region Dump Import | Not started | Implemented matcher + import script + command + tests | Partially aligned (type/locale issues) |
| 5. Full Hotel Dump Import | Not started | Missing importer/transformer/scripts and bulk import flow | Missing |
| 6. Incremental Dump + Scheduling | Not started | Missing update importer/script and Ofelia wiring | Missing |
| 7. ETG Provider + Transformers | Not started | No provider/transformers found | Missing |
| 8. Hotel Search API Route | Not started | No `/api/v1/hotels/search` route found | Missing |
| 9. Hotel Page API Route | Not started | No `/api/v1/hotels/[hid]/page` route found | Missing |
| 10. Frontend Hotel Service | Not started | No hotel API service/stores/types wiring found | Missing |
| 11. Frontend Hotel Search Page | Not started | Route exists but uses placeholder data and TODO/stub logic | Partial UI scaffold only |
| 12. Frontend Hotel Detail Page | Not started | Route file exists but empty | Missing |

---

## 4) Confirmed Implemented Artifacts (Out-of-Plan Tracker)

### 4.1 CMS schema and registration (Phase 2 scope)

- `cms/src/collections/EtgHotels/config.ts`
- `cms/src/collections/EtgReviews/config.ts`
- `cms/src/collections/EtgPoi/config.ts`
- `cms/src/blocks/EtgRoomGroup.ts`
- `cms/src/collections/Cities/config.ts` (`hotels.etgRegionId`, `hotels.etgHotelCount`)
- `cms/src/collections/Countries/config.ts` (`hotels.etgRegionId`, `hotels.etgHotelCount`)
- `cms/src/payload.config.ts` (ETG collections registered)
- `cms/src/payload-types.ts` + `frontend/src/lib/server/cms/payload-types.ts` include ETG entities/fields

### 4.2 ETG infra and region import (Phases 3-4 scope)

- `cms/src/integrations/etg/utils/zstd-decompressor.ts`
- `cms/src/integrations/etg/utils/jsonl-parser.ts`
- `cms/src/integrations/etg/utils/batch-processor.ts`
- `cms/src/integrations/etg/utils/dump-downloader.ts`
- `cms/src/integrations/etg/matchers/region-matcher.ts`
- `cms/src/integrations/etg/scripts/import-regions.ts`
- `cms/package.json` includes `etg:import-regions`

### 4.3 Existing ETG tests

- Unit:
  - `cms/tests/unit/etg/config.spec.ts`
  - `cms/tests/unit/etg/http-client.spec.ts`
  - `cms/tests/unit/etg/collections.spec.ts`
  - `cms/tests/unit/etg/region-matcher.spec.ts`
  - `cms/tests/unit/etg/zstd.spec.ts`
- Integration:
  - `cms/tests/int/etg/dump-download.int.spec.ts`
  - `cms/tests/int/etg/import-regions.int.spec.ts`
  - `cms/tests/int/etg/schema.int.spec.ts`

---

## 5) Missing Deliverables (By Roadmap)

### 5.1 Backend (CMS)

Not found:

- ETG importers for full/incremental hotels, reviews, POI
- scripts/commands: `etg:import-hotels`, `etg:update-hotels`, `etg:import-reviews`, `etg:import-poi`, `etg:update-reviews`
- provider/transformer layer (SERP/HP)
- API routes under `cms/src/app/api/v1/hotels/**/route.ts`

### 5.2 Frontend

Not found:

- hotel API service/stores (`frontend/src/lib/services/*hotel*.ts`, `frontend/src/lib/stores/*hotel*.ts`)
- route server loaders (`+page.server.ts`) for hotel pages
- frontend hotel e2e specs (`frontend/e2e/*hotel*.spec.ts`)

Current state:

- `frontend/src/routes/hotels/+page.svelte` uses placeholder content
- `frontend/src/routes/hotels/search/+page.svelte` uses placeholder data and TODO/stub logic (`window.location.href`, backend map placeholder)
- `frontend/src/routes/hotels/[slug]/+page.svelte` is empty

### 5.3 DevOps scheduling

Not found:

- `devops/ofelia/ofelia.ini`
- Ofelia or ETG update jobs in compose/config files

---

## 6) Code-Level Issues and Risks

### C1. Conflicting region type models (HIGH)

Conflicting definitions of `EtgRegionDump`:

- `cms/src/integrations/etg/types.ts`: `name: string`
- `cms/src/integrations/etg/types/region.ts`: `name: Record<string, string | null>`

Impact:

- Ambiguous contract for region dump parsing and matching
- Increased risk of runtime/type drift and incorrect locale behavior

### C2. Locale matching mismatch in RegionMatcher (HIGH)

`RegionMatcher` imports `EtgRegionDump` from `../types` (string name) and matches by:

- `buildCityNameKey(region.name, region.country_code)`

But ETG docs/planning/README examples imply localized names (e.g. `region.name.ru`).

Impact:

- Fallback matching by name may fail depending on actual dump shape

### C3. Import script unmatched serialization assumes string name (MEDIUM)

`import-regions.ts` defines `UnmatchedRegion.name: string` and writes `name: r.name` directly.

Impact:

- Log schema breaks if region name is localized object

### C4. Region dump HTTP method contract ambiguity (MEDIUM)

- `DumpDownloader` comments region dump endpoint as GET
- `EtgHttpClient` is POST-only
- `downloadRegions()` calls POST with `{}`

Impact:

- Potential interoperability issue if endpoint method requirements are strict

### C5. Marker required globally in config (MEDIUM)

`getEtgConfig()` requires `ETG_MARKER`, while planning docs list marker as pending blocker for affiliate links.

Impact:

- Non-affiliate operations (e.g. dump imports) can fail fast unnecessarily

### C6. Memory-risk mismatch vs Phase 3 criteria (HIGH)

`zstd-decompressor.ts` downloads full compressed file into memory and then decompresses full buffer.

Roadmap Phase 3 criterion expects bounded memory behavior during large dump processing.

Impact:

- High memory pressure/OOM risk on large dumps
- Contradiction with stated "streaming" roadmap objective

### C7. Documentation drift in ETG README (LOW)

`cms/src/integrations/etg/README.md` env examples use `ETG_API_URL`/`ETG_SANDBOX`, but code uses `ETG_BASE_URL` and no `ETG_SANDBOX` flag.

Impact:

- Misconfiguration risk for developers/operators

---

## 7) Test Quality Assessment

What is good:

- ETG unit/int tests exist for implemented Phase 1-4 areas.

Gaps:

- No tests for missing Phases 5-12 deliverables (because implementation absent).
- Several "integration" tests are mock-heavy and validate internal contracts, not end-to-end ETG behavior.
- Current tests reinforce string-name region model, which conflicts with alternate localized type file.

---

## 8) Planning/Tracking Deviations

Major deviation: planning metadata does not reflect codebase reality.

- `.planning/ROADMAP.md` phase checklist still shows only Phase 1 complete.
- `.planning/STATE.md` shows 1/12 phases and 6/102 tasks complete.
- `.planning/phases/README.md` and task files show Phases 2-12 as not started.

This is a process-level defect: implementation moved ahead, but planning state was not updated.

---

## 9) Recommended Improvements (Priority Order)

### P0 (immediate)

1. Unify `EtgRegionDump` type into one authoritative model and remove duplication.
2. Align `RegionMatcher` and `import-regions` with real dump name localization strategy.
3. Decide and codify region dump HTTP method contract (GET vs POST) and enforce in client/downloader/tests.

### P1 (next)

4. Refactor dump decompression/parsing for memory safety (streaming/chunk pipeline or explicit safeguards).
5. Make `ETG_MARKER` validation context-aware (required only where affiliate URL generation is needed).
6. Update ETG README/env docs to match actual runtime config.
7. Bring `.planning` trackers in sync with actual status before next implementation wave.

### P2 (delivery continuation)

8. Implement Phase 5 importers/scripts first (critical path for data readiness).
9. Implement Phase 7 provider/transformers and then Phases 8-9 API routes.
10. Wire frontend (Phases 10-12): services, stores, server loaders, and hotel e2e tests.
11. Add Ofelia scheduling and operational docs after incremental update script exists.

---

## 10) Suggested Status Correction (for planning docs)

Suggested practical correction baseline:

- Phase 1: Complete
- Phase 2: Implemented (verify final checklist and mark done)
- Phase 3: Implemented with quality caveat (memory criterion pending)
- Phase 4: Implemented with correctness caveats (type/locale/method alignment pending)
- Phases 5-10: Not started
- Phase 11: UI scaffold only (not functionally complete)
- Phase 12: Not started

---

## 11) Evidence Index (Key Files)

Planning/tracking:

- `.planning/ROADMAP.md`
- `.planning/STATE.md`
- `.planning/phases/README.md`
- `.planning/phases/phase-02-tasks.md` ... `.planning/phases/phase-12-tasks.md`

Core ETG code:

- `cms/src/integrations/etg/config.ts`
- `cms/src/integrations/etg/core/http-client.ts`
- `cms/src/integrations/etg/utils/dump-downloader.ts`
- `cms/src/integrations/etg/utils/zstd-decompressor.ts`
- `cms/src/integrations/etg/matchers/region-matcher.ts`
- `cms/src/integrations/etg/scripts/import-regions.ts`
- `cms/src/integrations/etg/types.ts`
- `cms/src/integrations/etg/types/region.ts`
- `cms/src/integrations/etg/README.md`

Schema/types/frontend evidence:

- `cms/src/collections/EtgHotels/config.ts`
- `cms/src/collections/EtgReviews/config.ts`
- `cms/src/collections/EtgPoi/config.ts`
- `cms/src/blocks/EtgRoomGroup.ts`
- `cms/src/collections/Cities/config.ts`
- `cms/src/collections/Countries/config.ts`
- `cms/src/payload.config.ts`
- `cms/src/payload-types.ts`
- `frontend/src/lib/server/cms/payload-types.ts`
- `frontend/src/routes/hotels/+page.svelte`
- `frontend/src/routes/hotels/search/+page.svelte`
- `frontend/src/routes/hotels/[slug]/+page.svelte`

---

## 12) Final Audit Verdict

Implementation is ahead of planning paperwork in early data phases, but core business flow phases remain largely unimplemented. Before continuing feature delivery, the project should resolve the identified type/method/config inconsistencies and synchronize planning state with code reality.
