---
plan: 06-02
completed_at: "2026-03-08"
tasks_completed: 2
files_modified:
  - cms/src/integrations/etg/scripts/import-hotels-incremental.ts
---

# Summary: 06-02 — Wave 1: Incremental import implementation

## What was done

**Task 1 (pure functions, GREEN):** Implemented the three exported pure functions in `import-hotels-incremental.ts`:
- `resolveTargetDate(dateArg?)` — validates date or returns yesterday; throws `Error('Invalid date: ...')` on bad input
- `parseIncrementalRecord(raw)` — wraps record + extracts `isDeleted` flag from `is_deleted` field
- `buildIncrementalOps(parsed[], language)` — active records → `updateOne upsert:true` with full `$set`; deleted records → `updateOne upsert:false` with `$set: { isClosed: true }` only

All 8 unit tests GREEN.

**Task 2 (streaming pipeline):** Implemented `importHotelsIncremental()`:
- Validates `--language ru|en` before DB connection
- Calls `resolveTargetDate(dateArgRaw)` — catches throw, logs, exits 1
- Fetches from same ETG endpoint as full import: `POST /api/b2b/v3/hotel/info/dump/` with `{ language, date }` body
- Streaming decompression via `fzstd.Decompress` (same callback pattern as `import-hotels.ts`)
- Batch size 500, `flushIncrementalBatch` with `ordered: false`
- Progress log per batch; completion log: `✅ Done. Total: N, Added: N, Updated: N, Closed: N, Errors: N`
- Clean `process.exit(0)` / `process.exit(1)` — cron-safe

**isMain guard applied** — no `process.exit` fires during vitest import.

## Key facts

- `buildHotelDocumentIncremental` is a local copy (not imported from `import-hotels.ts`) — scripts are intentionally independent
- `flushIncrementalBatch` tracks closed count separately (counted at parse time, before bulkWrite)
- `resolveTargetDate` edge case: `'not-a-date'` → `new Date('not-a-date').getTime()` is `NaN` → throws

## Test results

```
✓ tests/unit/etg/incremental-import.spec.ts (8 tests) GREEN
Total: 137 unit tests passing across 16 files
```

## Commit

`a34abc3 feat(06-02): implement import-hotels-incremental streaming pipeline...`
