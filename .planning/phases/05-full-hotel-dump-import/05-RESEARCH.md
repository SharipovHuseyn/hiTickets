# Phase 5: Full Hotel Dump Import - Research

**Researched:** 2026-03-08
**Domain:** ETG Hotel Dump (Zstd/NDJSON), MongoDB bulkWrite via Payload adapter, fzstd streaming, locale-aware upsert
**Confidence:** HIGH

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| DATA-02 | Full hotel dump import script streams ETG hotel dump (Zstd-compressed NDJSON via `fzstd`) and bulk-upserts records into MongoDB via `bulkWrite` (not Payload ORM) in batches of 500; reports progress and handles partial failures | ETG hotel dump endpoint, fzstd streaming Decompress class, `payload.db.collections['hotels'].bulkWrite()`, Hotels schema (Phase 3), locale-per-run approach via `--language` flag |
</phase_requirements>

---

## Summary

Phase 5 is a single TypeScript script (`cms/src/integrations/etg/scripts/import-hotels.ts`) that: (1) downloads the ETG full hotel dump from `POST /api/b2b/v3/hotel/info/dump/` using native `fetch()` with Basic Auth, (2) decompresses the Zstd stream using `fzstd.Decompress` (streaming class — NOT one-shot `fzstd.decompress()` which would require loading the entire multi-GB dump into memory at once), (3) accumulates NDJSON lines into batches of 500, and (4) bulk-upserts each batch into MongoDB using `payload.db.collections['hotels'].bulkWrite()` with `updateOne + upsert: true` operations keyed on `etgHotelId`.

The **critical design difference from Phase 4** is the use of streaming decompression (`fzstd.Decompress`) instead of one-shot decompression. The region dump (Phase 4) is small enough for one-shot; the hotel dump contains potentially millions of records across gigabytes of compressed data. Loading it all into memory before processing would exceed Node.js heap limits.

The **critical stack difference from Phase 4** is using MongoDB `bulkWrite` directly instead of Payload ORM's `payload.update()`. This is explicitly required by DATA-02 and aligns with the STATE.md decision ("Dump import uses MongoDB bulkWrite (not Payload ORM) — ~10x faster for bulk operations"). Access path: `payload.db.collections['hotels']` returns a Mongoose `CollectionModel` (which extends `Model<any>`) — it exposes `.bulkWrite()` natively.

The script is locale-aware: `name`, `amenities`, and `description` are `localized: true` in the Hotels collection. Each locale requires a separate script run (`--language en` then `--language ru`). The script uses Payload's locale-aware data writing via `payload.db` direct access (writing to locale-specific sub-paths) OR constructs the locale key itself in the raw MongoDB document shape.

**Primary recommendation:** Two-plan structure — Wave 0 (unit test stubs + script skeleton + package.json entry), Wave 1 (full implementation). No new npm packages needed — `fzstd` is already installed.

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `fzstd` | ^0.1.1 | Zstd streaming decompression | PROJECT DECISION — already installed (`cms/package.json`); `fzstd.Decompress` class handles large dumps without OOM |
| `payload` (getPayload) | 3.74.0 | Initialize DB adapter + access `payload.db.collections` | Already in project; the only way to access the typed Mongoose model |
| `dotenv/config` | 17.2.3 | Load cms/.env before etgConfig | Required pattern for all CMS scripts |
| `etgConfig` | project | ETG credentials singleton | Reuse existing — no duplication |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `tsx` | ^4.21.0 | Script runner (already devDep) | Same runner as `etg:map-regions` |
| `node:process` (argv) | built-in | `--language` flag parsing | Parse `en`/`ru` arg for locale-specific run |
| `node:readline` | built-in | Optional: line-by-line TextDecoder output if using streaming chunks | Alternative to manual buffer management |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `fzstd.Decompress` (streaming) | `fzstd.decompress` (one-shot) | One-shot requires entire dump in memory — OOM risk for multi-GB files. Streaming is correct for Phase 5. Phase 4 used one-shot safely (small region dump) |
| `payload.db.collections['hotels'].bulkWrite()` | `payload.create()` + `payload.update()` per record | ORM calls are ~10x slower + no native upsert in Payload ORM. DATA-02 explicitly requires bulkWrite. |
| Direct `MongoClient` connection | `payload.db.collections` | Extra env/connection setup needed; `payload.db` gives us the same underlying Mongoose model without needing a separate MongoDB URI |
| `node:readline` for NDJSON splitting | Manual chunk-boundary buffer | readline over a Uint8Array stream requires piping; manual TextDecoder + leftover buffer is simpler and already proven in streaming patterns |

**Installation:**
```bash
# No new packages — fzstd already installed in cms/
# Verify:
pnpm --filter cms ls fzstd
```

---

## Architecture Patterns

### Recommended File Structure

```
cms/src/integrations/etg/scripts/
├── test-connection.ts      # existing
├── map-regions.ts          # existing (Phase 4)
└── import-hotels.ts        # NEW — Phase 5

cms/tests/unit/etg/
├── region-mapping.spec.ts  # existing (Phase 4)
└── hotel-import.spec.ts    # NEW — Phase 5 unit tests (pure functions only)
```

