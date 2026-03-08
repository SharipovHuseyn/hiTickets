# Phase 3: Payload Collection Schema - Research

**Researched:** 2026-03-08
**Domain:** Payload CMS 3.x collection config — field definitions, access control, admin UI grouping
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Admin sidebar structure**
- Hotels collection goes in a new **"Отели"** admin sidebar group (separate from "Страницы" where HotelsPage and HotelsHotelDetailsPage globals live)
- `etgRegionId` on Cities and Countries goes in a new collapsible **"ETG"** field group (`admin.initCollapsed: true`, label "ETG") — keeps existing admin UI clean

**etgRegionId field (Cities + Countries)**
- Type: `number` field
- `index: true` — must be queryable via `payload.find({ where: { etgRegionId: { equals: N } } })`
- Not required — many cities/countries won't have ETG IDs until Phase 4 runs
- Placed inside a new collapsible "ETG" group in admin (does not appear in the main field list)

**Hotels collection — access control**
- **Read-only for ALL users** (admins and non-admins alike) — no create/edit/delete in admin UI
- Populated exclusively by dump scripts (Phase 5) — human edits would be overwritten on next dump run

**Hotels collection — name field**
- `localized: true`
- When no Russian translation exists in the ETG dump, the English name is stored in both `ru` and `en` locales
- Payload's existing `fallback: true` (defaultLocale: 'ru') handles "locale not in dump → return ru" automatically — no custom logic needed

**Hotels collection — photos field**
- Type: `json` field
- Storage format: **full `{url, tmpl}` objects** from the ETG dump, as-is:
  ```json
  [{ "url": "https://cdn.ostrovok.ru/t/x240/photo.jpg", "tmpl": "https://cdn.ostrovok.ru/t/{size}/photo.jpg" }]
  ```
- `tmpl` preserves the ability to request different image sizes on the frontend
- NOT localized — photo URLs are locale-independent

**Hotels collection — amenities field**
- Type: `json` field
- Storage format: **grouped objects as-is** from the ETG dump:
  ```json
  [{ "name": "General", "amenities": ["WiFi", "Parking"] }, { "name": "Room", "amenities": ["TV", "Safe"] }]
  ```
- `localized: true` — each locale gets its own grouped array from the language-specific dump (amenity names differ per language)

**Hotels collection — description field**
- Type: `json` field (field added — was absent from REQUIREMENTS.md but present in ETG dump)
- Storage format: **structured paragraphs as-is** from the ETG dump:
  ```json
  [{ "title": "About", "paragraphs": ["Great hotel..."] }, { "title": "Location", "paragraphs": ["Near the center..."] }]
  ```
- `localized: true` — ETG dump is downloaded per language

**Hotels collection — starRating field**
- Type: `number` field
- Store as **float** (e.g. `3.5`, `4.0`) — no rounding to integer
- NOT localized

**Hotels collection — other fields**
- `etgHotelId`: `number`, unique index — primary ETG identifier
- `regionId`: `number` — ETG region ID for the hotel's city (populated from dump, not from Cities collection FK)
- `countryCode`: `text` — ISO 2-letter country code (e.g. "RU", "TR")
- `coordinates`: JSON field storing `{ lat: number, lng: number }`
- `isClosed`: `checkbox` (boolean), default `false` — set to `true` by incremental dump when hotel is removed

**Dump script locale mechanism**
- Scripts will accept an explicit `--language` flag: `tsx dump-hotels.ts --language en`
- Each locale requires a separate script run
- When a new locale is added to Payload, an operator must manually run the dump script for that locale
- This behavior must be clearly documented in admin docs (out of scope for this phase — note for Phase 5)

