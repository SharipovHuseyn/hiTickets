# Roadmap: RAMIS — Hotel Integration (ETG Affiliate API)

**Milestone:** Hotel Integration
**Granularity:** fine
**Phases:** 12
**Coverage:** 43/43 requirements mapped

---

## Overview

Полная интеграция ETG (Emerging Travel Group / Worldota / Ostrovok) в RAMIS:
- **Backend (CMS):** Импорт статических данных из dumps, API endpoints для поиска и получения информации об отелях
- **Frontend:** SvelteKit страницы поиска и деталей отеля с live rates
- **Модель:** Affiliate — пользователь перенаправляется на Ostrovok для бронирования. Собственный booking flow не реализуется.

---

## Phases

- [x] **Phase 1: ETG Core Setup** - HTTP client + config (ВЫПОЛНЕНО)
- [ ] **Phase 2: Payload Collections Schema** - EtgHotels collection + расширение Cities/Countries для hotels (без новых EtgRegions/EtgCountries)
- [ ] **Phase 3: Zstd Decompression Infrastructure** - fzstd utility, streaming JSONL parser, batch processor
- [ ] **Phase 4: Region Dump Import** - Скачивание и импорт regions dump, маппинг на Cities/Countries
- [ ] **Phase 5: Full Hotel Dump Import** - Полный импорт отелей (~2M записей), bulkWrite batching
- [ ] **Phase 6: Incremental Dump + Scheduling** - Ежедневные инкрементальные обновления, cron/manual recovery
- [ ] **Phase 7: ETG Provider + Transformers** - HotelProvider с SERP/HP endpoints, Redis caching, transformers
- [ ] **Phase 8: Hotel Search API Route** - /api/v1/hotels/search с enrichment из static data
- [ ] **Phase 9: Hotel Page API Route** - /api/v1/hotels/[hid]/page с affiliate links
- [ ] **Phase 10: Frontend Hotel Service** - API client, Svelte stores, TypeScript types
- [ ] **Phase 11: Frontend Hotel Search Page** - /hotels/search wiring с live data
- [ ] **Phase 12: Frontend Hotel Detail Page** - /hotels/[slug] с gallery, rates, booking CTA

---

## Phase Details

### Phase 1: ETG Core Setup [COMPLETED]
**Goal**: Developers can make authenticated requests to the ETG sandbox API from the CMS
**Status**: COMPLETED (2026-03-08)
**Requirements**: ETG-01, ETG-02

**Completed:**
- `EtgHttpClient` class with HTTP Basic Auth
- `EtgConfig` type and `getEtgConfig()` singleton
- Environment variables: `ETG_KEY_ID`, `ETG_API_KEY`, `ETG_BASE_URL`, `ETG_MARKER`
- `test-connection.ts` script for manual verification
- Unit tests for config and HTTP client

**Files:**
- `cms/src/integrations/etg/config.ts`
- `cms/src/integrations/etg/core/http-client.ts`
- `cms/src/integrations/etg/index.ts`
- `cms/src/integrations/etg/scripts/test-connection.ts`

---

### Phase 2: Payload Collections Schema
**Goal**: CMS has EtgHotels collection + расширенные Cities/Countries для отелей
**Depends on**: Nothing (can run parallel to Phase 1)
**Requirements**: SCHEMA-01, SCHEMA-02, SCHEMA-03, SCHEMA-04, SCHEMA-05, SCHEMA-06

**Architecture Decision: Единые сущности для Cities/Countries**

> ⚠️ **Важно:** В системе уже есть коллекции `Cities` и `Countries`, используемые Travelpayouts API и frontend flights routes.
> ETG regions dump содержит свои города/страны (type: "City", "Country"), но создавать отдельные `EtgRegions`/`EtgCountries` коллекции **НЕ нужно**.
>
> **Принцип:** Расширить существующие сущности, а не плодить дубликаты.
>
> **Текущие поля Cities (для flights):**
> - `iataCode` — IATA код города (MOW, HKT, JFK)
> - `countryCode` — ISO код страны (RU, TH, US)
> - `coordinates.lat/lon` — координаты
> - `timeZone`, `cases`, `statistics`, `airports`
>
> **Текущие поля Countries (для flights):**
> - `isoCode` — ISO 3166-1 alpha-2 код (RU, US)
> - `geography.region/subregion`
> - `statistics`, `cities`, `airports`
>
> **Поля ETG regions (нужны для hotels):**
> - `id` — ETG region ID (554, 2011)
> - `iata` — совпадает с нашим iataCode
> - `country_code` — совпадает с нашим isoCode/countryCode
> - `center.latitude/longitude` — координаты
> - `hids[]` — список hotel IDs в регионе
>
> **Решение:** Добавить в Cities/Countries:
> - `etgRegionId` — ETG region ID для маппинга отелей
> - `etgHotelCount` — количество отелей (для отображения)