### Pattern 1: Script Bootstrap (Identical to Phase 4)

**What:** `dotenv/config` first, then `getPayload`, then argument parsing, then main logic.
**When to use:** All CMS tsx scripts.

```typescript
// Source: map-regions.ts (project) — confirmed canonical pattern
import 'dotenv/config'
import * as fzstd from 'fzstd'
import { getPayload } from 'payload'
import config from '../../../payload.config'
import { etgConfig } from '../config'

// Parse --language flag (required)
const langArg = process.argv.find(a => a.startsWith('--language='))?.split('=')[1]
  ?? process.argv[process.argv.indexOf('--language') + 1]
if (!langArg || !['ru', 'en'].includes(langArg)) {
  console.error('[import-hotels] --language ru|en is required')
  process.exit(1)
}
const language = langArg as 'ru' | 'en'

async function importHotels(): Promise<void> {
  console.log(`[import-hotels] Starting ETG hotel dump import (language: ${language})...`)
  const payload = await getPayload({ config })
  // ... main logic
  process.exit(0)
}

importHotels().catch((err: unknown) => {
  console.error('[import-hotels] Fatal error:', err)
  process.exit(1)
})
```

### Pattern 2: ETG Hotel Dump Download (Binary, same as region dump)

**What:** Use native `fetch()` (NOT `EtgHttpClient.request()`) for binary Zstd body.
**When to use:** All ETG dump endpoints.

The hotel dump endpoint is `POST /api/b2b/v3/hotel/info/dump/` with `language` in the body.
The `test-connection.ts` uses `/api/b2b/v3/hotel/info/dump/info/` (the metadata sub-endpoint) — the actual dump is at the parent path.

```typescript
// Source: map-regions.ts auth pattern (project) — confirmed; hotel endpoint inferred from test-connection.ts
const credentials = `${etgConfig.keyId}:${etgConfig.apiKey}`
const authHeader = `Basic ${Buffer.from(credentials).toString('base64')}`

console.log('[import-hotels] Downloading hotel dump...')
const response = await fetch(`${etgConfig.baseUrl}/api/b2b/v3/hotel/info/dump/`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': authHeader,
  },
  body: JSON.stringify({ language }),   // 'ru' or 'en'
  signal: AbortSignal.timeout(1_800_000),  // 30 min — full hotel dump is multi-GB
})

if (!response.ok) {
  throw new Error(`[import-hotels] Dump download failed: ${response.status} ${response.statusText}`)
}

// Defensive: catch JSON-with-URL response pattern (same as map-regions.ts)
const contentType = response.headers.get('content-type') ?? ''
console.log(`[import-hotels] Content-Type: ${contentType}`)
```

**Timeout note:** 30 minutes (1_800_000ms) for the full hotel dump. The region dump used 5 minutes — the hotel dump is orders of magnitude larger.

### Pattern 3: fzstd Streaming Decompression + NDJSON Batch Accumulation

**What:** Use `fzstd.Decompress` (streaming class) to avoid loading the entire dump into memory. Accumulate decompressed lines into batches of 500 for `bulkWrite`.

This is the **key new pattern** not in Phase 4. The region dump was small enough for one-shot `fzstd.decompress(compressed)`. The hotel dump requires the streaming `Decompress` class.

```typescript
// Source: fzstd README (https://github.com/101arrowz/fzstd) + custom NDJSON splitting
import * as fzstd from 'fzstd'

const BATCH_SIZE = 500
let batch: EtgHotelRecord[] = []
let totalProcessed = 0
let leftover = ''   // incomplete line from previous chunk

// Process chunks as they arrive from fzstd.Decompress
async function processChunk(chunk: Uint8Array, isLast: boolean): Promise<void> {
  const text = leftover + new TextDecoder().decode(chunk)
  const lines = text.split('\n')

  // If this is not the last chunk, the final element may be an incomplete line
  if (!isLast) {
    leftover = lines.pop() ?? ''
  } else {
    leftover = ''
  }

  for (const line of lines) {
    if (!line.trim()) continue
    const record = JSON.parse(line) as EtgHotelRecord
    batch.push(record)

    if (batch.length >= BATCH_SIZE) {
      await flushBatch(batch, payload, language)
      totalProcessed += batch.length
      console.log(`[import-hotels] Processed ${totalProcessed} records...`)
      batch = []
    }
  }

  if (isLast && batch.length > 0) {
    await flushBatch(batch, payload, language)
    totalProcessed += batch.length
    batch = []
  }
}
```

**Streaming setup:**
```typescript
// Source: fzstd README streaming example
const stream = new fzstd.Decompress(async (chunk, isLast) => {
  await processChunk(chunk, isLast ?? false)
})

// fzstd.Decompress.push() is synchronous — cannot await inside the callback directly.
// Collect promises and await after:
const chunks: Promise<void>[] = []
const streamSync = new fzstd.Decompress((chunk, isLast) => {
  chunks.push(processChunk(chunk, isLast ?? false))
})

// Feed the response body in chunks
const reader = response.body!.getReader()
while (true) {
  const { done, value } = await reader.read()
  if (done) {
    streamSync.push(new Uint8Array(0), true)  // Signal end
    break
  }
  streamSync.push(value)
}

await Promise.all(chunks)  // Wait for all async batch flushes
```

