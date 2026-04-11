# Requirements: RAMIS — Hotel Integration (ETG Affiliate API)

**Defined:** 2026-03-08
**Core Value:** Users can search hotels in any city with dates and guests, view hotel details with live rates, and click through to Ostrovok/ETG to book — all served through a fast, cached CMS API with locale-aware content delivery.

## v1 Requirements

### ETG Integration Layer

- [x] **ETG-01**: `EtgHttpClient` exists — sends POST JSON requests with HTTP Basic Auth (`KEY_ID:API_KEY`), configurable timeout (default 120s for SERP), retries disabled for SERP endpoint
- [x] **ETG-02**: ETG config module reads `ETG_KEY_ID`, `ETG_API_KEY`, `ETG_BASE_URL` (default: `https://api-sandbox.worldota.net`), and `ETG_MARKER` from env vars
- [ ] **ETG-03**: `HotelProvider` implements hotel SERP search (`POST /api/b2b/v3/search/serp/region/`) with Redis L1 cache (TTL: 15 min, no MongoDB L2)
- [ ] **ETG-04**: `HotelProvider` implements hotel page fetch (`POST /api/b2b/v3/hotel/page/`) with Redis L1 cache (TTL: 10 min, no MongoDB L2)
- [ ] **ETG-05**: ETG SERP response transformer converts raw API response to normalized `HotelSearchResult[]` TypeScript type
- [ ] **ETG-06**: ETG hotel page response transformer converts raw API response to normalized `HotelPageResult` TypeScript type

### Region Mapping

- [ ] **REGION-01**: `etgRegionId` field (number, indexed) added to `Cities` Payload collection via migration
- [ ] **REGION-02**: `etgRegionId` field (number, indexed) added to `Countries` Payload collection via migration
- [ ] **REGION-03**: Region dump script downloads ETG regions dump (Zstd → NDJSON), matches ETG regions to existing `Cities` and `Countries` by name + coordinate proximity (haversine < 15km), and populates `etgRegionId` on matched records; unmatched are logged for manual curation

### Hotel Data (Static)

- [ ] **DATA-01**: `Hotels` Payload collection exists with fields: `etgHotelId` (string, unique index), `name` (localized by Payload locales), `starRating` (number), `regionId` (number, indexed), `countryCode` (string, indexed), `coordinates` (lat/lng), `photos` (array of URLs), `amenities` (array of strings), `isClosed` (boolean, indexed)
- [ ] **DATA-02**: Full hotel dump import script streams ETG hotel dump (Zstd-compressed NDJSON via `fzstd`) and bulk-upserts records into MongoDB via `bulkWrite` (not Payload ORM) in batches of 500; reports progress and handles partial failures
- [ ] **DATA-03**: Daily incremental dump update script applies ETG incremental dump (same streaming approach), upserts changed hotels, sets `isClosed: true` on hotels marked as deleted
- [ ] **DATA-04**: Incremental dump script is schedulable via cron (accepts date argument for missed-run recovery) and logs completion with counts (added, updated, closed)

### CMS API Routes

- [ ] **API-01**: CMS route `GET /api/v1/hotels/search` accepts `cityCode`, `checkin`, `checkout`, `adults`, `children` (optional), `currency`, `locale`, `residency`; resolves `etgRegionId` from `Cities` collection; calls SERP via `HotelProvider`; enriches results with static hotel data from `Hotels` collection; returns `{ success, meta, data: { hotels, total, currency } }`
- [ ] **API-02**: CMS route `GET /api/v1/hotels/[hid]/page` accepts `checkin`, `checkout`, `adults`, `children` (optional), `currency`, `locale`, `residency`; fetches ETG hotel page and `Hotels` collection record in parallel; merges live rates with static data; returns `{ success, meta, data: { hotel, rates, affiliateUrl } }`
- [ ] **API-03**: Hotel search enrichment resolves hotel names, stars, and primary photo for each result hid via bulk `payload.find()` from `Hotels` collection; results without a match in `Hotels` collection are still returned (rates data intact, static fields null)
- [ ] **API-04**: Affiliate redirect link builder constructs Ostrovok/ETG deep-link URL with `marker`, `checkin`, `checkout`, `adults`, `children`, and `hid` parameters

### Localization & Locale Contract

- [ ] **LOC-01**: Backend source of truth for supported locales is Payload CMS localization config; ETG modules/scripts/routes must not hardcode locale lists
- [ ] **LOC-02**: Full and incremental dump import scripts support both modes: import all configured Payload locales, or import a single locale explicitly selected by admin (`--locale`)
- [ ] **LOC-03**: Import/seed pipeline persists localized fields under the correct locale key and does not overwrite other locale values when running single-locale imports
- [ ] **LOC-04**: Hotel API routes accept `locale` from frontend, validate it against Payload localization config, apply default locale fallback, and return localized data for requested locale