### Claude's Discretion
- Exact Payload field ordering within the Hotels collection
- Whether `coordinates` is a named group with two number subfields or a single `json` field
- Label/description text for individual fields in the admin UI

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope. All ETG-related fields on Cities/Countries and the full Hotels collection schema are in scope for Phase 3.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| REGION-01 | `etgRegionId` field (number, indexed) added to `Cities` Payload collection | ETG group pattern in `config.ts`, `index: true` on number field, collapsible group |
| REGION-02 | `etgRegionId` field (number, indexed) added to `Countries` Payload collection | Same pattern as REGION-01; Countries config already verified |
| DATA-01 | `Hotels` Payload collection with all required fields: `etgHotelId` (unique), `name` (ru/en), `starRating`, `regionId`, `countryCode`, `coordinates`, `photos`, `amenities`, `isClosed` | New collection file; access control pattern; admin sidebar group |
</phase_requirements>

---

## Summary

Phase 3 is a **pure schema phase** — no data is loaded, no scripts are run. The deliverables are three TypeScript collection config changes: two field additions (Cities + Countries) and one new collection (Hotels), plus registering the Hotels collection in `payload.config.ts`.

All decisions are locked. The existing codebase provides clear, copy-paste-ready patterns for every construct needed: `group` fields with `admin.initCollapsed`, `index: true` on number fields, `localized: true` on text/json fields, read-only access control (`() => false`), and admin sidebar groups via `admin.group`. No new npm packages are required.

The only discretionary choice is how to model `coordinates` — the research recommends a `group` field (two number subfields: `lat`, `lng`) to match the identical pattern already used in Cities and Airports, which makes Phase 4's haversine proximity matching straightforward.

**Primary recommendation:** Add `etgRegionId` inside a collapsible ETG group to Cities and Countries; create Hotels collection at `cms/src/collections/Hotels/config.ts` with `admin.group: 'Отели'` and `access: { create: () => false, update: () => false, delete: () => false }`.

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `payload` | 3.74.0 | Collection config type definitions and runtime | Already installed; `CollectionConfig` type covers all field types needed |
| TypeScript | 5.9.3 | Static typing for collection configs | Already in project; ESM module format (`"type": "module"`) |

### No New Packages Required
All field types used in this phase (`number`, `text`, `checkbox`, `json`, `group`) are built into Payload 3.x. No additional npm packages are needed.

---

## Architecture Patterns

### Recommended File Structure
```
cms/src/collections/
├── Cities/
│   └── config.ts          # ADD etgRegionId inside new ETG group (end of fields array)
├── Countries/
│   └── config.ts          # ADD etgRegionId inside new ETG group (end of fields array)
└── Hotels/
    └── config.ts          # NEW file — Hotels collection
cms/src/
└── payload.config.ts      # ADD Hotels import + registration in collections[]
```

### Pattern 1: Collapsible ETG Group Field
**What:** Wrap `etgRegionId` in a `group` field with `admin.initCollapsed: true` so it doesn't clutter the day-to-day admin UI.
**When to use:** Any time ETG-sourced metadata is added to an existing collection.

```typescript
// Source: inferred from Cities/config.ts group pattern (coordinates, statistics, cases groups)
{
  type: 'group',
  name: 'etg',
  label: 'ETG',
  admin: {
    initCollapsed: true,
    description: 'Данные интеграции с ETG / Ostrovok',
  },
  fields: [
    {
      name: 'etgRegionId',
      type: 'number',
      label: 'ETG Region ID',
      index: true,
      admin: {
        description: 'ETG region ID used to match this city to the Ostrovok hotel search API',
        readOnly: false,
      },
    },
  ],
},
```

**Important:** `index: true` at the top-level field creates the MongoDB index. When the field is nested inside a `group`, Payload creates the index on the MongoDB path `etg.etgRegionId`. Phase 4 must query via `where: { 'etg.etgRegionId': { equals: N } }` — **or** alternatively, put `etgRegionId` directly at the top level of `fields[]` (not nested in a group) and use the `admin.group` pattern (see Pattern 2 below).

> **Resolution:** Context.md says "Placed inside a new collapsible 'ETG' group in admin (does not appear in the main field list)." The safest implementation that preserves `payload.find({ where: { etgRegionId: { equals: N } } })` syntax (exactly as CONTEXT.md specifies) is to place `etgRegionId` as a **top-level field with a custom admin group label**, not nested inside a Payload `group` field type. See Pattern 2.

