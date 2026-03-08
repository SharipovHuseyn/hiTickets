# Phase 4: Region Mapping - Research

**Researched:** 2026-03-08
**Domain:** ETG Region Dump download (Zstd/NDJSON), Haversine matching, Payload CMS bulk update script
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Matching order:**
1. Step 1: Exact name match (case-insensitive)
2. Step 2: If not found — haversine distance < 15km (Cities only — Countries have no coordinates)
3. Step 3: If not found — read `region-overrides.json` if it exists; if not — skip
4. Unmatched regions — logged for manual handling

**Idempotency:** Always overwrite `etgRegionId` on re-run — deterministic behavior, no hidden stale state. Script is safe to re-run after updating `region-overrides.json`.

**Countries matching:** Countries have no coordinates in CMS — name matching only (Step 1). Haversine step skipped for Countries — country-level ETG regions are unambiguous by name.

**Output for unmatched regions:** Claude's Discretion — format and destination (stdout / file).

### Claude's Discretion
- Format for unmatched region output (stdout JSONL, file, or both)
- Haversine implementation (inline formula or library)
- Batching of `payload.update()` calls
- Progress logging details (counters, verbose mode)
- Structure of `region-overrides.json` file

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| REGION-03 | Region dump script downloads ETG regions dump (Zstd → NDJSON), matches ETG regions to existing Cities and Countries by name + coordinate proximity (haversine < 15km), and populates `etgRegionId` on matched records; unmatched are logged for manual curation | fzstd streaming API, haversine formula, payload.find() + payload.update() patterns, EtgHttpClient dump endpoint |
</phase_requirements>

---

## Summary

Phase 4 is a one-file TypeScript script (`cms/src/integrations/etg/scripts/map-regions.ts`) that: (1) downloads the ETG region dump via `POST /api/b2b/v3/region/dump/` using the existing `EtgHttpClient`, (2) decompresses the Zstd binary stream using `fzstd` (to be installed), (3) parses each NDJSON line to extract region ID, name, and coordinates, (4) matches against all Cities and Countries in MongoDB using Payload ORM, and (5) writes `etgRegionId` back on matched records.

The script follows the established script pattern used in `migrate-airport-relations.ts`: `import 'dotenv/config'` first, then `getPayload({ config })`, then `payload.find()` / `payload.update()`. No new infrastructure is needed — everything builds on existing patterns. The only new dependency is `fzstd@0.1.1`.

The matching strategy is a three-step waterfall: (1) exact case-insensitive name → (2) haversine < 15km for Cities → (3) `region-overrides.json` manual override. The haversine formula is simple enough to inline (< 10 lines), avoiding an extra dependency. Unmatched regions should be written to stdout as JSONL for easy piping/redirection — simple, standard, no file-write permissions required.

**Primary recommendation:** Single script wave, no Wave 0 stubs needed (script is not unit-tested separately — its correctness is verified by manual run). Plan structure: Wave 0 (install fzstd + add script to package.json), Wave 1 (implement full script).

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `fzstd` | 0.1.1 | Zstd decompression (pure JS) | PROJECT DECISION — confirmed in STATE.md; alternative `node-zstd` would require native build |
| `payload` (getPayload) | 3.74.0 | Payload ORM for find/update | Already in project; consistent with all existing scripts |
| `dotenv/config` | 17.2.3 | Load cms/.env before etgConfig | Required pattern for all CMS scripts |
| `EtgHttpClient` | project | Download dump via POST | Reusable — avoids code duplication |
| `etgConfig` | project | ETG credentials singleton | Reusable — avoids re-parsing env vars |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `tsx` | ^4.21.0 | Script runner (already devDep) | Run script via `pnpm --filter cms tsx ...` |
| Node.js built-ins (`Buffer`, `TextDecoder`) | N/A | Parse Uint8Array output from fzstd | Always available |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `fzstd` inline JS | `@mongodb-js/zstd` or `node-zstd` | Native add-on — requires build toolchain; fzstd is pure JS, zero build step |
| Inline haversine | `geolib` or `haversine-distance` | Extra dependency for ~8 lines of math; not justified |
| JSONL stdout (unmatched) | Write to `.planning/unmatched-regions.jsonl` | File requires write permission and path decision; stdout is universally redirectable |