**Success Criteria:**
1. `EtgHotels` collection exists with all ETG contract fields: `hid` (unique index), `name` (localized by Payload locales), `address`, `latitude`, `longitude`, `kind`, `starRating`, `checkInTime`, `checkOutTime`, `amenityGroups`, `imagesExt`, `metapolicyStruct`, `etgRegionId`, `roomGroups`, `isClosed`, `lastUpdated`
2. `Cities` collection extended with hotels fields (group `hotels`):
   - `etgRegionId` (number, indexed) — for ETG API search
   - `etgHotelCount` (number) — display "N hotels in city"
3. `Countries` collection extended with hotels fields (group `hotels`):
   - `etgRegionId` (number, indexed) — for aggregations
   - `etgHotelCount` (number) — display "N hotels in country"
4. `pnpm generate:types` produces updated `payload-types.ts` with all new types
5. All collections visible in Payload Admin UI
6. Admin group "Отели" for EtgHotels, but Cities/Countries stay in "Авиабилеты"
7. `EtgReviews` collection exists with: `hid` (unique index), `reviews` (JSON), `reviewCount`, `averageRating` (indexed), `lastUpdated`
8. `EtgPoi` collection exists with: `hid` (unique index), `pois` (JSON array), `lastUpdated`
9. EtgReviews and EtgPoi visible in admin group "Отели"
10. ETG reviews stored without search indexing (no SEO, no internal search)

**Tasks:**
- [ ] 2.1: Create `EtgHotels` collection config (`cms/src/collections/EtgHotels/config.ts`)
- [ ] 2.2: Create `EtgRoomGroups` embedded block type (for `roomGroups` field)
- [ ] 2.3: Add `hotels` field group to `Cities` collection with `etgRegionId`, `etgHotelCount`
- [ ] 2.4: Add `hotels` field group to `Countries` collection with `etgRegionId`, `etgHotelCount`
- [ ] 2.5: Create MongoDB indexes for: `EtgHotels.hid`, `EtgHotels.etgRegionId`, `Cities.hotels.etgRegionId`
- [ ] 2.6: Run `pnpm generate:types` and verify types
- [ ] 2.7: Sync types to frontend (`pnpm sync-cms-types`)
- [ ] 2.8: Create `EtgReviews` collection config (`cms/src/collections/EtgReviews/config.ts`)
- [ ] 2.9: Create `EtgPoi` collection config (`cms/src/collections/EtgPoi/config.ts`)

**Estimated:** 1 day

---

### Phase 3: Zstd Decompression Infrastructure
**Goal**: Reusable utilities for downloading, decompressing Zstd dumps, and streaming JSONL parsing
**Depends on**: Phase 1
**Requirements**: INFRA-01, INFRA-02

**Success Criteria:**
1. `fzstd` package installed and working
2. `ZstdStreamDecompressor` class can decompress .zst files to readable stream
3. `JsonlStreamParser` class yields parsed JSON objects line-by-line
4. `BatchProcessor` class collects items into configurable batch sizes (default: 500)
5. Memory usage stays under 512MB during decompression of full dump (~2GB compressed)
6. Unit tests verify decompression and parsing of sample .zst file

**Tasks:**
- [ ] 3.1: Install `fzstd` package (`pnpm add fzstd`)
- [ ] 3.2: Create `ZstdDecompressor` utility (`cms/src/integrations/etg/utils/zstd-decompressor.ts`)
- [ ] 3.3: Create `JsonlParser` utility (`cms/src/integrations/etg/utils/jsonl-parser.ts`)
- [ ] 3.4: Create `BatchProcessor` utility (`cms/src/integrations/etg/utils/batch-processor.ts`)
- [ ] 3.5: Create `DumpDownloader` class (fetches URL, streams to decompressor)
- [ ] 3.6: Unit tests with small test .zst file
- [ ] 3.7: Integration test with sandbox dump (1000 records)

**Estimated:** 1 day

---

