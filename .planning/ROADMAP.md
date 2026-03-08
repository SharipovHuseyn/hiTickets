# Roadmap: RAMIS — Hotel Integration (ETG Affiliate API)

**Milestone:** Hotel Integration
**Granularity:** fine
**Phases:** 10
**Coverage:** 23/23 requirements mapped ✓

## Phases

- [x] **Phase 1: ETG Core Setup** - HTTP client + config wired and verifiable against sandbox
- [x] **Phase 2: ETG Provider + Transformers** - HotelProvider with SERP/HP endpoints, transformers, unit tests
- [x] **Phase 3: Payload Collection Schema** - etgRegionId fields on Cities/Countries + Hotels collection schema
- [x] **Phase 4: Region Mapping** - ETG region dump script populates etgRegionId on Cities/Countries
- [x] **Phase 5: Full Hotel Dump Import** - Full hotel dump streaming import populates Hotels collection
- [x] **Phase 6: Incremental Dump + Scheduling** - Daily incremental script, cron-schedulable, missed-run recovery
- [ ] **Phase 7: Hotel Search API Route** - /api/v1/hotels/search with enrichment + integration tests
- [ ] **Phase 8: Hotel Page API Route** - /api/v1/hotels/[hid]/page with affiliate links + integration tests
- [ ] **Phase 9: Frontend Hotel Search** - SvelteKit /hotels search page with SERP results
- [ ] **Phase 10: Frontend Hotel Detail** - SvelteKit /hotels/[hid] detail page with live rates

## Phase Details

### Phase 1: ETG Core Setup
**Goal**: Developers can make authenticated requests to the ETG sandbox API from the CMS
**Depends on**: Nothing (first phase)
**Requirements**: ETG-01, ETG-02
**Success Criteria** (what must be TRUE):
  1. `EtgHttpClient` sends POST JSON with HTTP Basic Auth (KEY_ID:API_KEY) and a manual `curl`/test call against sandbox returns a non-auth-error response
  2. All four ETG env vars (`ETG_KEY_ID`, `ETG_API_KEY`, `ETG_BASE_URL`, `ETG_MARKER`) are read from environment and missing vars throw a clear startup error
  3. A developer can swap `ETG_BASE_URL` to the production URL without code changes
**Plans**: 2 plans

Plans:
- [x] 01-01-PLAN.md — ETG config module (EtgConfig type, getEtgConfig(), etgConfig singleton, unit tests)
- [x] 01-02-PLAN.md — ETG HTTP client (EtgHttpClient class, test-connection.ts script, manual sandbox verification)

### Phase 2: ETG Provider + Transformers
**Goal**: HotelProvider can fetch SERP and hotel page data from ETG, cached in Redis, returning typed results
**Depends on**: Phase 1
**Requirements**: ETG-03, ETG-04, ETG-05, ETG-06, TEST-01, TEST-02
**Success Criteria** (what must be TRUE):
  1. Calling `HotelProvider.searchSerp()` with a valid region ID returns a `HotelSearchResult[]` array with normalized fields (name, hid, stars, price, currency)
  2. Calling `HotelProvider.getHotelPage()` with a valid hid returns a `HotelPageResult` object with normalized rate options
  3. A second identical SERP call within 15 minutes hits Redis cache (no ETG request made); HP cache expires at 10 minutes
  4. Unit tests pass: SERP transformer handles `hotels_not_found` → empty array; HP transformer handles `sold_out` and non-included taxes
**Plans**: 3 plans

Plans:
- [x] 02-01-PLAN.md — Wave 0: failing test stubs (transformers.spec.ts, provider.spec.ts) + types.ts
- [x] 02-02-PLAN.md — Wave 1: implement transformers.ts (ETG-05, ETG-06, TEST-01, TEST-02)
- [x] 02-03-PLAN.md — Wave 1: implement HotelProvider + update etg/index.ts barrel (ETG-03, ETG-04)