### Pattern 2: Top-Level Field with Admin Collapsible Row (RECOMMENDED for etgRegionId)
**What:** Add `etgRegionId` as a direct field in `fields[]` but inside a UI-only collapsible section via Payload's `collapsible` layout field.
**When to use:** When field must be queryable as `etgRegionId` (not `etg.etgRegionId`) AND hidden in a collapsed group in the admin.

```typescript
// Source: Payload 3.x docs — collapsible field type
{
  type: 'collapsible',
  label: 'ETG',
  admin: {
    initCollapsed: true,
  },
  fields: [
    {
      name: 'etgRegionId',
      type: 'number',
      label: 'ETG Region ID',
      index: true,
      admin: {
        description: 'Идентификатор региона ETG/Ostrovok для поиска отелей',
      },
    },
  ],
},
```

**Key insight:** Payload's `collapsible` field type is a **UI-only wrapper** — fields inside it are stored at the document root level, not nested. So `etgRegionId` is queryable as `where: { etgRegionId: { equals: N } }` exactly as Context.md requires.

### Pattern 3: Read-Only Collection Access Control
**What:** Set all write operations to `() => false` on a collection that is populated only by scripts.
**When to use:** Any dump-populated collection where human editing would be overwritten.

```typescript
// Source: Payload 3.x CollectionConfig type — access property
access: {
  read: () => true,
  create: () => false,
  update: () => false,
  delete: () => false,
},
```

### Pattern 4: Admin Sidebar Group
**What:** Group collections under a named section in the Payload admin sidebar.
**When to use:** Organizing collections by domain.

```typescript
// Source: cms/src/collections/HotelsPage/config.ts (group: 'Страницы')
admin: {
  group: 'Отели',
  useAsTitle: 'name',
  description: 'Данные об отелях, импортированные из ETG/Ostrovok',
},
```

### Pattern 5: Localized JSON Field
**What:** Payload `json` field with `localized: true` — each locale stores its own JSON value.
**When to use:** amenities and description fields where content differs per ETG language dump.

```typescript
{
  name: 'amenities',
  type: 'json',
  label: 'Удобства',
  localized: true,
},
{
  name: 'description',
  type: 'json',
  label: 'Описание',
  localized: true,
},
```

### Pattern 6: Coordinates — Group Field (RECOMMENDED choice for discretionary decision)
**What:** Use Payload `group` with two `number` subfields (`lat`, `lng`) matching existing Cities/Airports pattern.
**Why not JSON:** Groups give typed subfields, UI number inputs, and direct MongoDB field paths (`coordinates.lat`, `coordinates.lng`) for Phase 4's haversine calculation. JSON field would store an opaque blob.

```typescript
// Source: Cities/config.ts coordinates group (lines 98-119), Airports/config.ts (lines 181-201)
{
  name: 'coordinates',
  type: 'group',
  label: 'Координаты',
  fields: [
    {
      name: 'lat',
      type: 'number',
      label: 'Широта',
      admin: { step: 0.000001 },
    },
    {
      name: 'lng',
      type: 'number',
      label: 'Долгота',
      admin: { step: 0.000001 },
    },
  ],
},
```

> Note: Cities/Airports use `lon` for longitude; Hotels dump uses `lng`. Use `lng` here to match ETG dump field names and avoid a mapping step in Phase 5.

### Anti-Patterns to Avoid
- **Nesting `etgRegionId` inside a Payload `group` field:** Fields in a `group` are stored as `group.fieldName` in MongoDB. Phase 4 queries `where: { etgRegionId: { equals: N } }` — this would fail silently. Use `collapsible` (UI-only wrapper) instead.
- **Adding `required: true` to Hotels fields:** Phase 5 dump script uses MongoDB `bulkWrite` which bypasses Payload validation. Payload-level `required` would only affect admin UI anyway, but it's misleading.
- **Adding Hotels to the SEO plugin:** Hotels have no SEO page (v1 uses `/hotels/[hid]` with numeric hid, no slug). Don't add `hotels` to the `seoPlugin` collections array.
- **Using `admin.readOnly: true` instead of `access: { update: () => false }`:** `readOnly` only hides the edit button in UI; `access` enforces it at API level too. Always use access control for dump-populated collections.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Locale fallback for hotel names | Custom fallback resolver | Payload's built-in `fallback: true` in localization config | Already configured in `payload.config.ts` — `defaultLocale: 'ru'`, `fallback: true`. Works automatically for any `localized: true` field |
| Collection admin grouping | Custom sidebar component | `admin.group: 'Отели'` on CollectionConfig | Native Payload feature |
| MongoDB indexing | Manual MongoDB migration | `index: true` on field config | Payload auto-creates indexes on startup |
| Unique constraint on etgHotelId | Custom uniqueness validator | `unique: true` on field config | Payload creates a MongoDB unique index |