### Phase 4: Region Dump Import
**Goal**: ETG regions mapped to existing Cities/Countries (без отдельной EtgRegions коллекции)
**Depends on**: Phase 2, Phase 3
**Requirements**: REGION-01, REGION-02, REGION-03

**Architecture Note:**
> ETG regions dump содержит ~50K регионов разных типов (City, Country, Airport, Neighborhood, etc.).
> Нам не нужна отдельная коллекция — только маппинг `etgRegionId` на существующие Cities/Countries.
>
> **Matching strategy:**
> 1. Для `type: "City"` → match по `iata` (IATA код) или по `name + country_code`
> 2. Для `type: "Country"` → match по `country_code` (ISO)
> 3. Остальные типы (Airport, Neighborhood, POI) — пропускаем

**Success Criteria:**
1. Script downloads regions dump via `/api/b2b/v3/hotel/region/dump/`
2. Cities with matching IATA or (name + countryCode) have `hotels.etgRegionId` populated
3. Countries with matching `isoCode` have `hotels.etgRegionId` populated
4. Script logs: `matched: N cities, N countries | unmatched: N regions`
5. Unmatched cities logged to `cms/logs/unmatched-etg-regions.json` for review
6. Script exposed as `pnpm etg:import-regions`

**Tasks:**
- [ ] 4.1: Add regions dump endpoint to `EtgHttpClient` types
- [ ] 4.2: Create `RegionMatcher` class (`cms/src/integrations/etg/matchers/region-matcher.ts`)
  - matchByIata(regions, cities)
  - matchByNameAndCountry(regions, cities)
  - matchCountries(regions, countries)
- [ ] 4.3: Create import script (`cms/src/integrations/etg/scripts/import-regions.ts`)
- [ ] 4.4: Add pnpm script: `"etg:import-regions": "tsx src/integrations/etg/scripts/import-regions.ts"`
- [ ] 4.5: Test with sandbox (4 regions only: 2011, 2395, 2734, 6053839)
- [ ] 4.6: Document matching rules and unmatched handling

**Estimated:** 1 day

---

### Phase 5: Full Hotel Dump Import
**Goal**: Hotels, reviews, and POI collections fully populated from ETG dumps
**Depends on**: Phase 2, Phase 3, Phase 4
**Requirements**: DATA-01, DATA-02, DATA-05, DATA-06, DATA-07, DATA-08

**Success Criteria:**
1. Script downloads full hotel dump via `/api/b2b/v3/hotel/info/dump/`
2. Hotels upserted via MongoDB `bulkWrite` in batches of 500
3. Script handles ~2M hotels without memory issues (streaming)
4. Existing hotels updated (not duplicated) on re-run
5. Script logs progress every 10,000 records
6. Script exposed as `pnpm etg:import-hotels`
7. Import completes in < 2 hours for full dump
8. Stored fields follow ETG content/indexing restrictions

**Tasks:**
- [ ] 5.1: Create `HotelDumpTransformer` (ETG schema → Payload schema)
- [ ] 5.2: Create `HotelDumpImporter` class (`cms/src/integrations/etg/importers/hotel-importer.ts`)
- [ ] 5.3: Implement MongoDB bulkWrite with upsert
- [ ] 5.4: Add progress logging and error handling
- [ ] 5.5: Create import script (`cms/src/integrations/etg/scripts/import-hotels.ts`)
- [ ] 5.6: Add pnpm scripts:
  - `"etg:import-hotels": "tsx src/integrations/etg/scripts/import-hotels.ts"`
  - `"etg:import-hotels:all": "tsx src/integrations/etg/scripts/import-hotels.ts --all-locales"`
  - `"etg:import-hotels:locale": "tsx src/integrations/etg/scripts/import-hotels.ts --locale <locale>"`
- [ ] 5.7: Test with sandbox dump (1000 hotels)
- [ ] 5.8: Performance test with production dump
- [ ] 5.9: Add monthly static-data sync from `/api/b2b/v3/hotel/static/` (meals, taxes, amenities)
- [ ] 5.10: Import reviews dump (`/api/b2b/v3/hotel/reviews/dump/`) into EtgReviews collection
- [ ] 5.11: Import POI dump (`/api/b2b/v3/hotel/poi/dump`) into EtgPoi collection

**Estimated:** 2 days

---