**Alternative (simpler but uses more memory):** Read entire response as ArrayBuffer, then decompress, then split. Only viable if dump is < 1GB decompressed. Not recommended for the hotel dump.

### Pattern 4: MongoDB bulkWrite via payload.db (KEY PATTERN)

**What:** Access the raw Mongoose model via `payload.db.collections['hotels']` and call `.bulkWrite()` with `UpdateOne` operations in upsert mode.
**When to use:** Bulk upsert of hotel records — the single most important pattern for this phase.

```typescript
// Source: @payloadcms/db-mongodb types.d.ts — payload.db.collections[slug] is CollectionModel
//         CollectionModel extends mongoose.Model<any> — bulkWrite() is native

import type { AnyBulkWriteOperation } from 'mongodb'

async function flushBatch(
  records: EtgHotelRecord[],
  payload: Awaited<ReturnType<typeof getPayload>>,
  language: 'ru' | 'en',
): Promise<void> {
  const operations: AnyBulkWriteOperation[] = records.map(record => ({
    updateOne: {
      filter: { etgHotelId: record.id },
      update: {
        $set: buildHotelDocument(record, language),
      },
      upsert: true,
    },
  }))

  try {
    const result = await (payload.db as any).collections['hotels'].bulkWrite(operations, {
      ordered: false,   // Continue on partial failure — requirement 4
    })
    console.log(
      `[import-hotels] Batch: ${result.upsertedCount} inserted, ${result.modifiedCount} updated`,
    )
  } catch (err: unknown) {
    // Partial failure: log and continue (requirement 4 — partial failures must not abort)
    console.error('[import-hotels] Batch error (continuing):', err)
  }
}
```

**TypeScript cast note:** `payload.db` is typed as `BaseDatabaseAdapter` in the standard Payload types, but the `@payloadcms/db-mongodb` adapter module-augments the `DatabaseAdapter` interface to add `collections`. The cast to `any` or to `MongooseAdapter` type is required for TypeScript. Pattern in migration docs: `payload.db.collections.posts.collection.find()`.

**`ordered: false` is critical:** With `ordered: true` (default), a single failed document stops the entire batch. `ordered: false` processes all documents and collects errors — correct for requirement 4 (partial failures caught and logged without aborting).

### Pattern 5: Locale-Aware Document Shape for bulkWrite

**What:** Since `bulkWrite` bypasses Payload ORM, it must write to the correct MongoDB paths for localized fields.

Payload stores localized fields as nested objects keyed by locale code in MongoDB:
- `name` (localized `text`) → stored as `{ name: { ru: "...", en: "..." } }`
- `amenities` (localized `json`) → stored as `{ amenities: { ru: [...], en: [...] } }`
- `description` (localized `json`) → stored as `{ description: { ru: [...], en: [...] } }`

When running with `--language ru`, the script writes ONLY to the `ru` sub-key:
```typescript
function buildHotelDocument(record: EtgHotelRecord, language: 'ru' | 'en'): Record<string, unknown> {
  return {
    etgHotelId: record.id,
    [`name.${language}`]: record.name ?? null,
    starRating: record.star_rating ?? null,
    regionId: record.region_id ?? null,
    countryCode: record.country_code ?? null,
    'coordinates.lat': record.latitude ?? null,
    'coordinates.lng': record.longitude ?? null,
    photos: record.images ?? [],           // ETG field name TBD — verify on first run
    [`amenities.${language}`]: record.amenity_groups ?? [],
    [`description.${language}`]: record.description_struct ?? [],
    isClosed: false,                        // Full dump = active hotels only
  }
}
```

**Confirmed MongoDB field paths from Hotels collection (config.ts, Phase 3):**
- `etgHotelId` — root-level, number, unique
- `name.ru` / `name.en` — localized text (Payload stores as `name: { ru: "...", en: "..." }`)
- `starRating` — root-level number
- `regionId` — root-level number (indexed)
- `countryCode` — root-level text (indexed)
- `coordinates.lat`, `coordinates.lng` — nested in a Payload `group` (stored as nested object)
- `photos` — root-level json (not localized)
- `amenities.ru` / `amenities.en` — localized json
- `description.ru` / `description.en` — localized json
- `isClosed` — root-level checkbox/boolean

### Pattern 6: Progress Logging (Established project style)

```typescript
// Source: map-regions.ts logging style (project)
console.log('[import-hotels] Starting ETG hotel dump import (language: en)...')
console.log('[import-hotels] Downloading hotel dump...')
console.log('[import-hotels] Content-Type: application/zstd')
console.log('[import-hotels] Streaming and decompressing...')
console.log('[import-hotels] Processed 500 records...')
console.log('[import-hotels] Processed 1000 records...')
// ...
console.log('[import-hotels] ✅ Done. Total records processed: 1234567')
console.log('[import-hotels]    Upserted: 1230000, Updated: 4567, Errors: 0')
```

### Anti-Patterns to Avoid