**Installation:**
```bash
pnpm --filter cms add fzstd
```

---

## Architecture Patterns

### Recommended Script Structure
```
cms/src/integrations/etg/scripts/
├── test-connection.ts        # existing
└── map-regions.ts            # NEW — Phase 4
```

```
cms/src/integrations/etg/scripts/
└── region-overrides.json     # optional — place here (co-located with script per CONTEXT.md)
```

### Pattern 1: Script Bootstrap (Established project pattern)

**What:** Every CMS script begins with dotenv import, then getPayload, then logic.  
**When to use:** All tsx scripts in cms/src/.

```typescript
// Source: cms/src/scripts/migrate-airport-relations.ts (existing)
import 'dotenv/config'                        // MUST be first
import { getPayload } from 'payload'
import config from '../payload.config'         // Adjust relative path for scripts/

async function mapRegions(): Promise<void> {
  const payload = await getPayload({ config })
  // ...
  process.exit(0)
}

mapRegions().catch((err: unknown) => {
  console.error('[map-regions] Fatal error:', err)
  process.exit(1)
})
```

**Critical path detail:** From `cms/src/integrations/etg/scripts/`, the relative path to payload.config is `../../payload.config` (two levels up from scripts/ to etg/, then to integrations/, then one more to src/ — check actual depth).

Actual path check:
- Script: `cms/src/integrations/etg/scripts/map-regions.ts`
- Config: `cms/src/payload.config.ts`
- Relative: `../../../payload.config`

### Pattern 2: ETG Dump Download

**What:** Use `EtgHttpClient.request()` with a long timeout; the dump endpoint returns a binary Zstd body.  
**When to use:** Any dump download (region dump, hotel dump in Phase 5).

The ETG region dump endpoint is `POST /api/b2b/v3/region/dump/` — same base path as hotel dump `/api/b2b/v3/hotel/info/dump/` used in test-connection.ts.

**Critical:** `EtgHttpClient.request<T>()` returns a parsed JSON response. For dumps, we need the **raw binary** Response body, not parsed JSON. The script must call `fetch()` directly (not via EtgHttpClient) for binary responses, OR use `EtgHttpClient` for auth header only and do a manual fetch.

Recommended approach: construct the request manually using `etgConfig` credentials (same Basic auth header pattern), call native `fetch()`, get `response.arrayBuffer()`, and pass `new Uint8Array(buffer)` to fzstd.

```typescript
// Source: Inferred from http-client.ts auth pattern
const credentials = `${etgConfig.keyId}:${etgConfig.apiKey}`
const authHeader = `Basic ${Buffer.from(credentials).toString('base64')}`

const response = await fetch(`${etgConfig.baseUrl}/api/b2b/v3/region/dump/`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': authHeader,
  },
  body: JSON.stringify({}),  // empty body — dump endpoint needs no params
  signal: AbortSignal.timeout(300_000),  // 5 min — dump may be large
})
const buffer = await response.arrayBuffer()
const compressed = new Uint8Array(buffer)
```

### Pattern 3: fzstd Decompression + NDJSON Parsing

**What:** Decompress Uint8Array with fzstd, then decode UTF-8 and split on newlines.  
**When to use:** All ETG Zstd dump processing (region + hotel in Phase 5).

```typescript
// Source: fzstd README (https://github.com/101arrowz/fzstd)
import * as fzstd from 'fzstd'

const decompressed = fzstd.decompress(compressed)  // returns Uint8Array
const text = new TextDecoder().decode(decompressed)
const lines = text.split('\n').filter(Boolean)

for (const line of lines) {
  const region = JSON.parse(line) as EtgRegion
  // process region...
}
```