### Phase 3: Payload Collection Schema
**Goal**: Payload CMS has the correct schema for hotel data — etgRegionId on Cities/Countries and the Hotels collection — before any data is loaded
**Depends on**: Nothing (can run parallel to Phase 1–2, but logically precedes Phase 4–5)
**Requirements**: REGION-01, REGION-02, DATA-01
**Success Criteria** (what must be TRUE):
  1. `Cities` collection has an indexed `etgRegionId` (number) field visible in Payload admin and queryable via `payload.find()`
  2. `Countries` collection has an indexed `etgRegionId` (number) field visible in Payload admin and queryable via `payload.find()`
  3. `Hotels` collection exists in Payload admin with all required fields: `etgHotelId` (unique), `name` (ru/en localized), `starRating`, `regionId`, `countryCode`, `coordinates`, `photos`, `amenities`, `isClosed`
**Plans**: 3 plans

Plans:
- [ ] 03-01-PLAN.md — Wave 0: failing schema test stubs (cities, countries, hotels spec files)
- [ ] 03-02-PLAN.md — Wave 1: add etgRegionId to Cities + Countries configs (REGION-01, REGION-02)
- [ ] 03-03-PLAN.md — Wave 1: create Hotels collection + register in payload.config.ts (DATA-01)

### Phase 4: Region Mapping
**Goal**: Every City and Country in the CMS that has a matching ETG region has its etgRegionId populated
**Depends on**: Phase 3
**Requirements**: REGION-03
**Success Criteria** (what must be TRUE):
  1. Running the region dump script downloads and decompresses the ETG regions Zstd dump without error
  2. Cities and Countries with exact name matches have `etgRegionId` populated in MongoDB after the script runs
  3. Cities/Countries matched only by coordinate proximity (haversine < 15km) are also populated, with a distinct log line per match
  4. Unmatched ETG regions are logged to stdout (or a file) for manual curation — no silent failures
**Plans**: 2 plans

Plans:
- [ ] 04-01-PLAN.md — Wave 0: install fzstd + failing unit test stubs (haversineKm, matchByName, applyOverrides)
- [ ] 04-02-PLAN.md — Wave 1: implement map-regions.ts script + make unit tests GREEN + region-overrides.json template

### Phase 5: Full Hotel Dump Import
**Goal**: The Hotels collection in MongoDB is fully populated from the ETG full hotel dump
**Depends on**: Phase 3
**Requirements**: DATA-02
**Success Criteria** (what must be TRUE):
  1. Running the full dump import script against the ETG Zstd hotel dump completes without crashing and reports total records processed
  2. Hotels are upserted via MongoDB `bulkWrite` in batches of 500 — confirmed by checking batch-size log output
  3. A hotel already in the collection is updated (not duplicated) when the script is re-run
  4. Partial batch failures are caught and logged without aborting the entire import
**Plans**: 2 plans

Plans:
- [ ] 05-01-PLAN.md — Wave 0: failing test stubs (hotel-import.spec.ts) + script skeleton + package.json entry
- [ ] 05-02-PLAN.md — Wave 1: implement pure functions (GREEN tests) + full importHotels() streaming pipeline

### Phase 6: Incremental Dump + Scheduling
**Goal**: Hotel data stays current — daily incremental dumps can be applied automatically or on-demand for missed runs
**Depends on**: Phase 5
**Requirements**: DATA-03, DATA-04
**Cron mechanism**: ofelia (`mcuadros/ofelia`) — separate container in docker-compose.yml, triggers via Docker socket + labels on cms service. ru at 02:00, en at 03:00.
**Success Criteria** (what must be TRUE):
  1. Running the incremental script with a date argument applies only that day's ETG incremental dump, upserts changed records, and sets `isClosed: true` on deleted hotels
  2. The script accepts a `--date YYYY-MM-DD` argument for missed-run recovery and processes the correct dump file
  3. Script completes with a log line showing counts: `added: N, updated: N, closed: N`
  4. The script can be invoked directly by ofelia via `docker exec` (no interactive prompts, exits with code 0 on success)
**Plans**: 2 plans