- **Don't use `fzstd.decompress()` (one-shot) for the hotel dump** — the full dump is multi-GB. One-shot loads the entire decompressed buffer into memory before processing. `fzstd.Decompress` (streaming class) is required.
- **Don't use `payload.create()` or `payload.update()` per record** — 500 individual ORM calls vs. one `bulkWrite(500)` is ~10x slower. DATA-02 explicitly prohibits this.
- **Don't use `ordered: true` in bulkWrite** — default behavior aborts the batch on first error. Use `ordered: false` to satisfy requirement 4 (partial failures caught and logged without aborting).
- **Don't write to `name` directly when using bulkWrite** — localized fields are stored as `{ name: { ru: "...", en: "..." } }` in MongoDB. Must write to `name.ru` or `name.en` using dot-notation in `$set`.
- **Don't use `EtgHttpClient.request()` for the hotel dump** — it calls `.text()` + `JSON.parse()`, which corrupts binary Zstd data. Native `fetch()` + streaming response body is required.
- **Don't use `response.arrayBuffer()`** for the hotel dump — this forces the entire response into memory before decompression. Use `response.body.getReader()` for true streaming.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Zstd streaming decompression | Custom bit parser | `fzstd.Decompress` class | Already installed; handles Zstd frame format, window size, checksums |
| Upsert-by-key logic | Compare + insert vs. update | `bulkWrite` with `updateOne + upsert: true` | Native atomic MongoDB operation; handles race conditions correctly |
| NDJSON parsing | Custom format parser | `JSON.parse()` per line | NDJSON is one valid JSON per line — nothing to parse beyond `line.split('\n')` + `JSON.parse()` |
| MongoDB connection | Direct `MongoClient` | `payload.db.collections['hotels']` | Already connected via `mongooseAdapter`; no second connection needed |
| Batch accumulation | Custom queue | Simple `batch.push()` + flush at 500 | The pattern is trivially simple; no library needed |

**Key insight:** The entire Phase 5 complexity is in the streaming pipeline — fzstd → TextDecoder → NDJSON split → bulkWrite. All four steps have standard implementations available; nothing is custom.

---

## Common Pitfalls

### Pitfall 1: One-Shot decompression OOM for Multi-GB Hotel Dump
**What goes wrong:** `const compressed = new Uint8Array(await response.arrayBuffer())` + `fzstd.decompress(compressed)` loads the entire compressed file + entire decompressed output into memory simultaneously. For a multi-GB hotel dump this causes Node.js heap OOM.
**Why it happens:** Phase 4's region dump was small (likely < 10MB); one-shot was safe there. Hotel dump is much larger.
**How to avoid:** Use `response.body.getReader()` for chunked streaming from fetch, and `fzstd.Decompress` (streaming class) for chunked decompression.
**Warning signs:** Script crashes with `FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory`.

### Pitfall 2: fzstd.Decompress Callback is Synchronous
**What goes wrong:** The `ondata` callback to `fzstd.Decompress` is called synchronously from within `.push()`. Calling `await` inside the callback does NOT actually pause the stream — the next push call happens before the async batch flush completes.
**Why it happens:** fzstd is a synchronous streaming API. The callback fires synchronously during `stream.push(chunk)`.
**How to avoid:** Collect `Promise<void>` values from each batch flush into an array, then `await Promise.all(promises)` after streaming completes. This ensures all batch writes complete before reporting totals.
**Warning signs:** Progress log shows "Processed X records" but MongoDB has far fewer documents, or batches overwrite each other.

### Pitfall 3: NDJSON Line Split Across Chunk Boundaries
**What goes wrong:** A compressed chunk boundary falls in the middle of a NDJSON line. Splitting the chunk's text on `\n` and `JSON.parse()`-ing every part produces `SyntaxError: Unexpected end of JSON input` on the partial line.
**Why it happens:** `fzstd.Decompress` delivers arbitrary-sized chunks; NDJSON lines don't align with chunk boundaries.
**How to avoid:** Maintain a `leftover: string` variable. Prepend `leftover` to each new chunk's text, split on `\n`, and save the last element (which may be incomplete) back to `leftover`. On `isLast=true`, the final `leftover` must be processed as a complete line (or discarded if empty).
**Warning signs:** Random `SyntaxError: Unexpected end of JSON input` errors mid-import; import completes with fewer records than expected.

### Pitfall 4: Wrong ETG Hotel Dump Field Names
**What goes wrong:** The ETG hotel dump uses different field names than the SERP/HP API responses. Using `record.name` might work, but `record.star_rating` vs `record.stars` vs `record.starRating` is unknown until verified on first run.
**Why it happens:** ETG dump schema is separate from search API schema — the dump is a static data export.
**How to avoid:** Add a `--dry-run` flag that prints the first 3 parsed records to stdout and exits, allowing schema inspection before writing to MongoDB. Use `?? null` for all field accesses to avoid undefined values.
**Warning signs:** All hotels inserted with `null` for most fields; starRating is always null.