**Memory note:** fzstd loads the entire decompressed output into memory. The region dump is much smaller than the hotel dump (thousands of regions vs millions of hotels), so one-shot decompression is fine. Phase 5 (hotel dump) will need streaming via `fzstd.Decompress`.

### Pattern 4: Payload find() — Load All Cities/Countries

**What:** Load entire collection into a Map for O(1) name lookups.  
**When to use:** When we need to match thousands of ETG regions against thousands of CMS records without N+1 queries.

```typescript
// Source: Adapted from migrate-airport-relations.ts pattern
const citiesResult = await payload.find({
  collection: 'cities',
  limit: 50_000,       // safely above any realistic city count
  select: {            // only fetch fields we need
    id: true,
    name: true,
    'coordinates.lat': true,
    'coordinates.lon': true,
  },
})
```

**Important — locale:** The `name` field is `localized: true`. `payload.find()` returns the locale-specific name based on the `locale` option (defaults to the Payload default locale). For name matching we need all locale variants or must match against `ru` and `en`. Recommend fetching with `locale: 'all'` to get `{ ru: 'Москва', en: 'Moscow' }` shape, or fetch twice.

**Simpler approach:** Fetch with `locale: 'ru'` (primary) for initial matching, then fall back to `locale: 'en'` if no match found. ETG region names are typically in English, so fetching `en` locale is the right primary.

### Pattern 5: payload.update() for etgRegionId

**What:** Write `etgRegionId` as a root-level field (collapsible stores at document root per [03-02]).  
**When to use:** Updating Cities or Countries after match.

```typescript
// Source: Confirmed by [03-02] state note — etgRegionId stored at root
await payload.update({
  collection: 'cities',
  id: city.id,
  data: {
    etgRegionId: region.id,  // number — root-level field
  },
})
```

**Batching consideration:** For Cities with thousands of records, individual `payload.update()` calls (1 per match) are acceptable because: (a) only matched records are updated, (b) region dump is a one-time/occasional script. No need for MongoDB bulkWrite here (that's Phase 5's concern for 1M+ hotel records).

### Pattern 6: Haversine Formula (Inline)

**What:** Calculate great-circle distance between two lat/lon points in km.  
**When to use:** Cities that didn't match by name — compare against all ETG regions that have coordinates.

```typescript
// Standard haversine — no library needed (~8 lines)
function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371  // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) ** 2
  return R * 2 * Math.asin(Math.sqrt(a))
}
```

**Performance note:** If there are ~5000 ETG regions and ~3000 CMS cities, the worst case is 5000×3000 = 15M haversine calls — fast enough (milliseconds). No spatial indexing needed.

### Pattern 7: region-overrides.json (Manual Override Format)