### Phase 6: Incremental Dump + Scheduling
**Goal**: Hotel data and reviews stay current via scheduled updates triggered by Ofelia in Docker
**Depends on**: Phase 5
**Requirements**: DATA-03, DATA-04, DATA-09

**Success Criteria:**
1. Script downloads incremental dump via `/api/b2b/v3/hotel/info/incremental_dump/`
2. Changed hotels upserted, deleted hotels marked `isClosed: true`
3. Script supports previous-day run by default; explicit `--date YYYY-MM-DD` for recovery
4. Script logs counts: `added: N, updated: N, closed: N`
5. Exit code 0 on success (scheduler-compatible)
6. Script exposed as `pnpm etg:update-hotels`
7. Daily schedule configured in Ofelia and executes inside `payload` container
8. Operational docs for Docker/Ofelia runtime

**Tasks:**
- [ ] 6.0: Application preparation for Ofelia (Docker service, labels, wiring)
- [ ] 6.1: Create `IncrementalDumpImporter` class
- [ ] 6.2: Implement `isClosed` field handling for deleted hotels
- [ ] 6.3: Add `--date` argument parsing (default: yesterday)
- [ ] 6.4: Create update script (`cms/src/integrations/etg/scripts/update-hotels.ts`)
- [ ] 6.5: Add pnpm script: `"etg:update-hotels": "tsx src/integrations/etg/scripts/update-hotels.ts"`
- [ ] 6.6: Configure Ofelia scheduler (`devops/ofelia/ofelia.ini`, daily 3:00 AM)
- [ ] 6.7: Document recovery procedure for missed days (max 7-day window)
- [ ] 6.8: Document Docker/Ofelia operations (start, restart, logs, manual run)
- [ ] 6.9: Add weekly incremental reviews import (`/api/b2b/v3/hotel/incremental_reviews/dump/`)

**Estimated:** 1 day

---

### Phase 7: ETG Provider + Transformers
**Goal**: HotelProvider fetches live SERP and hotel page data with Redis caching
**Depends on**: Phase 1
**Requirements**: ETG-03, ETG-04, ETG-05, ETG-06, ETG-07, ETG-08, ETG-09, CACHE-01

**Success Criteria:**
1. `HotelProvider.searchByRegion()` returns `HotelSearchResult[]` with normalized fields
2. `HotelProvider.searchByCoordinates()` works for geo-based search
3. `HotelProvider.getHotelPage()` returns `HotelPageResult` with rates
4. Redis cache: SERP TTL 15min, Hotel Page TTL 10min
5. Second identical call hits cache (no ETG request)
6. Transformers handle edge cases: `hotels_not_found`, `sold_out`, missing fields
7. Unit tests for all transformers
8. Provider contract preserves `book_hash` for affiliate flow and `is_package` visibility flags
9. `residency` is part of all search/HP request contracts

**Tasks:**
- [ ] 7.1: Create `HotelSearchResult` and `HotelPageResult` types
- [ ] 7.2: Create `SerpTransformer` (ETG response → `HotelSearchResult[]`)
- [ ] 7.3: Create `HotelPageTransformer` (ETG response → `HotelPageResult`)
- [ ] 7.4: Create `HotelProvider` class (`cms/src/integrations/etg/providers/hotel-provider.ts`)
- [ ] 7.5: Integrate with existing `CacheManager` (Redis)
- [ ] 7.6: Unit tests for transformers
- [ ] 7.7: Integration tests with sandbox API
- [ ] 7.8: Add `searchByHotelIds()` method (max 200 IDs, `/serp/hotels/`)
- [ ] 7.9: Add `sortResults()` method (`/serp/region/sort/`)

**Estimated:** 2 days

---

### Phase 8: Hotel Search API Route
**Goal**: CMS exposes `/api/v1/hotels/search` endpoints (by region, by hotel IDs, sort)
**Depends on**: Phase 5, Phase 7
**Requirements**: API-01, API-03, API-05, API-06

**Success Criteria:**
1. `POST /api/v1/hotels/search` accepts: `regionId`, `checkin`, `checkout`, `adults`, `residency`, `children?`, `rooms?`, `currency?`, `locale?`
2. `POST /api/v1/hotels/search/by-ids` accepts: `hotelIds[]` (max 200), same params
3. `POST /api/v1/hotels/search/sort` accepts: `searchId`, `sortBy`, `sortOrder`
4. Returns `{ success, meta, data: { hotels, total, currency } }`
5. Each hotel enriched with static data from `EtgHotels` + reviews + POI
6. Missing params return HTTP 400 with descriptive error
7. Response includes `Cache-Control: max-age=900`
8. Package-only rates (`is_package`) marked accordingly, no standalone price exposed
9. Integration tests pass