**Expected ETG hotel dump fields (LOW confidence — verify on first run):**
```typescript
interface EtgHotelRecord {
  id: number           // etgHotelId (numeric — confirmed by Hotels schema using number type)
  name: string         // Hotel name in the requested language
  star_rating?: number // May be absent for unrated hotels
  region_id: number    // ETG region ID (maps to Hotels.regionId)
  country_code: string // ISO 2-letter
  latitude?: number
  longitude?: number
  images?: Array<{ url: string; tmpl: string }>  // photos array shape
  amenity_groups?: Array<{ name: string; amenities: string[] }>
  description_struct?: Array<{ title: string; paragraphs: string[] }>
  is_closed?: boolean  // Present in incremental dump; absent in full dump
}
```

**ETG field names that are confirmed from SERP/HP types (types.ts):**
- `id` (string in SERP, but Hotels schema uses `number` for `etgHotelId` — dump may use numeric IDs)
- `star_rating` (from `RawSerpHotel.star_rating`)
- `country_code` (inferred from Hotels.countryCode field)

### Pitfall 5: payload.db TypeScript Access
**What goes wrong:** TypeScript reports `Property 'collections' does not exist on type 'BaseDatabaseAdapter'` when accessing `payload.db.collections['hotels']`.
**Why it happens:** `payload.db` is typed as `BaseDatabaseAdapter`. The `@payloadcms/db-mongodb` package augments the `DatabaseAdapter` interface with `collections`, but this augmentation is only active when the `@payloadcms/db-mongodb` package is imported.
**How to avoid:** Import the type from `@payloadcms/db-mongodb` or use a cast: `(payload.db as any).collections['hotels']`. The module augmentation from `@payloadcms/db-mongodb/dist/index.d.ts` adds `collections: { [slug: string]: CollectionModel }` to the `DatabaseAdapter` interface — adding `import '@payloadcms/db-mongodb'` at the top of the script activates this augmentation without needing `as any`.
**Warning signs:** TypeScript compile error; script won't run.

### Pitfall 6: bulkWrite with `ordered: true` (Default) Aborts on First Error
**What goes wrong:** A single malformed record or duplicate key error causes the entire batch to abort. All subsequent records in the batch are not written. Requirement 4 ("partial batch failures caught and logged without aborting") is violated.
**Why it happens:** MongoDB `bulkWrite` defaults to `ordered: true`.
**How to avoid:** Always pass `{ ordered: false }` as the second argument to `bulkWrite`.
**Warning signs:** Batch writes stop mid-import with a MongoDB error; total count is much lower than expected.

### Pitfall 7: Locale Field Storage Path in Raw bulkWrite
**What goes wrong:** Writing `{ name: "Hilton Moscow" }` directly in `$set` overwrites the ENTIRE name object (both ru and en) with a string, destroying any previous locale's data.
**Why it happens:** `bulkWrite` bypasses Payload ORM. Payload ORM writes `name.ru` or `name.en` individually; raw MongoDB sees the full `name` key and replaces it.
**How to avoid:** Use dot-notation in `$set`: `{ "name.en": "Hilton Moscow" }`. This performs a field-level merge, not a document-level replace.
**Warning signs:** Running `--language en` then `--language ru` results in hotels with only Russian name (en was overwritten) or vice versa.

---

## Code Examples

Verified patterns from official sources and project codebase:

### Full Import Pipeline Structure

```typescript
// Source: map-regions.ts (project) + fzstd README streaming + @payloadcms/db-mongodb types
import 'dotenv/config'
import '@payloadcms/db-mongodb'  // Activates DatabaseAdapter interface augmentation
import * as fzstd from 'fzstd'
import { getPayload } from 'payload'
import config from '../../../payload.config'
import { etgConfig } from '../config'

const BATCH_SIZE = 500

// ... (argument parsing, EtgHotelRecord type, buildHotelDocument function)

async function importHotels(): Promise<void> {
  const payload = await getPayload({ config })

  // Download dump (binary stream)
  const credentials = `${etgConfig.keyId}:${etgConfig.apiKey}`
  const authHeader = `Basic ${Buffer.from(credentials).toString('base64')}`
  const response = await fetch(`${etgConfig.baseUrl}/api/b2b/v3/hotel/info/dump/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: authHeader },
    body: JSON.stringify({ language }),
    signal: AbortSignal.timeout(1_800_000),
  })
  if (!response.ok) throw new Error(`Dump download failed: ${response.status}`)

  // Streaming decompression + NDJSON + batched bulkWrite
  let batch: EtgHotelRecord[] = []
  let leftover = ''
  let totalProcessed = 0
  let totalUpserted = 0
  let totalUpdated = 0
  let totalErrors = 0
  const flushPromises: Promise<void>[] = []

  const stream = new fzstd.Decompress((chunk, isLast) => {
    const text = leftover + new TextDecoder().decode(chunk)
    const lines = text.split('\n')
    leftover = isLast ? '' : (lines.pop() ?? '')

    for (const line of lines) {
      if (!line.trim()) continue
      try {
        batch.push(JSON.parse(line) as EtgHotelRecord)
      } catch {
        console.error('[import-hotels] JSON parse error on line:', line.slice(0, 100))
      }

      if (batch.length >= BATCH_SIZE) {
        const currentBatch = batch
        batch = []
        flushPromises.push(
          flushBatch(currentBatch, payload, language).then(r => {
            totalProcessed += currentBatch.length
            totalUpserted += r.upserted
            totalUpdated += r.modified
            totalErrors += r.errors
            console.log(`[import-hotels] Processed ${totalProcessed} records...`)
          })
        )
      }
    }

    if (isLast && batch.length > 0) {
      const currentBatch = batch
      batch = []
      flushPromises.push(
        flushBatch(currentBatch, payload, language).then(r => {
          totalProcessed += currentBatch.length
          totalUpserted += r.upserted
          totalUpdated += r.modified
          totalErrors += r.errors
        })
      )
    }
  })

  const reader = response.body!.getReader()
  while (true) {
    const { done, value } = await reader.read()
    if (done) { stream.push(new Uint8Array(0), true); break }
    stream.push(value)
  }

  await Promise.all(flushPromises)

  console.log(`[import-hotels] ✅ Done. Total: ${totalProcessed}, Upserted: ${totalUpserted}, Updated: ${totalUpdated}, Errors: ${totalErrors}`)
}
```

### flushBatch with bulkWrite

```typescript
// Source: @payloadcms/db-mongodb types — payload.db.collections[slug] is CollectionModel (extends mongoose.Model<any>)
import type { AnyBulkWriteOperation } from 'mongodb'