**Key insight:** Payload 3.x manages MongoDB indexes automatically from field config — no manual `db.collection.createIndex()` calls needed.

---

## Common Pitfalls

### Pitfall 1: `group` vs `collapsible` for ETG field wrapper
**What goes wrong:** Using Payload's `group` field type to wrap `etgRegionId` stores the field as `etg.etgRegionId` in MongoDB. Phase 4 queries `where: { etgRegionId: { equals: N } }` — the query returns no results.
**Why it happens:** `group` is both a UI wrapper AND a MongoDB nesting mechanism. `collapsible` is UI-only — fields inside are still stored at the document root.
**How to avoid:** Use `type: 'collapsible'` for the ETG section wrapper. Fields inside remain top-level in MongoDB.
**Warning signs:** Phase 4 tests fail with "no cities found for ETG region".

### Pitfall 2: Forgetting to register Hotels in payload.config.ts
**What goes wrong:** Collection file exists but Payload doesn't know about it — admin shows no Hotels collection, TypeScript types aren't generated.
**Why it happens:** Payload requires explicit registration in `collections[]` array.
**How to avoid:** Add `import { Hotels } from './collections/Hotels/config'` and add `Hotels` to the `collections` array in `payload.config.ts`.
**Warning signs:** Admin sidebar shows no "Отели" group; `payload generate:types` doesn't include Hotels type.

### Pitfall 3: `etgHotelId` typed as `number` but REQUIREMENTS.md says `string`
**What goes wrong:** REQUIREMENTS.md DATA-01 says `etgHotelId (string, unique index)` but CONTEXT.md decisions say `number`. The CONTEXT.md decision overrides REQUIREMENTS.md — ETG hotel IDs are numeric integers.
**Why it happens:** Requirements were written before ETG dump format was examined.
**How to avoid:** Use `type: 'number'` for `etgHotelId` per CONTEXT.md. REQUIREMENTS.md will be updated in a later pass.
**Warning signs:** Phase 5 dump script fails type checks when trying to assign `number` to `string` field.

### Pitfall 4: Missing `index: true` on `countryCode` and `regionId`
**What goes wrong:** Phase 7 API route filters hotels by `countryCode`; Phase 5 dump queries by `regionId`. Without indexes, these queries do full collection scans on potentially millions of hotel records.
**Why it happens:** REQUIREMENTS.md DATA-01 mentions indexes for `regionId` and `countryCode` but CONTEXT.md decisions only explicitly mention `etgHotelId` unique index. Easy to overlook.
**How to avoid:** Add `index: true` to `regionId` and `countryCode` fields.
**Warning signs:** Slow hotel search queries in Phase 7; MongoDB profiler shows COLLSCAN on hotels.

### Pitfall 5: `isClosed` as `text` instead of `checkbox`
**What goes wrong:** Payload `checkbox` maps to MongoDB boolean (`true`/`false`). If stored as text `"true"`/`"false"`, Phase 7 filter `where: { isClosed: { equals: false } }` won't match properly.
**Why it happens:** Confusion between Payload field types.
**How to avoid:** Use `type: 'checkbox'` with `defaultValue: false`.

---

## Code Examples

Verified patterns from existing codebase:

### Hotels collection — full config skeleton
```typescript
// cms/src/collections/Hotels/config.ts
import type { CollectionConfig } from 'payload'

export const Hotels: CollectionConfig = {
  slug: 'hotels',
  admin: {
    group: 'Отели',
    useAsTitle: 'name',
    description: 'Данные об отелях из ETG/Ostrovok. Только для просмотра — данные загружаются скриптами.',
  },
  access: {
    read: () => true,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    {
      name: 'etgHotelId',
      type: 'number',
      label: 'ETG Hotel ID',
      unique: true,
      index: true,
      admin: {
        description: 'Уникальный идентификатор отеля в системе ETG/Ostrovok',
      },
    },
    {
      name: 'name',
      type: 'text',
      label: 'Название отеля',
      localized: true,
      admin: {
        description: 'Если перевод на русский отсутствует в дампе ETG, сохраняется английское название',
      },
    },
    {
      name: 'starRating',
      type: 'number',
      label: 'Звёзды',
      admin: {
        description: 'Рейтинг звёзд (float). Например: 3.5, 4.0',
        step: 0.5,
      },
    },
    {
      name: 'regionId',
      type: 'number',
      label: 'ETG Region ID',
      index: true,
      admin: {
        description: 'ETG region ID города, в котором находится отель',
      },
    },
    {
      name: 'countryCode',
      type: 'text',
      label: 'Код страны',
      index: true,
      admin: {
        description: 'ISO 2-буквенный код страны. Например: RU, TR',
      },
    },
    {
      name: 'coordinates',
      type: 'group',
      label: 'Координаты',
      fields: [
        {
          name: 'lat',
          type: 'number',
          label: 'Широта',
          admin: { step: 0.000001 },
        },
        {
          name: 'lng',
          type: 'number',
          label: 'Долгота',
          admin: { step: 0.000001 },
        },
      ],
    },
    {
      name: 'photos',
      type: 'json',
      label: 'Фотографии',
      admin: {
        description: 'Массив объектов { url, tmpl } из дампа ETG. tmpl используется для запроса фото разных размеров.',
      },
    },
    {
      name: 'amenities',
      type: 'json',
      label: 'Удобства',
      localized: true,
      admin: {
        description: 'Сгруппированные удобства из дампа ETG. Локализованы: каждый язык получает свой массив.',
      },
    },
    {
      name: 'description',
      type: 'json',
      label: 'Описание',
      localized: true,
      admin: {
        description: 'Структурированное описание из дампа ETG. Локализовано.',
      },
    },
    {
      name: 'isClosed',
      type: 'checkbox',
      label: 'Закрыт',
      defaultValue: false,
      index: true,
      admin: {
        description: 'true = отель удалён из инкрементального дампа ETG',
      },
    },
  ],
}
```

### etgRegionId addition to Cities/Countries — collapsible wrapper
```typescript
// Append to fields[] in Cities/config.ts and Countries/config.ts
{
  type: 'collapsible',
  label: 'ETG',
  admin: {
    initCollapsed: true,
  },
  fields: [
    {
      name: 'etgRegionId',
      type: 'number',
      label: 'ETG Region ID',
      index: true,
      admin: {
        description: 'Идентификатор региона в ETG/Ostrovok. Заполняется скриптом сопоставления регионов (Phase 4).',
      },
    },
  ],
},
```

### payload.config.ts registration
```typescript
// Add import at top:
import { Hotels } from './collections/Hotels/config'

// Add Hotels to collections array:
collections: [
  Users, Media, DirectionCategories, DirectionSlides,
  BlogCategories, BlogArticles, Cities, Countries, Airports,
  Airlines, FlightsRoutePages, TravelpayoutsCache,
  Hotels,  // <-- add here
],
```

---

## State of the Art

| Old Approach | Current Approach | Notes |
|--------------|------------------|-------|
| Payload 2.x `Group` as only way to nest UI | Payload 3.x `collapsible` for UI-only grouping | `collapsible` doesn't change MongoDB paths; `group` does |
| Manual MongoDB `createIndex()` | `index: true` on field config | Payload 3.x manages indexes automatically |
| JSON fields without localization | Payload 3.x supports `localized: true` on `json` type | Enables per-locale amenities/description |

---

## Open Questions