**Recommended format** (Claude's Discretion — simple and self-documenting):
```json
{
  "etgRegionId_to_cityPayloadId": {
    "12345": "cms-city-doc-id-here",
    "67890": "cms-country-doc-id-here"
  }
}
```

Alternative (by ETG region name):
```json
{
  "by_etg_region_id": {
    "12345": { "collection": "cities", "id": "cms-doc-id" }
  }
}
```

**Recommended:** Use a two-key structure: `cities` and `countries` maps, keyed by ETG region ID (as string for JSON):
```json
{
  "cities": {
    "12345": "payload-city-doc-id"
  },
  "countries": {
    "67890": "payload-country-doc-id"
  }
}
```
This is unambiguous (no collection guessing) and directly maps to `payload.update({ collection, id })`.

### Pattern 8: Logging (Established project style)

```typescript
// From test-connection.ts and migrate-airport-relations.ts
console.log('[map-regions] Starting ETG region mapping...')
console.log(`[map-regions] ✅ Matched by name: ${cityName} → region ${region.id}`)
console.log(`[map-regions] 📍 Matched by proximity (${distKm.toFixed(1)}km): ${cityName} → region ${region.id}`)
console.log(`[map-regions] ⚠️  Override applied: region ${region.id} → ${collection}/${overrideId}`)
console.error(`[map-regions] ✗ Unmatched region: ${JSON.stringify({ id: region.id, name: region.name, type: region.type })}`)
```

For unmatched regions — write to **stdout as JSONL** (one JSON object per line). This allows:
- Direct viewing: `pnpm ... map-regions.ts 2>/dev/null`
- Redirect to file: `pnpm ... map-regions.ts 2>/dev/null > unmatched.jsonl`
- The success log goes to stderr or uses `console.error` so the two streams are separable.

**Simpler alternative:** All output to console.log with structured prefix, unmatched piped to a log file at script end. Given this is a one-time manual script, stdout JSONL at the end is cleanest.

### Anti-Patterns to Avoid

- **Don't call `payload.update()` inside a nested loop per ETG region** — build an index of CMS records first (Map<name, doc>), then do a single pass over ETG regions.
- **Don't use `etg.etgRegionId` in query** — per [03-02], the field is stored at document root, query as `etgRegionId` (not `etg.etgRegionId`).
- **Don't use `EtgHttpClient.request()` for dump** — it calls `response.text()` + JSON.parse(), which corrupts binary data. Use native `fetch()` + `response.arrayBuffer()` for binary dump downloads.
- **Don't import fzstd as CommonJS if using ESM** — `cms/` is `"type": "module"` — use `import * as fzstd from 'fzstd'` (ESM import).
- **Don't use `coordinates.lng`** — Cities use `coordinates.lon` (not lng). This is a confirmed gotcha in STATE.md.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Zstd decompression | Custom binary parser | `fzstd` | Zstd frame format is complex; fzstd handles all frame types correctly |
| Payload document fetch | Direct MongoDB query | `payload.find()` | Payload ORM handles locale, access control, field resolution |
| ETG auth headers | Custom auth builder | `etgConfig` credentials + Buffer.from().toString('base64') | Same pattern as EtgHttpClient — consistent |

**Key insight:** The haversine formula IS worth inlining (~8 lines) because it eliminates a dependency for trivial math.

---

## Common Pitfalls

### Pitfall 1: EtgHttpClient Used for Binary Dump
**What goes wrong:** `EtgHttpClient.request()` calls `response.text()` then `JSON.parse()` — binary Zstd data is corrupted when decoded as UTF-8 text.  
**Why it happens:** `EtgHttpClient` was designed for JSON APIs. Region/hotel dump returns binary.  
**How to avoid:** Use native `fetch()` directly with `response.arrayBuffer()` for all dump endpoints. Extract auth header construction from `EtgHttpClient` into a local helper or replicate the pattern inline.  
**Warning signs:** `fzstd.decompress()` throws "Invalid signature" — means the input was corrupted before decompression.

### Pitfall 2: Wrong Field Path for coordinates
**What goes wrong:** Accessing `city.coordinates.lng` returns `undefined`; haversine gets NaN.  
**Why it happens:** Cities collection uses `coordinates.lon` (not `lng`) — confirmed in STATE.md and Cities/config.ts.  
**How to avoid:** Always use `coordinates.lat` and `coordinates.lon` for Cities.  
**Warning signs:** All proximity matches fail; haversine always returns NaN.

### Pitfall 3: Localized Name Mismatch
**What goes wrong:** ETG region names are in English (or sometimes Russian transliteration). `payload.find()` with default locale returns Russian names → zero name matches.  
**Why it happens:** `name` is `localized: true`. Default locale is `ru`. ETG uses English names.  
**How to avoid:** Fetch cities/countries with `locale: 'en'` for name matching. Alternatively, build a map of both `ru` and `en` names. The ETG region dump likely has English-normalized names.  
**Warning signs:** Name match count is near zero but haversine step finds many matches.

### Pitfall 4: etgRegionId Queried with Wrong Path
**What goes wrong:** `payload.find({ where: { 'etg.etgRegionId': { exists: true } } })` returns zero results even when the field is set.  
**Why it happens:** Collapsible fields store at document root — NOT nested under their label. Per [03-02], the correct query path is `etgRegionId` (root), not `etg.etgRegionId`.  
**How to avoid:** Always use `etgRegionId` (root-level) in queries and `payload.update({ data: { etgRegionId: N } })`.  
**Warning signs:** Script reports 0 existing matches when re-running, but re-runs do overwrite correctly.

### Pitfall 5: ESM vs CJS Import of fzstd
**What goes wrong:** `const fzstd = require('fzstd')` fails in ESM context; `import { decompress } from 'fzstd'` may not work if fzstd export shape differs.  
**Why it happens:** `cms/package.json` has `"type": "module"`. fzstd 0.1.1 ships both CJS and ESM builds.  
**How to avoid:** Use `import * as fzstd from 'fzstd'` (namespace import). Then call `fzstd.decompress(compressed)`.  
**Warning signs:** `TypeError: fzstd.decompress is not a function`.

### Pitfall 6: ETG Region Dump Response Format
**What goes wrong:** Assuming the dump response body is directly the Zstd bytes when the API returns JSON with a download URL, or vice versa.  
**Why it happens:** ETG has two patterns: inline binary body OR a JSON response with a pre-signed URL. The `/region/dump/` endpoint is expected to return Zstd bytes directly (same pattern as hotel dump) — but this needs validation at runtime.  
**How to avoid:** Log `Content-Type` of the response before processing. If JSON, parse and follow the URL. If `application/octet-stream` or `application/zstd`, treat as binary directly.  
**Warning signs:** `fzstd.decompress()` throws on what looks like valid data — may be because input is a JSON string, not Zstd bytes.

---

## Code Examples

### Full Download + Decompress Pattern

```typescript
// Source: fzstd README + http-client.ts auth pattern (project)
import 'dotenv/config'
import * as fzstd from 'fzstd'
import { etgConfig } from '../config'

async function downloadRegionDump(): Promise<EtgRegion[]> {
  const credentials = `${etgConfig.keyId}:${etgConfig.apiKey}`
  const authHeader = `Basic ${Buffer.from(credentials).toString('base64')}`

  console.log('[map-regions] Downloading region dump...')
  const response = await fetch(`${etgConfig.baseUrl}/api/b2b/v3/region/dump/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': authHeader,
    },
    body: JSON.stringify({}),
    signal: AbortSignal.timeout(300_000),  // 5 min timeout
  })

  if (!response.ok) {
    throw new Error(`Dump download failed: ${response.status} ${response.statusText}`)
  }

  const buffer = await response.arrayBuffer()
  const compressed = new Uint8Array(buffer)
  console.log(`[map-regions] Decompressing ${compressed.length} bytes...`)

  const decompressed = fzstd.decompress(compressed)
  const text = new TextDecoder().decode(decompressed)
  const lines = text.split('\n').filter(Boolean)

  console.log(`[map-regions] Parsed ${lines.length} ETG regions`)
  return lines.map((line) => JSON.parse(line) as EtgRegion)
}
```

### ETG Region Type

The ETG region dump NDJSON schema (inferred from ETG API docs and hotel dump patterns):
```typescript
interface EtgRegion {
  id: number                   // ETG region ID — this is what we write to etgRegionId
  name: string                 // English region name
  name_ru?: string             // Russian name (may or may not be present)
  type: 'City' | 'Country' | 'District' | 'Airport' | string
  latitude?: number            // Decimal degrees — present for cities
  longitude?: number           // Decimal degrees — present for cities
  country_code?: string        // ISO 2-letter country code
}
```

**Note:** Exact field names in the ETG region dump are not confirmed from docs — verify on first run and adjust the type accordingly. The `id`, `name`, `type`, `latitude`, `longitude` fields are standard across all ETG geographic APIs.

### Name Matching Index Build

```typescript
// Build a Map for O(1) lookups: normalize key = name.toLowerCase().trim()
function buildNameIndex<T extends { id: string | number; name: string }>(
  items: T[]
): Map<string, T> {
  const index = new Map<string, T>()
  for (const item of items) {
    index.set(item.name.toLowerCase().trim(), item)
  }
  return index
}
```

### payload.update() Call Pattern

```typescript
// Source: migrate-airport-relations.ts (project)
await payload.update({
  collection: 'cities',    // or 'countries'
  id: cityDoc.id,
  data: {
    etgRegionId: region.id,  // number, root-level (not nested under etg.*)
  },
})
```

### region-overrides.json Structure

```json
{
  "cities": {
    "2395": "65abc123def456ghi789",
    "10054": "65abc123def456ghi790"
  },
  "countries": {
    "4612": "65abc123def456ghi791"
  }
}
```
Keys are ETG region IDs (as strings, JSON requirement). Values are Payload document IDs.

---

## ETG Region Dump API Details

**Endpoint:** `POST /api/b2b/v3/region/dump/`  
**Body:** `{}` (empty JSON object — no required parameters)  
**Response:** Zstd-compressed NDJSON binary stream  
**Auth:** HTTP Basic (same as all ETG endpoints — `ETG_KEY_ID:ETG_API_KEY`)  
**Timeout:** Use 300s (5 minutes) — dumps can be large

**Confidence:** MEDIUM — endpoint path is consistent with the hotel dump pattern (`/api/b2b/v3/hotel/info/dump/`) confirmed used in `test-connection.ts`. Exact response shape for region dump not verified against live API.

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| node:zlib (no Zstd support) | `fzstd` (pure JS Zstd) | 2023+ | ETG switched to Zstd compression for all dumps; fzstd is the lightweight choice |
| `payload.update()` with nested field path | Root-level field update (`etgRegionId` not `etg.etgRegionId`) | Phase 3 confirmed [03-02] | Collapsible in Payload stores at document root — must use root path |

---

## Open Questions

1. **ETG Region Dump Response Format**
   - What we know: ETG hotel dump (confirmed: binary Zstd stream). Region dump should follow same pattern.
   - What's unclear: Does `POST /api/b2b/v3/region/dump/` return binary directly, or JSON with a download URL? Does it require any body parameters (e.g., `key_id`)?
   - Recommendation: Log `Content-Type` header on first run and add defensive check. If response is JSON, look for a `url` or `data` field with the actual download link.

2. **ETG Region NDJSON Schema**
   - What we know: ETG NDJSON is one JSON object per line. Hotel dump has `id`, `name`, `region_id`, `latitude`, `longitude`, etc.
   - What's unclear: Exact field names for region dump (is it `latitude`/`longitude` or `lat`/`lon`? Is country-level ETG region a separate `type` value?).
   - Recommendation: Add a `--dry-run` or `--inspect` flag that prints the first 3 parsed lines to stdout and exits, so the operator can see the actual shape before writing to MongoDB.

3. **ETG Region Name Language**
   - What we know: ETG is Russian-origin but serves international markets. API docs use English examples.
   - What's unclear: Are region names in English, Russian, or locale-dependent?
   - Recommendation: Fetch CMS cities/countries in both `en` and `ru` locales, match against both. Log which locale produced the match.

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.0.18 |
| Config file | `cms/vitest.config.mts` |
| Quick run command | `pnpm --filter cms test:int -- --reporter=verbose` |
| Full suite command | `pnpm --filter cms test:int` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| REGION-03 (name match) | `matchByName()` pure function returns correct match on case-insensitive name | unit | `pnpm --filter cms test:int -- --reporter=verbose tests/unit/etg/region-mapping.spec.ts` | ❌ Wave 0 |
| REGION-03 (haversine) | `haversineKm()` returns correct distance; match < 15km returns city, match > 15km returns null | unit | same file | ❌ Wave 0 |
| REGION-03 (overrides) | Override map applied when name and proximity both fail | unit | same file | ❌ Wave 0 |
| REGION-03 (script run) | Full script downloads, decompresses, and writes `etgRegionId` to matched Cities/Countries | manual | `pnpm --filter cms tsx src/integrations/etg/scripts/map-regions.ts` | ❌ Wave 0 (script) |

**Note on testability:** The script entry point (`map-regions.ts`) is not unit-tested (it calls `getPayload()` and live ETG API). Extract the pure matching logic (name index build, haversine, override lookup) into standalone functions that CAN be unit-tested. The script itself is integration-verified by manual execution.

### Sampling Rate
- **Per task commit:** `pnpm --filter cms test:int -- tests/unit/etg/region-mapping.spec.ts`
- **Per wave merge:** `pnpm --filter cms test:int`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `cms/tests/unit/etg/region-mapping.spec.ts` — unit tests for `matchByName`, `haversineKm`, `applyOverrides`
- [ ] `fzstd` installed: `pnpm --filter cms add fzstd`
- [ ] `map-regions` script entry in `cms/package.json` scripts (optional but consistent with existing patterns)

---

## Script Plan Summary

The implementation naturally breaks into **2 plans**:

**Plan 1 — Wave 0: Setup + unit test stubs**
- Install `fzstd` dependency
- Add `map-regions` script entry to `cms/package.json`
- Create `cms/tests/unit/etg/region-mapping.spec.ts` with failing stubs for:
  - `haversineKm()` function
  - `matchByName()` function
  - `applyOverrides()` function

**Plan 2 — Wave 1: Full implementation**
- Create `cms/src/integrations/etg/scripts/map-regions.ts`
- Implement dump download + fzstd decompression
- Implement three-step matching waterfall
- Implement `payload.update()` writes
- Implement unmatched JSONL output
- Optionally: create `region-overrides.json` example/template

---

## Sources

### Primary (HIGH confidence)
- Project codebase: `cms/src/integrations/etg/core/http-client.ts` — auth header pattern
- Project codebase: `cms/src/scripts/migrate-airport-relations.ts` — canonical script pattern
- Project codebase: `cms/src/collections/Cities/config.ts` — `coordinates.lon` field (not lng)
- Project codebase: `cms/src/collections/Countries/config.ts` — no coordinates field on countries
- `.planning/STATE.md` — `[03-02]` collapsible stores at root; fzstd decision; `coordinates.lat/lon`
- `.planning/phases/04-region-mapping/04-CONTEXT.md` — all locked decisions
- fzstd README (https://github.com/101arrowz/fzstd) — API: `decompress(Uint8Array)`, streaming `Decompress` class

### Secondary (MEDIUM confidence)
- npm registry: `fzstd` latest version = `0.1.1` (verified via `npm show fzstd version`)
- fzstd README: streaming API for large payloads; one-shot for small/medium payloads
- ETG API pattern: `POST /api/b2b/v3/region/dump/` inferred from test-connection.ts which uses `/api/b2b/v3/hotel/info/dump/info/`

### Tertiary (LOW confidence)
- ETG region dump response schema (field names: `id`, `name`, `type`, `latitude`, `longitude`) — inferred from ETG hotel dump patterns and general ETG API conventions; NOT verified against live API or official docs

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all libraries confirmed present or have exact npm version; fzstd usage pattern from official README
- Architecture: HIGH — script pattern directly copied from existing `migrate-airport-relations.ts`; field paths confirmed from collection configs and STATE.md
- Pitfalls: HIGH — three of six pitfalls are confirmed from STATE.md decisions ([03-02], coordinates.lon, EtgHttpClient binary limitation); two are deduced from code structure
- ETG dump schema: LOW — field names not verified against live API

**Research date:** 2026-03-08  
**Valid until:** 2026-04-08 (stable libraries; ETG API schema may change)
