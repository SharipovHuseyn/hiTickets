# Phase 3: Payload Collection Schema - Context

**Gathered:** 2026-03-08
**Status:** Ready for planning

<domain>
## Phase Boundary

Add `etgRegionId` field to the existing Cities and Countries collections, and create a new Hotels collection with all required schema fields. This phase is schema-only — no data is loaded. Phases 4 and 5 depend on this schema existing first.

Out of scope: region dump script (Phase 4), hotel dump import (Phase 5), any API routes or frontend.

</domain>

<decisions>
## Implementation Decisions

### Admin sidebar structure
- Hotels collection goes in a new **"Отели"** admin sidebar group (separate from "Страницы" where HotelsPage and HotelsHotelDetailsPage globals live)
- `etgRegionId` on Cities and Countries goes in a new collapsible **"ETG"** field group (`admin.initCollapsed: true`, label "ETG") — keeps existing admin UI clean

### etgRegionId field (Cities + Countries)
- Type: `number` field
- `index: true` — must be queryable via `payload.find({ where: { etgRegionId: { equals: N } } })`
- Not required — many cities/countries won't have ETG IDs until Phase 4 runs
- Placed inside a new collapsible "ETG" group in admin (does not appear in the main field list)

### Hotels collection — access control
- **Read-only for ALL users** (admins and non-admins alike) — no create/edit/delete in admin UI
- Populated exclusively by dump scripts (Phase 5) — human edits would be overwritten on next dump run

### Hotels collection — name field
- `localized: true`
- When no Russian translation exists in the ETG dump, the English name is stored in both `ru` and `en` locales
- Payload's existing `fallback: true` (defaultLocale: 'ru') handles "locale not in dump → return ru" automatically — no custom logic needed

### Hotels collection — photos field
- Type: `json` field
- Storage format: **full `{url, tmpl}` objects** from the ETG dump, as-is:
  ```json
  [{ "url": "https://cdn.ostrovok.ru/t/x240/photo.jpg", "tmpl": "https://cdn.ostrovok.ru/t/{size}/photo.jpg" }]
  ```
- `tmpl` preserves the ability to request different image sizes on the frontend
- NOT localized — photo URLs are locale-independent

### Hotels collection — amenities field
- Type: `json` field
- Storage format: **grouped objects as-is** from the ETG dump:
  ```json
  [{ "name": "General", "amenities": ["WiFi", "Parking"] }, { "name": "Room", "amenities": ["TV", "Safe"] }]
  ```
- `localized: true` — each locale gets its own grouped array from the language-specific dump (amenity names differ per language)

### Hotels collection — description field
- Type: `json` field (field added — was absent from REQUIREMENTS.md but present in ETG dump)
- Storage format: **structured paragraphs as-is** from the ETG dump:
  ```json
  [{ "title": "About", "paragraphs": ["Great hotel..."] }, { "title": "Location", "paragraphs": ["Near the center..."] }]
  ```
- `localized: true` — ETG dump is downloaded per language

### Hotels collection — starRating field
- Type: `number` field
- Store as **float** (e.g. `3.5`, `4.0`) — no rounding to integer
- NOT localized

### Hotels collection — other fields
- `etgHotelId`: `number`, unique index — primary ETG identifier
- `regionId`: `number` — ETG region ID for the hotel's city (populated from dump, not from Cities collection FK)
- `countryCode`: `text` — ISO 2-letter country code (e.g. "RU", "TR")
- `coordinates`: JSON field storing `{ lat: number, lng: number }`
- `isClosed`: `checkbox` (boolean), default `false` — set to `true` by incremental dump when hotel is removed

### Dump script locale mechanism
- Scripts will accept an explicit `--language` flag: `tsx dump-hotels.ts --language en`
- Each locale requires a separate script run — scripts are not responsible for iterating languages
- When a new locale is added to Payload, an operator must manually run the dump script for that locale
- This behavior must be clearly documented in admin docs (out of scope for this phase — note for Phase 5)

### Claude's Discretion
- Exact Payload field ordering within the Hotels collection
- Whether `coordinates` is a named group with two number subfields or a single `json` field
- Label/description text for individual fields in the admin UI

</decisions>

<specifics>
## Specific Ideas

- The "ETG" group on Cities/Countries should be collapsed by default — operators shouldn't need to see ETG IDs in day-to-day city management
- Hotels admin is intentionally read-only — the UI is for inspection only, not editing. Make this clear via field descriptions if Payload supports it.
- `photos` stores `{url, tmpl}` not just `url` — `tmpl` is needed so frontend can construct CDN URLs for different sizes (thumbnails, full-size, etc.)

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `cms/src/collections/Cities/config.ts`: field group pattern, `beforeChange` hook — copy `etgRegionId` group structure from here
- `cms/src/collections/Countries/config.ts`: same pattern — add `etgRegionId` ETG group following existing field structure
- `cms/src/collections/Airports/config.ts`: reference for hook patterns if needed
- `cms/src/payload.config.ts`: localization already set (`defaultLocale: 'ru'`, locales: `['ru', 'en']`, `fallback: true`) — Hotels fields with `localized: true` just work
- `cms/src/integrations/etg/constants.ts`: has supported ETG language list — useful reference for dump script docs

### Established Patterns
- Admin sidebar groups: defined in `payload.config.ts` under `admin.components` or collection `admin.group` — check existing pattern (HotelsPage uses `admin.group: 'Страницы'`)
- Collection access control: Payload `access` object on collection config — `create/update/delete: () => false` for read-only
- `index: true` on number fields: used in Cities `etgRegionId` — follow same pattern for Countries

### Integration Points
- Phase 4 (Region Mapping) reads `etgRegionId` from Cities/Countries — field name must be exactly `etgRegionId`
- Phase 5 (Hotel Dump Import) writes to Hotels collection via MongoDB `bulkWrite` (bypasses Payload ORM) — schema field names become MongoDB document keys
- Phase 7/8 (API routes) query Hotels collection via `payload.find()` — `etgHotelId` must have a unique index

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope. All ETG-related fields on Cities/Countries and the full Hotels collection schema are in scope for Phase 3.

</deferred>

---

*Phase: 03-payload-collection-schema*
*Context gathered: 2026-03-08*