1. **`collapsible` field type behavior in Payload 3.74.0**
   - What we know: Payload 3.x docs describe `collapsible` as a UI-only grouping mechanism
   - What's unclear: Whether `index: true` on a field nested inside `collapsible` works identically to a top-level indexed field in 3.74.0 specifically
   - Recommendation: Verify by checking `payload-types.ts` output after generation — if `etgRegionId` appears at the top level of the `City` type (not nested under `etg`), the `collapsible` approach is confirmed correct. If it appears nested, use a top-level field with an `admin.condition` or just add it directly to `fields[]` without any wrapper.

2. **`isClosed` index necessity for Phase 3**
   - What we know: Phase 7 may filter `where: { isClosed: { equals: false } }` in hotel search
   - What's unclear: Whether the index is needed now (Phase 3) or can be added in Phase 7
   - Recommendation: Add `index: true` to `isClosed` now — zero cost and prevents a schema migration later.

---

## Validation Architecture

> `nyquist_validation: true` — section included.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 4.0.18 |
| Config file | `cms/vitest.config.mts` |
| Quick run command | `pnpm run test:int` (from `cms/`) |
| Full suite command | `pnpm run test:int && pnpm run test:e2e` (from `cms/`) |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| REGION-01 | `etgRegionId` field exists on Cities collection, is a number, has index | unit (schema shape) | `vitest run tests/unit/collections/cities.spec.ts` | ❌ Wave 0 |
| REGION-02 | `etgRegionId` field exists on Countries collection, is a number, has index | unit (schema shape) | `vitest run tests/unit/collections/countries.spec.ts` | ❌ Wave 0 |
| DATA-01 | Hotels collection has all required fields with correct types and indexes | unit (schema shape) | `vitest run tests/unit/collections/hotels.spec.ts` | ❌ Wave 0 |

**Note on test strategy:** These are pure schema tests — no database connection needed. The tests import the collection config TypeScript objects and assert on field shapes (`type`, `index`, `unique`, `localized`, `defaultValue`). This is fast, deterministic, and runs without any running Payload instance.

### Wave 0 Gaps
- [ ] `tests/unit/collections/cities.spec.ts` — asserts Cities config has `etgRegionId: number, index: true` inside ETG group wrapper
- [ ] `tests/unit/collections/countries.spec.ts` — asserts Countries config has `etgRegionId: number, index: true` inside ETG group wrapper
- [ ] `tests/unit/collections/hotels.spec.ts` — asserts Hotels collection config shape: all required fields present with correct `type`, `index`, `unique`, `localized`, and `defaultValue` values

---

## Sources

### Primary (HIGH confidence)
- Existing codebase: `cms/src/collections/Cities/config.ts` — field group pattern, `index: true` on number, localized text
- Existing codebase: `cms/src/collections/Countries/config.ts` — same patterns
- Existing codebase: `cms/src/collections/Airports/config.ts` — coordinates group with lat/lon subfields
- Existing codebase: `cms/src/collections/HotelsPage/config.ts` — `admin.group: 'Страницы'` pattern
- Existing codebase: `cms/src/payload.config.ts` — localization config (`defaultLocale: 'ru'`, `fallback: true`, locales `['ru', 'en']`), collections registration
- Existing codebase: `cms/package.json` — Payload version 3.74.0 confirmed

### Secondary (MEDIUM confidence)
- Payload 3.x CollectionConfig TypeScript type — `access`, `admin.group`, `collapsible` field type inferred from existing usage patterns in codebase

### Tertiary (LOW confidence)
- `collapsible` field MongoDB path behavior in Payload 3.74.0 — inferred from Payload docs description as "UI-only"; recommend verifying via `payload generate:types` output after implementation

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — existing codebase provides all patterns verbatim
- Architecture: HIGH — copy patterns directly from Cities/Countries/Airports
- Pitfalls: HIGH — `group` vs `collapsible` pitfall is concrete and testable; others are straightforward
- `collapsible` field behavior: MEDIUM — inferred from docs, needs one-line verification post-implementation

**Research date:** 2026-03-08
**Valid until:** 2026-04-08 (Payload 3.74.0 is current; no breaking changes expected in this field API)