**Tasks:**
- [ ] 8.1: Create API route (`cms/src/app/api/v1/hotels/search/route.ts`)
- [ ] 8.2: Create request validator (`residency` required, date window validation)
- [ ] 8.3: Create `HotelEnricher` service (merges live rates with static data)
- [ ] 8.4: Add cache headers
- [ ] 8.5: Integration tests (`cms/tests/int/hotels-search.int.spec.ts`)
- [ ] 8.6: Add OpenAPI documentation
- [ ] 8.7: Add package-rate response policy (`is_package` handling)
- [ ] 8.8: Create search-by-hotel-IDs API route (`/api/v1/hotels/search/by-ids`)
- [ ] 8.9: Create sort API route (`/api/v1/hotels/search/sort`)
- [ ] 8.10: Update HotelEnricher to include reviews and POI data

**Estimated:** 1 day

---

### Phase 9: Hotel Page API Route
**Goal**: CMS exposes `/api/v1/hotels/[hid]/page` endpoint with affiliate links
**Depends on**: Phase 5, Phase 7
**Requirements**: API-02, API-04

**Success Criteria:**
1. `POST /api/v1/hotels/[hid]/page` accepts: `checkin`, `checkout`, `adults`, `residency`, `children?`, `currency?`, `locale?`
2. Returns `{ success, meta, data: { hotel, rates, affiliateUrl, bookHash? } }`
3. `affiliateUrl` is valid Ostrovok deep-link with `marker`, dates, guests, `hid`
4. Static + live data merged in single response
5. Unknown `hid` returns HTTP 404
6. `is_package` rates marked as package-only (no standalone hotel price)
7. Integration tests pass

**Tasks:**
- [ ] 9.1: Create API route (`cms/src/app/api/v1/hotels/[hid]/page/route.ts`)
- [ ] 9.2: Create `AffiliateUrlBuilder` utility
- [ ] 9.3: Create `HotelPageMerger` service (static + live rates, preserves `book_hash` and `is_package`)
- [ ] 9.4: Add cache headers
- [ ] 9.5: Integration tests (`cms/tests/int/hotel-page.int.spec.ts`)
- [ ] 9.6: Add OpenAPI documentation
- [ ] 9.7: Add book-hash/package policy tests

**Estimated:** 1 day

---

### Phase 10: Frontend Hotel Service
**Goal**: Frontend has API client, stores, and types for hotel data
**Depends on**: Phase 8, Phase 9
**Requirements**: FRONT-01

**Success Criteria:**
1. `HotelApiClient` class with `search()` and `getPage()` methods
2. `hotelSearchStore` Svelte store for search state and results
3. `hotelPageStore` Svelte store for hotel detail page
4. TypeScript types synced from CMS (`HotelSearchResult`, `HotelPageResult`)
5. Error handling and loading states
6. Frontend types include `isPackage`, `bookHash`, residency-aware request params

**Tasks:**
- [ ] 10.1: Sync CMS types to frontend (`pnpm sync-cms-types`)
- [ ] 10.2: Create `HotelApiClient` (`frontend/src/lib/services/hotel-api.ts`)
- [ ] 10.3: Create hotel search store (`frontend/src/lib/stores/hotel-search.svelte.ts`)
- [ ] 10.4: Create hotel page store (`frontend/src/lib/stores/hotel-page.svelte.ts`)
- [ ] 10.5: Create shared hotel types (`frontend/src/lib/types/hotels.ts`)
- [ ] 10.6: Unit tests for API client

**Estimated:** 1 day

---

### Phase 11: Frontend Hotel Search Page
**Goal**: `/hotels/search` page wired to live CMS data
**Depends on**: Phase 10
**Requirements**: FRONT-02, FRONT-03

**Success Criteria:**
1. Search form with: city autocomplete, date picker, adults/children selector
2. Form submission calls `HotelApiClient.search()`
3. Results rendered using existing `HotelSearchResultCard` component
4. Loading skeleton during API call
5. Error state for failed requests
6. Empty state for no results
7. URL params sync (shareable search URLs)
8. Package-only rates (`isPackage`) render without standalone hotel price