Plans:
- [x] 06-01-PLAN.md — Wave 0: failing test stubs (incremental-import.spec.ts) + package.json script entry
- [x] 06-02-PLAN.md — Wave 1: implement import-hotels-incremental.ts (pure functions GREEN + streaming pipeline)
**Goal**: The CMS exposes a working /api/v1/hotels/search endpoint that returns enriched hotel results from ETG
**Depends on**: Phase 2, Phase 4, Phase 5
**Requirements**: API-01, API-03, TEST-03
**Success Criteria** (what must be TRUE):
  1. `GET /api/v1/hotels/search?cityCode=MSK&checkin=2026-06-01&checkout=2026-06-03&adults=2` returns HTTP 200 with `{ success: true, meta: {...}, data: { hotels: [...], total: N, currency: "..." } }`
  2. Missing required params (`cityCode`, `checkin`, `checkout`, `adults`) returns HTTP 400 with a descriptive error
  3. Each hotel card in the response includes static enrichment fields (name, stars, primary photo) from the Hotels collection; hotels missing from the collection still appear with rates intact and static fields `null`
  4. Response includes cache headers (`Cache-Control: s-maxage=900`); a second identical request within 15 min is served from Redis cache
  5. Integration tests pass for 400 (missing params), 200 contract shape, and cache header presence
**Plans**: 2 plans

Plans:
- [x] 07-01-PLAN.md — Wave 1: RED integration test stubs for hotels/search (400, 200 shape, s-maxage header)
- [x] 07-02-PLAN.md — Wave 2: Implement GET /api/v1/hotels/search route (param validation, city lookup, SERP, Hotels enrichment)

### Phase 8: Hotel Page API Route
**Goal**: The CMS exposes a working /api/v1/hotels/[hid]/page endpoint that returns merged static + live rate data with an affiliate link
**Depends on**: Phase 2, Phase 5
**Requirements**: API-02, API-04, TEST-04
**Success Criteria** (what must be TRUE):
  1. `GET /api/v1/hotels/123456/page?checkin=2026-06-01&checkout=2026-06-03&adults=2` returns HTTP 200 with `{ success: true, meta: {...}, data: { hotel: {...}, rates: [...], affiliateUrl: "..." } }`
  2. A hid that doesn't exist in ETG or the Hotels collection returns HTTP 404
  3. `affiliateUrl` is a valid Ostrovok/ETG deep-link URL containing `marker`, `checkin`, `checkout`, `adults`, and `hid` query parameters
  4. Static hotel fields (name, stars, photos, amenities) and live rate data are merged in a single response — confirming parallel fetch worked
  5. Integration tests pass for 404 (missing hid), 200 merged data shape, and cache header presence
**Plans**: TBD

### Phase 9: Frontend Hotel Search
**Goal**: Users can search for hotels on the /hotels page and see a live SERP results list
**Depends on**: Phase 7
**Requirements**: FRONT-01
**Success Criteria** (what must be TRUE):
  1. Navigating to `/hotels` renders a search form with city autocomplete (populated from Cities collection), check-in/out date picker, and adults/children selector
  2. Submitting a valid search request fetches from `/api/v1/hotels/search` and renders hotel cards showing: name, star rating, primary photo, lowest rate price, and a "Book" CTA button
  3. Submitting with an empty city or invalid dates shows a visible validation error without making an API call
**Plans**: TBD

### Phase 10: Frontend Hotel Detail
**Goal**: Users can view full hotel details with live rates and click through to Ostrovok to book
**Depends on**: Phase 8, Phase 9
**Requirements**: FRONT-02
**Success Criteria** (what must be TRUE):
  1. Navigating to `/hotels/[hid]` renders the hotel's static info: name, star rating, photo gallery (swipeable/scrollable), amenities list
  2. Live rate options are displayed per room type, showing board basis, price, and a "Book" button that opens the affiliate deep-link URL in a new tab
  3. When no rates are available (sold out / no availability), the page shows a clear "No availability for these dates" message rather than a broken UI
**Plans**: TBD

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. ETG Core Setup | 2/2 | ✅ Complete | 2026-03-08 |
| 2. ETG Provider + Transformers | 3/3 | ✅ Complete | 2026-03-08 |
| 3. Payload Collection Schema | 3/3 | ✅ Complete | 2026-03-08 |
| 4. Region Mapping | 2/2 | ✅ Complete | 2026-03-08 |
| 5. Full Hotel Dump Import | 2/2 | ✅ Complete | 2026-03-08 |
| 6. Incremental Dump + Scheduling | 2/2 | ✅ Complete | 2026-03-08 |
| 7. Hotel Search API Route | 2/2 | ✅ Complete | 2026-03-09 |
| 8. Hotel Page API Route | 0/? | Not started | - |
| 9. Frontend Hotel Search | 0/? | Not started | - |
| 10. Frontend Hotel Detail | 0/? | Not started | - |