### Tests

- [ ] **TEST-01**: Unit tests for ETG SERP transformer — validates normalized output shape, handles empty results (`hotels_not_found` → empty array), handles missing optional fields
- [ ] **TEST-02**: Unit tests for ETG hotel page transformer — validates rate structure, handles `sold_out`, handles non-included taxes
- [ ] **TEST-03**: Integration tests for `/api/v1/hotels/search` — 400 when required params missing, 200 with correct `success/meta/data` contract, cache headers present, enrichment applied
- [ ] **TEST-04**: Integration tests for `/api/v1/hotels/[hid]/page` — 404 when `hid` not found, 200 with merged static + live data, cache headers present

### Frontend

- [ ] **FRONT-01**: Hotel search page (`/hotels`) renders search form (city input using existing `Cities` collection for autocomplete, check-in/out date picker, adults/children selector) and SERP results list (hotel card: name, stars, primary photo, price, affiliate CTA button)
- [ ] **FRONT-02**: Hotel detail page (`/hotels/[hid]`) renders hotel static info (name, stars, photo gallery, description, amenities) and live rate options (room type, board basis, price, book button → affiliate redirect)

## v2 Requirements

### Enhanced Search

- **SRCH-01**: Price calendar (cheapest rate per day for a given hotel and month)
- **SRCH-02**: Hotel search by map (geographic bounding box query)
- **SRCH-03**: Real-time ETG suggest/autocomplete for destination input
- **SRCH-04**: Filter by star rating, price range, amenities on SERP page

### Hotel Data Enrichment

- **DATA-05**: Hotel reviews import from ETG reviews dump
- **DATA-06**: Points of interest (POI) import from ETG POI dump
- **DATA-07**: Hotel description translated to English via ETG dump

### User Features

- **USR-01**: Hotel wishlist (save hotels for later)
- **USR-02**: Recently viewed hotels (client-side, localStorage)
- **USR-03**: Price alert for a specific hotel and dates

### Performance

- **PERF-01**: Redis key redesign for SERP cache (store only hid list, re-fetch static from MongoDB on hit) to reduce Redis memory footprint on popular cities
- **PERF-02**: CDN caching for hotel photos (proxy via CMS instead of direct ETG photo URLs)

## Out of Scope

| Feature | Reason |
|---------|--------|
| In-house booking flow (prebook, card tokenization, booking process) | Affiliate redirect model. ETG booking API requires PCI compliance, webhooks, credit card tokenization — out of scope for v1 |
| ETG booking / post-booking / documents API | Not needed for affiliate model |
| Real-time availability check before redirect | ETG rates expire in minutes — redirect to Ostrovok for final availability check is the correct affiliate pattern |
| Multiple booking providers (Booking.com, Expedia) | ETG/Ostrovok only for v1 |
| Hotel reviews scraping | Must use ETG reviews dump (v2) or a licensed reviews source |
| Custom hotel page URLs (SEO slugs from hotel name) | Static Hotels collection has no slug; v1 uses `/hotels/[hid]` with numeric hid; SEO-friendly slugs deferred to v2 |
| Mobile app | Web-first |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| ETG-01 | Phase 1 | Complete |
| ETG-02 | Phase 1 | Complete |
| ETG-03 | Phase 2 | Pending |
| ETG-04 | Phase 2 | Pending |
| ETG-05 | Phase 2 | Pending |
| ETG-06 | Phase 2 | Pending |
| REGION-01 | Phase 3 | Pending |
| REGION-02 | Phase 3 | Pending |
| REGION-03 | Phase 4 | Pending |
| DATA-01 | Phase 3 | Pending |
| DATA-02 | Phase 5 | Pending |
| DATA-03 | Phase 6 | Pending |
| DATA-04 | Phase 6 | Pending |
| API-01 | Phase 7 | Pending |
| API-02 | Phase 8 | Pending |
| API-03 | Phase 7 | Pending |
| API-04 | Phase 8 | Pending |
| LOC-01 | Phase 2 | Pending |
| LOC-02 | Phase 5, 6 | Pending |
| LOC-03 | Phase 5, 6 | Pending |
| LOC-04 | Phase 8, 9 | Pending |
| TEST-01 | Phase 2 | Pending |
| TEST-02 | Phase 2 | Pending |
| TEST-03 | Phase 7 | Pending |
| TEST-04 | Phase 8 | Pending |
| FRONT-01 | Phase 9 | Pending |
| FRONT-02 | Phase 10 | Pending |

**Coverage:**
- v1 requirements: 27 total
- Mapped to phases: 27 mapped ✓
- Unmapped: 0

---
*Requirements defined: 2026-03-08*
*Last updated: 2026-04-11 (localization contract clarified)*