**Tasks:**
- [ ] 11.1: Create `+page.server.ts` for initial data loading
- [ ] 11.2: Wire search form to `hotelSearchStore`
- [ ] 11.3: Create city autocomplete component (uses Cities collection)
- [ ] 11.4: Wire `HotelSearchFilters` to store
- [ ] 11.5: Wire `HotelSearchResultCard` to search results
- [ ] 11.6: Add loading and error states
- [ ] 11.7: Implement URL params sync
- [ ] 11.8: E2E test (`frontend/e2e/hotels-search.spec.ts`)
- [ ] 11.9: Add package-only rate rendering rules

**Estimated:** 2 days

---

### Phase 12: Frontend Hotel Detail Page
**Goal**: `/hotels/[slug]` page with gallery, rates, and booking CTA
**Depends on**: Phase 10, Phase 11
**Requirements**: FRONT-04, FRONT-05, FRONT-06, FRONT-07

**Success Criteria:**
1. Static hotel info rendered: name, stars, address, amenities
2. Photo gallery (swipeable/scrollable)
3. Live rates displayed per room type with prices
4. "Book" button opens affiliate URL in new tab
5. "No availability" message when sold out
6. SEO meta tags from static data
7. Loading and error states
8. Package-only rates do not show standalone hotel price
9. Guest reviews section with average rating and individual reviews
10. Nearby POI section with distances by category

**Tasks:**
- [ ] 12.1: Create `+page.server.ts` for hotel data loading
- [ ] 12.2: Wire page to `hotelPageStore`
- [ ] 12.3: Create photo gallery component (`HotelGallery.svelte`)
- [ ] 12.4: Create room rates component (`HotelRoomRates.svelte`)
- [ ] 12.5: Create amenities component (`HotelAmenities.svelte`)
- [ ] 12.6: Implement affiliate link CTA button
- [ ] 12.7: Add SEO meta tags
- [ ] 12.8: Handle "sold out" / no availability state
- [ ] 12.9: E2E test (`frontend/e2e/hotel-detail.spec.ts`)
- [ ] 12.10: Add package-only pricing UI policy
- [ ] 12.11: Create `HotelReviews.svelte` component (reviews display, no indexing)
- [ ] 12.12: Create `HotelNearby.svelte` component (POI by category with distances)

**Estimated:** 2 days

---

## Progress Summary

| Phase | Tasks | Status | Estimated |
|-------|-------|--------|-----------|
| 1. ETG Core Setup | 6/6 | COMPLETED | - |
| 2. Payload Collections Schema | 0/9 | Not started | 1 day |
| 3. Zstd Decompression Infrastructure | 0/7 | Not started | 1 day |
| 4. Region Dump Import | 0/6 | Not started | 1 day |
| 5. Full Hotel Dump Import | 0/11 | Not started | 2 days |
| 6. Incremental Dump + Scheduling | 0/10 | Not started | 1 day |
| 7. ETG Provider + Transformers | 0/9 | Not started | 2 days |
| 8. Hotel Search API Route | 0/10 | Not started | 1 day |
| 9. Hotel Page API Route | 0/7 | Not started | 1 day |
| 10. Frontend Hotel Service | 0/6 | Not started | 1 day |
| 11. Frontend Hotel Search Page | 0/9 | Not started | 2 days |
| 12. Frontend Hotel Detail Page | 0/12 | Not started | 2 days |

**Total estimated:** ~17 working days
**Requirements:** 38 mapped

---

## Requirements Mapping

