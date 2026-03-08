---
phase: 05-full-hotel-dump-import
verified_at: "2026-03-08"
status: passed
---

# Phase 05 Verification Report

**Phase Goal:** The Hotels collection in MongoDB is fully populated from the ETG full hotel dump.

## Must-Haves Check

### Truths (Observable Behaviors)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Script completes without crashing and reports total records processed | ✅ PASS | `importHotels()` has structured error handling, logs `Total: N, Upserted: N, Updated: N, Errors: N` on completion |
| 2 | Hotels are upserted via MongoDB bulkWrite in batches of 500 | ✅ PASS | `BATCH_SIZE=500` constant, `bulkWrite` called with `ordered: false` per batch |
| 3 | A hotel already in the collection is updated (not duplicated) on re-run | ✅ PASS | `buildBulkOperations` uses `updateOne` with `upsert: true` on `filter: { etgHotelId: id }` |
| 4 | Partial batch failures are caught and logged without aborting import | ✅ PASS | `ordered: false` on bulkWrite + per-batch try/catch increments `totalErrors` without throwing |

### Artifacts

| File | Status | Notes |
|------|--------|-------|
| `cms/src/integrations/etg/scripts/import-hotels.ts` | ✅ EXISTS | Full streaming pipeline, 261 lines |
| `cms/tests/unit/etg/hotel-import.spec.ts` | ✅ EXISTS | 28 unit tests, all GREEN |
| `cms/package.json` | ✅ UPDATED | `etg:import-hotels` script entry added |

### Key Links

| From | To | Via | Status |
|------|----|-----|--------|
| `importHotels()` | ETG dump URL | `fetch()` streaming + `response.body.getReader()` | ✅ PASS |
| `fzstd.Decompress` | NDJSON accumulator | callback fires synchronously inside `.push()` | ✅ PASS |
| NDJSON chunks | `parseNdjsonChunk()` | splits on `\n`, filters empty | ✅ PASS |
| Records | `buildHotelDocument()` | maps ETG fields to Payload schema | ✅ PASS |
| Batches | MongoDB | `payload.db.collections['hotels'].bulkWrite()` | ✅ PASS |

## Unit Test Results

```
✓ tests/unit/etg/hotel-import.spec.ts (28 tests) GREEN
✓ tests/unit/etg/region-mapping.spec.ts (10 tests) GREEN
  Total: 129 unit tests passing across all 15 unit test files
```

## Additional Fix Applied

**Issue:** Top-level `importHotels().catch(process.exit)` fired on module import in test environment.

**Fix:** Wrapped with ESM `isMain` guard:
```ts
const isMain = import.meta.url === new URL(process.argv[1], 'file://').href
if (isMain) { importHotels().catch(...) }
```

**Commit:** `f9ee84d fix(05): guard import-hotels entry point to prevent process.exit during test import`

## Human Verification Required

| Item | Status |
|------|--------|
| Live smoke test against ETG sandbox hotel dump | ⏳ PENDING (requires ETG API credentials + IP whitelist) |

## Summary

Phase 05 automated verification: **PASSED**. All 4 success criteria are implemented and covered by unit tests. One human verification item (live dump smoke test) is deferred until ETG production access is confirmed.