async function flushBatch(
  records: EtgHotelRecord[],
  payload: Awaited<ReturnType<typeof getPayload>>,
  language: 'ru' | 'en',
): Promise<{ upserted: number; modified: number; errors: number }> {
  const operations: AnyBulkWriteOperation[] = records.map(record => ({
    updateOne: {
      filter: { etgHotelId: record.id },
      update: { $set: buildHotelDocument(record, language) },
      upsert: true,
    },
  }))

  try {
    const result = await (payload.db as any).collections['hotels'].bulkWrite(operations, {
      ordered: false,
    })
    return {
      upserted: result.upsertedCount ?? 0,
      modified: result.modifiedCount ?? 0,
      errors: 0,
    }
  } catch (err: unknown) {
    console.error('[import-hotels] Batch bulkWrite error:', err)
    return { upserted: 0, modified: 0, errors: records.length }
  }
}
```

### buildHotelDocument (Locale-Aware $set)

```typescript
// Writes only to the locale-specific sub-key for localized fields
// Using dot-notation in $set to avoid overwriting other locales
function buildHotelDocument(record: EtgHotelRecord, language: 'ru' | 'en'): Record<string, unknown> {
  return {
    etgHotelId: record.id,
    [`name.${language}`]: record.name ?? null,
    starRating: record.star_rating ?? null,
    regionId: record.region_id ?? null,
    countryCode: record.country_code ?? null,
    'coordinates.lat': record.latitude ?? null,
    'coordinates.lng': record.longitude ?? null,
    photos: record.images ?? [],                          // NOT localized — always $set directly
    [`amenities.${language}`]: record.amenity_groups ?? [],
    [`description.${language}`]: record.description_struct ?? [],
    isClosed: false,
  }
}
```

### ETG Hotel Dump Type (LOW confidence — verify field names on first run)

```typescript
// Inferred from Hotels collection schema + SERP types + ETG API conventions
// Field names MUST be verified against actual dump output on first run
interface EtgHotelRecord {
  id: number                     // etgHotelId (the Hotels schema uses number type)
  name: string                   // Hotel name in `language` locale
  star_rating?: number           // Float (e.g. 3.5); absent for unrated
  region_id: number              // ETG region ID → Hotels.regionId
  country_code: string           // ISO 2-letter → Hotels.countryCode
  latitude?: number              // → coordinates.lat
  longitude?: number             // → coordinates.lng
  images?: Array<{ url: string; tmpl: string }>          // → photos
  amenity_groups?: Array<{ name: string; amenities: string[] }>  // → amenities
  description_struct?: Array<{ title: string; paragraphs: string[] }>  // → description
  is_closed?: boolean            // Absent from full dump; set in incremental (Phase 6)
}
```

### Unit-Testable Pure Functions (export from script)

```typescript
// Export pure functions for unit testing — same pattern as map-regions.ts
export function buildHotelDocument(record: EtgHotelRecord, language: 'ru' | 'en'): Record<string, unknown>
export function parseNdjsonChunk(chunk: string, leftover: string): { records: EtgHotelRecord[]; leftover: string }
export function buildBulkOperations(records: EtgHotelRecord[], language: 'ru' | 'en'): AnyBulkWriteOperation[]
```

---

## ETG Hotel Dump vs. Region Dump — Key Differences

| Dimension | Region Dump (Phase 4) | Hotel Dump (Phase 5) |
|-----------|----------------------|---------------------|
| Endpoint | `POST /api/b2b/v3/region/dump/` | `POST /api/b2b/v3/hotel/info/dump/` |
| Body | `{}` (no params) | `{ language: 'ru' \| 'en' }` |
| Size | Small (thousands of regions) | Large (millions of hotels, multi-GB) |
| Decompression | `fzstd.decompress()` one-shot | `fzstd.Decompress` streaming class |
| Writes | `payload.update()` per matched record | `payload.db.collections['hotels'].bulkWrite()` in batches |
| Timeout | 5 min (300s) | 30 min (1800s) |
| Locale | No locale (region names are fixed) | Per-locale runs (`--language ru` then `--language en`) |
| Idempotency | Always overwrites `etgRegionId` | Upserts by `etgHotelId` — safe to re-run |
| Output collection | `cities` + `countries` | `hotels` |

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `payload.create()` + `payload.update()` per record | `payload.db.collections[slug].bulkWrite()` | STATE.md decision | ~10x faster; upsert semantics built-in |
| One-shot Zstd decompression (OK for small dumps) | `fzstd.Decompress` streaming (required for large dumps) | Phase 5 requirement | Prevents OOM on multi-GB hotel dump |
| Full-response buffering (`response.arrayBuffer()`) | Streaming read (`response.body.getReader()`) | Phase 5 requirement | Memory-efficient download for large files |

---

## Open Questions

1. **ETG Hotel Dump Field Names**
   - What we know: `id`, `name`, `star_rating` inferred from SERP types; `region_id`, `country_code` from Hotels schema field names
   - What's unclear: Exact field names for `images`/`photos`, `amenity_groups`/`amenities`, `description_struct`/`description`, and the `id` type (string vs number)
   - Recommendation: Add `--inspect` flag to print first 3 records and exit before writing, so the operator can verify field names before a full import run

2. **ETG Hotel Dump Body Parameters**
   - What we know: `test-connection.ts` uses `/info/dump/info/` (metadata endpoint) with empty body; region dump uses `{}` body
   - What's unclear: Does the full hotel dump at `/api/b2b/v3/hotel/info/dump/` require any body parameters beyond `language`? Are there filters like `country_code`?
   - Recommendation: Start with `{ language }` only; log response headers on first run to detect format issues

3. **Payload Localized Field Storage Format in MongoDB**
   - What we know: Payload 3.x stores localized fields as `{ fieldName: { ru: "...", en: "..." } }` in MongoDB — confirmed by how `locale: 'en'` option in `payload.find()` works
   - What's unclear: Whether dot-notation in `$set` (e.g., `"name.en": "..."`) merges correctly with Payload's stored format or if Payload uses a different internal structure
   - Recommendation: After first run of `--language en`, query the MongoDB document directly to verify the stored shape; adjust `buildHotelDocument` if needed

4. **`--language` flag for hotel dump vs. Payload locale codes**
   - What we know: ETG accepts `language` as `'en'`, `'ru'`, etc. (from `SerpRequestParams.language`). Payload locales are `'ru'` and `'en'` (from `payload.config.ts`).
   - What's unclear: Whether ETG dump language codes map 1:1 to Payload locale codes (likely yes for `ru`/`en`)
   - Recommendation: Use the same string for both — `--language en` maps directly to Payload locale `en`

---

## Validation Architecture

> `nyquist_validation: true` — section included.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.0.18 |
| Config file | `cms/vitest.config.mts` |
| Quick run command | `pnpm --filter cms test:int -- tests/unit/etg/hotel-import.spec.ts` |
| Full suite command | `pnpm --filter cms test:int` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| DATA-02 (NDJSON chunk split) | `parseNdjsonChunk()` handles chunk boundaries — leftover carried forward, complete lines parsed | unit | `pnpm --filter cms test:int -- tests/unit/etg/hotel-import.spec.ts` | ❌ Wave 0 |
| DATA-02 (buildHotelDocument) | `buildHotelDocument()` maps ETG fields to `$set` paths including `name.en`, `coordinates.lat` | unit | same file | ❌ Wave 0 |
| DATA-02 (buildBulkOperations) | `buildBulkOperations()` returns `updateOne + upsert: true` operations keyed on `etgHotelId` | unit | same file | ❌ Wave 0 |
| DATA-02 (ordered: false) | bulkWrite called with `{ ordered: false }` — confirmed by test mock | unit | same file | ❌ Wave 0 |
| DATA-02 (partial failure) | `flushBatch()` catches bulkWrite error, logs it, returns `errors: N` without throwing | unit | same file | ❌ Wave 0 |
| DATA-02 (batch size 500) | Accumulator flushes at exactly 500 records — confirmed by log output | unit | same file | ❌ Wave 0 |
| DATA-02 (idempotency) | Re-running script upserts same hotel → modifiedCount > 0, not duplicated | manual | `pnpm --filter cms etg:import-hotels -- --language en` (twice) then MongoDB count | N/A |
| DATA-02 (full run) | Script downloads, decompresses, writes records, reports total | manual | `pnpm --filter cms etg:import-hotels -- --language en` | ❌ Wave 0 (script) |

**Note on testability:** The script entry point (`import-hotels.ts`) is not unit-tested — it calls `getPayload()` and live ETG API. Extract pure functions (`parseNdjsonChunk`, `buildHotelDocument`, `buildBulkOperations`, `flushBatch`) that CAN be unit-tested. The flushBatch function can be tested with a mocked `payload.db.collections['hotels'].bulkWrite`.

### Sampling Rate
- **Per task commit:** `pnpm --filter cms test:int -- tests/unit/etg/hotel-import.spec.ts`
- **Per wave merge:** `pnpm --filter cms test:int`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `cms/tests/unit/etg/hotel-import.spec.ts` — unit tests for `parseNdjsonChunk`, `buildHotelDocument`, `buildBulkOperations`, `flushBatch` (with mocked bulkWrite)
- [ ] `cms/src/integrations/etg/scripts/import-hotels.ts` — script skeleton (exports pure functions, main function stub)
- [ ] `etg:import-hotels` entry in `cms/package.json` scripts

---

## Script Plan Summary

Phase 5 naturally breaks into **2 plans** (matching Phase 4's structure):

**Plan 1 — Wave 0: Test stubs + script skeleton**
- Create `cms/tests/unit/etg/hotel-import.spec.ts` with failing stubs:
  - `parseNdjsonChunk(chunk, leftover)` — handles NDJSON line splitting across chunks
  - `buildHotelDocument(record, language)` — maps ETG fields to MongoDB `$set` paths
  - `buildBulkOperations(records, language)` — produces `updateOne + upsert: true` operations
  - `flushBatch(records, payload, language)` — calls bulkWrite with `ordered: false`, handles errors
- Create `cms/src/integrations/etg/scripts/import-hotels.ts` (exports + stub main)
- Add `"etg:import-hotels": "cross-env NODE_OPTIONS=--no-deprecation tsx src/integrations/etg/scripts/import-hotels.ts"` to `cms/package.json`

**Plan 2 — Wave 1: Full implementation**
- Implement all exported pure functions (make tests GREEN)
- Implement full `importHotels()` main function:
  - `--language` flag parsing + validation
  - `--dry-run` / `--inspect` flag (prints first 3 records, exits)
  - Native fetch download with streaming `response.body.getReader()`
  - `fzstd.Decompress` streaming decompression
  - NDJSON chunk accumulation with leftover handling
  - Batch assembly at 500 records
  - `payload.db.collections['hotels'].bulkWrite()` with `ordered: false`
  - Final progress report: total processed, upserted, updated, errors

---

## Sources

### Primary (HIGH confidence)
- Project codebase: `cms/src/integrations/etg/scripts/map-regions.ts` — canonical script pattern (auth, fzstd, batch writes)
- Project codebase: `cms/src/collections/Hotels/config.ts` — confirmed schema: all field names, types, localized flags
- Project codebase: `cms/src/payload.config.ts` — mongooseAdapter confirmed; locales `['ru', 'en']`; Hotels registered
- Project codebase: `cms/src/integrations/etg/core/http-client.ts` — auth pattern; why native fetch required for binary
- Project codebase: `cms/src/integrations/etg/scripts/test-connection.ts` — hotel dump info endpoint path pattern
- `.planning/STATE.md` — `[03-02]` localized fields stored at root (collapsible); bulkWrite vs ORM decision; fzstd confirmed
- `cms/node_modules/@payloadcms/db-mongodb/dist/index.d.ts` — `payload.db.collections[slug]` is `CollectionModel extends Model<any>` — confirms `.bulkWrite()` availability
- `cms/node_modules/@payloadcms/db-mongodb/dist/types.d.ts` — `MigrateDownArgs` example shows `payload.db.collections.posts.collection` pattern
- fzstd README (`cms/node_modules/fzstd/README.md`) — `Decompress` streaming class API confirmed; `push(chunk)` / `push(lastChunk, true)` pattern
- `cms/node_modules/fzstd/lib/index.d.ts` — `Decompress` class type definition confirmed

### Secondary (MEDIUM confidence)
- ETG hotel dump endpoint `POST /api/b2b/v3/hotel/info/dump/` — inferred from `test-connection.ts` using `/api/b2b/v3/hotel/info/dump/info/` (the metadata sub-path); the parent path is the actual dump
- `language` body parameter for hotel dump — inferred from `SerpRequestParams.language` pattern + CONTEXT.md decision that hotel dump accepts `--language` flag

### Tertiary (LOW confidence)
- ETG hotel dump field names (`id`, `name`, `star_rating`, `region_id`, `country_code`, `latitude`, `longitude`, `images`, `amenity_groups`, `description_struct`) — inferred from Hotels collection schema + SERP types + ETG API naming conventions; NOT verified against live API or official dump docs
- `id` field type in hotel dump — Hotels schema uses `number` for `etgHotelId`, but SERP types show `id: string` for search results; dump may use numeric IDs — must verify on first run

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all libraries confirmed in `cms/package.json`; no new installs needed; fzstd Decompress API verified from source
- Architecture: HIGH — script pattern directly from `map-regions.ts`; `payload.db.collections[slug].bulkWrite()` confirmed from `@payloadcms/db-mongodb` types; Hotels schema confirmed from `config.ts`
- Pitfalls: HIGH — OOM (streaming vs one-shot), `ordered: false`, locale dot-notation are all concrete and verifiable; fzstd sync callback pitfall confirmed from README
- ETG dump schema: LOW — field names not verified against live API; `--inspect` flag recommended for first run

**Research date:** 2026-03-08
**Valid until:** 2026-04-08 (stable libraries; ETG dump schema may require field-name verification on first run)