| Requirement | Description | Phase |
|-------------|-------------|-------|
| ETG-01 | HTTP client with Basic Auth | Phase 1 |
| ETG-02 | Environment config (KEY_ID, API_KEY, BASE_URL, MARKER) | Phase 1 |
| ETG-03 | SERP search endpoint integration | Phase 7 |
| ETG-04 | Hotel page endpoint integration | Phase 7 |
| ETG-05 | Redis caching for live requests | Phase 7 |
| ETG-06 | Transformer error handling | Phase 7 |
| ETG-07 | Residency + package/book_hash contract compliance | Phase 7 |
| ETG-08 | Search by hotel IDs endpoint integration | Phase 7 |
| ETG-09 | Search results sorting endpoint integration | Phase 7 |
| SCHEMA-01 | EtgHotels collection | Phase 2 |
| SCHEMA-02 | hotels.etgRegionId on Cities | Phase 2 |
| SCHEMA-03 | hotels.etgRegionId on Countries | Phase 2 |
| SCHEMA-04 | ETG content indexing compliance | Phase 2 |
| SCHEMA-05 | EtgReviews collection | Phase 2 |
| SCHEMA-06 | EtgPoi collection | Phase 2 |
| INFRA-01 | Zstd decompression utility | Phase 3 |
| INFRA-02 | JSONL streaming parser | Phase 3 |
| REGION-01 | Region dump download | Phase 4 |
| REGION-02 | Region-to-City mapping (by IATA/name) | Phase 4 |
| REGION-03 | Region-to-Country mapping (by ISO code) | Phase 4 |
| DATA-01 | Full hotel dump download | Phase 5 |
| DATA-02 | Bulk upsert with batching | Phase 5 |
| DATA-05 | ETG indexing/content compliance | Phase 5 |
| DATA-06 | Monthly static taxonomy refresh | Phase 5 |
| DATA-07 | Reviews dump import | Phase 5 |
| DATA-08 | POI dump import | Phase 5 |
| DATA-03 | Incremental dump processing | Phase 6 |
| DATA-04 | Ofelia scheduler job for updates | Phase 6 |
| DATA-09 | Incremental reviews dump processing | Phase 6 |
| API-01 | Hotel search API endpoint | Phase 8 |
| API-02 | Hotel page API endpoint | Phase 9 |
| API-03 | Static data enrichment | Phase 8 |
| API-05 | Hotel search by hotel IDs endpoint | Phase 8 |
| API-06 | Search results sorting endpoint | Phase 8 |
| API-04 | Affiliate URL generation | Phase 9 |
| CACHE-01 | Redis caching with TTL | Phase 7 |
| FRONT-01 | API client and stores | Phase 10 |
| FRONT-02 | Search page wiring | Phase 11 |
| FRONT-03 | Search results rendering | Phase 11 |
| FRONT-04 | Hotel detail page | Phase 12 |
| FRONT-05 | Booking CTA with affiliate link | Phase 12 |
| FRONT-06 | Hotel reviews display | Phase 12 |
| FRONT-07 | Hotel POI/nearby display | Phase 12 |

---

## Key Decisions

1. **Единые сущности Cities/Countries:** НЕ создаём отдельные EtgRegions/EtgCountries. Расширяем существующие коллекции полями `hotels.etgRegionId` и `hotels.etgHotelCount`. Flights и Hotels используют одни и те же города/страны.
2. **Region matching:** По IATA коду (приоритет) или по name + country_code. Страны по ISO коду.
3. **Zstd decompression:** Use `fzstd` npm package (not node:zlib — doesn't support zstd)
4. **Bulk import:** MongoDB `bulkWrite` directly (not Payload ORM) — ~10x faster
5. **Live rates caching:** Redis L1 only (SERP: 15min, HP: 10min)
6. **Streaming import:** Process dumps line-by-line to avoid memory issues with ~2M hotels
7. **Batch size:** 500 records per bulkWrite operation
8. **Localization source of truth:** Supported locales come from Payload `localization` config. Import scripts must support either `--all-locales` or a specific `--locale`.
9. **Environment:** `.env` already contains ETG_KEY_ID, ETG_API_KEY, ETG_BASE_URL, ETG_MARKER (empty pending account manager)
10. **Affiliate model:** Приложение работает в режиме affiliate. Бронирование завершается на стороне Ostrovok. Прямая интеграция booking API (prebook/form/finish/status) не требуется.

---

## Blockers & Dependencies

| Blocker | Impact | Resolution |
|---------|--------|------------|
| ETG IP whitelist | Production API access blocked | Submit whitelist request to ETG |
| ETG affiliate marker | Affiliate URLs won't work | Request marker from ETG account manager |
| Ostrovok deep-link format | Phase 9 blocked | Confirm format with ETG |

---

## pnpm Commands (after completion)

```bash
# CMS (from cms/)
pnpm etg:import-regions       # Import ETG regions dump
pnpm etg:import-hotels --all-locales     # Import full hotel dump for all configured locales
pnpm etg:import-hotels --locale en       # Import full hotel dump for one locale
pnpm etg:update-hotels        # Apply incremental update
pnpm etg:update-hotels --date 2026-04-01  # Recovery for missed date
pnpm etg:import-reviews       # Import full reviews dump
pnpm etg:import-poi           # Import POI dump
pnpm etg:update-reviews       # Apply incremental reviews update
```
