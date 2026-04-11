# Architecture

**Analysis Date:** 2026-03-08
**Updated:** 2026-04-11 (ETG hotel integration — Phase 1 complete, Phases 2-12 planned)

## Pattern Overview

**Overall:** Headless CMS + SSR Frontend monorepo with multi-tier caching and multi-provider travel API integration

**Key Characteristics:**
- Two separately deployable applications: `cms/` (Next.js / Payload CMS) and `frontend/` (SvelteKit)
- The CMS acts as both content management system and API gateway to external travel APIs (Travelpayouts for flights, ETG/Worldota for hotels)
- The frontend communicates exclusively with the CMS — never directly with external APIs
- Three-tier caching: Redis L1 → MongoDB L2 → external API source-of-truth
- Server-side data enrichment: raw IATA codes from Travelpayouts are resolved to named entities; ETG hotel static data enriches live search results
- **Affiliate model:** No own booking flow. Users are redirected to Aviasales (flights) and Ostrovok (hotels) for booking via affiliate deep-links

---

## Applications (Sub-Projects)

### CMS — `cms/`
**Framework:** Next.js (App Router) + Payload CMS v3

- **Purpose:** Headless CMS providing content management, custom REST API (v1), Travelpayouts API gateway with caching, and ETG hotel data management (static dumps + live search proxy)
- **Entry:** `cms/src/payload.config.ts` — Payload initialization, plugins, DB adapter, Redis KV
- **App Router:** `cms/src/app/` — Next.js pages and API route handlers

### Frontend — `frontend/`
**Framework:** SvelteKit (Node adapter)

- **Purpose:** Server-side rendered travel portal consuming CMS REST API
- **Entry:** `frontend/src/app.html`, `frontend/src/hooks.server.ts`
- **Routing:** SvelteKit file-based routing in `frontend/src/routes/`

---

## Layers

### CMS: Collections & Globals Layer
- **Purpose:** Define the data schema and UI for content editors
- **Location:** `cms/src/collections/`, config exported from each `config.ts`
- **Contains:** Payload `CollectionConfig` and `GlobalConfig` definitions
- **Key files:**
  - Collections: `cms/src/collections/Cities/config.ts`, `cms/src/collections/Airlines/config.ts`, etc.
  - Globals: `cms/src/collections/FlightsPage/config.ts`, `cms/src/collections/SiteGlobals/config.ts`
- **Registered in:** `cms/src/payload.config.ts`

### CMS: API Routes Layer
- **Purpose:** Public REST endpoints consumed by the frontend
- **Location:** `cms/src/app/api/v1/`
- **Pattern:** Each resource group has a directory with `route.ts` files (Next.js Route Handlers)
- **Structure:**
  ```
  cms/src/app/api/v1/
  ├── cities/[code]/page/route.ts       # City page composite endpoint
  ├── airlines/[code]/page/route.ts     # Airline page composite endpoint
  ├── airports/[code]/page/route.ts     # Airport page composite endpoint
  ├── countries/[code]/page/route.ts    # Country page composite endpoint
  ├── routes/flights/page/route.ts      # Flight route details endpoint
  ├── travelpayouts/flights/route.ts    # Travelpayouts proxy: flight search
  ├── travelpayouts/flights/calendar/   # Travelpayouts proxy: calendar prices
  ├── travelpayouts/flights/navigation/ # Travelpayouts proxy: nav menu data
  ├── travelpayouts/flights/directions/ # Travelpayouts proxy: flight directions
  ├── hotels/search/route.ts            # ⚠️ PLANNED: Hotel search (ETG SERP)
  ├── hotels/search/by-ids/route.ts     # ⚠️ PLANNED: Hotel search by IDs
  ├── hotels/search/sort/route.ts       # ⚠️ PLANNED: Hotel sort
  └── hotels/[hid]/page/route.ts        # ⚠️ PLANNED: Hotel page with rates
  ```

### CMS: Shared API Utilities Layer
- **Purpose:** Reusable validation, response formatting, caching utilities for API routes
- **Location:** `cms/src/app/api/v1/`
- **Key files:**
  - `page-request.ts` — validates `locale` and `currency` query params against Payload config
  - `page-response.ts` — formats success responses with HTTP `Cache-Control` headers
  - `page-error-response.ts` — formats error responses with empty data structure (graceful degradation)
  - `page-cache-utils.ts` — cache-aside pattern helper (`getCachedOrBuild`)
  - `cache-status.ts` — builds `cacheStatus` string for `meta` field
  - `page-static.ts` — CMS query helpers (`findCityByCode`, `findAirlineByCode`, etc.)
  - `page-calendar-fetch.ts` — calendar data fetching + stats aggregation
  - `page-facts-l2.ts` — facts retrieval with Redis L1 + MongoDB L2 fallback
  - `flight-date-utils.ts` — date utilities for flight requests
  - `currencies.ts` — supported currencies validation
  - `locale-utils.ts` — locale normalization

### CMS: Travelpayouts Integration Layer
- **Purpose:** External API gateway for flights, provider pattern, multi-tier caching
- **Location:** `cms/src/integrations/travelpayouts/`
- **Contains:**
  - `core/cache-manager.ts` — `CacheManager` singleton: Redis L1 + MongoDB L2, bulk pipeline support
  - `core/redis-client.ts` — Redis connection wrapper
  - `core/rate-limiter.ts` — request rate limiting
  - `core/provider-registry.ts` — provider registration system
  - `core/http-client.ts` — base HTTP client for external APIs
  - `providers/aviasales/` — Aviasales/Travelpayouts API provider (`endpoints.ts`, `transformers.ts`)
  - `providers/base-provider.ts` — abstract provider base class
  - `enrichment.ts` — enriches raw IATA codes with CMS entity data (name, slug)
  - `utils/geo.ts` — geolocation header parsing

### CMS: ETG (Hotel) Integration Layer ⚠️ IN PROGRESS
- **Purpose:** Hotel data management — static dump import/sync + live search/hotel page proxy
- **Location:** `cms/src/integrations/etg/`
- **Status:** Phase 1 complete (HTTP client + config). Phases 2-12 planned.
- **Implemented (Phase 1):**
  - `config.ts` — `EtgConfig` interface, `getEtgConfig()` reads `ETG_KEY_ID`, `ETG_API_KEY`, `ETG_BASE_URL`, `ETG_MARKER` from env. Sandbox default URL.
  - `core/http-client.ts` — `EtgHttpClient` class: POST-only, Basic auth (`base64(keyId:apiKey)`), AbortController timeouts (120s default), no retry.
  - `scripts/test-connection.ts` — manual sandbox verification script
  - `index.ts` — barrel re-export
- **Planned (Phases 2-12):**
  - `types/` — hotel, region, SERP, hotel-page, review, POI types
  - `utils/` — ZstdDecompressor (fzstd), JsonlParser, BatchProcessor, DumpDownloader, AffiliateUrlBuilder
  - `matchers/` — RegionMatcher (IATA priority, name+country fallback)
  - `transformers/` — HotelDumpTransformer, SerpTransformer, HotelPageTransformer
  - `importers/` — HotelDumpImporter, IncrementalDumpImporter, ReviewImporter, PoiImporter
  - `providers/` — HotelProvider (searchByRegion, searchByHotelIds, getHotelPage, sortResults) with Redis caching (SERP 15min, HP 10min)
  - `services/` — HotelEnricher (static data + reviews + POI), HotelPageMerger
  - `validators/` — search request validation
  - `scripts/` — import-regions, import-hotels, import-reviews, import-poi, update-hotels, update-reviews
- **Data model:** EtgHotels, EtgReviews, EtgPoi collections (MongoDB, ~2M hotels via bulkWrite)
- **Caching:** Redis L1 only (no L2 for hotel search — rates change frequently)
- **Content policy:** ETG internal content (photos, descriptions) cannot be search-indexed or used for SEO

### Frontend: Server Hooks Layer
- **Purpose:** Per-request middleware — geo detection, user preferences, cookie management
- **Location:** `frontend/src/hooks.server.ts`
- **Injects into `locals`:** `userGeo: UserGeo`, `userPrefs: { currency, locale }`
- **Geo resolution order:** cookie cache → Travelpayouts `/whereami` API → HTTP headers → CMS city lookup → hardcoded default (Istanbul/IST)

### Frontend: Server Load Layer
- **Purpose:** Per-route server-side data fetching (`.server.ts` files)
- **Location:** `frontend/src/routes/**/*+page.server.ts`, `frontend/src/routes/+layout.server.ts`
- **Depends on:** `$lib/server/cms/api.ts` (Payload SDK), `$lib/server/cms/flights.ts` (CMS API proxy calls)
- **Root layout:** loads `flightNavigation` and `siteGlobals` on every request

### Frontend: Client Load Layer
- **Purpose:** Client-side data composition, merging parent data with page data
- **Location:** `frontend/src/routes/**/*+page.ts`
- **Pattern:** Merges `parent()` data (userGeo, userPrefs) with page-specific data

### Frontend: Server Library Layer
- **Purpose:** Server-only modules for CMS communication and geo resolution
- **Location:** `frontend/src/lib/server/`
- **Sub-modules:**
  - `cms/api.ts` — typed wrappers around Payload SDK (`findInCollection`, `findGlobal`)
  - `cms/payload.ts` — Payload SDK singleton initialized with `PAYLOAD_API_URL`
  - `cms/flights.ts` — typed fetch functions to CMS `/api/v1/travelpayouts/*` endpoints
  - `cms/cities.ts`, `cms/airlines.ts`, `cms/airports.ts`, `cms/countries.ts` — entity queries
  - `geo/index.ts` — `getUserGeolocation()` with multi-fallback strategy

### Frontend: Client Library Layer
- **Purpose:** Shared UI utilities, components, types available in both server and client
- **Location:** `frontend/src/lib/`
- **Key files:**
  - `helpers.ts`, `utils.ts` — utility functions (cn, currency data, media URL builder)
  - `types.ts` — shared TypeScript types (UserGeo, UserPrefs, Currency, Locale)
  - `index.ts` — barrel export
  - `placeholder.data.ts` — placeholder/mock data for Storybook/dev

### Frontend: Reactive State Layer
- **Purpose:** Svelte 5 reactive global state (runes `$state`)
- **Location:** `frontend/src/lib/states/`
- **Files:**
  - `hero-section.svelte.ts` — hero image, title, popular routes
  - `search-form.svelte.ts` — search form fields (from/to airports, dates, passengers, cabin class)
- **Pattern:** Exported `$state` objects, initialized in `+layout.svelte` via `onMount`

### Frontend: Component Library Layer
- **Purpose:** Reusable Svelte UI components
- **Location:** `frontend/src/lib/components/`
- **Categories:** Layout (Header, Footer, Section), Search (SearchForm, SearchFormSimple, Calendar), Content (StatsGrid, MicroCards, PremadeSections), SEO (JsonLd, seo/)

---

## Data Flow

### Request: Page with Live Flight Data (e.g., `/cities/mow`)

1. **SvelteKit hooks** (`hooks.server.ts`) — resolves `userGeo` (cookie → Travelpayouts API → fallback) and `userPrefs` (cookies), writes to `event.locals`
2. **Root layout** (`+layout.server.ts`) — fetches `flightNavigation` from CMS `/api/v1/travelpayouts/flights/navigation`, fetches `siteGlobals` from Payload SDK
3. **Page server load** (`+page.server.ts`) — fetches composite page data from CMS `/api/v1/cities/[code]/page?locale=ru&currency=RUB&origin=IST`
4. **CMS page endpoint** (`cms/src/app/api/v1/cities/[code]/page/route.ts`) — resolves entity from MongoDB, checks Redis L1 cache per data layer, falls back to Travelpayouts API on miss, enriches IATA codes with CMS entity data, returns structured `{ success, meta, data }` response
5. **Page client load** (`+page.ts`) — merges `parent()` data with page data
6. **Svelte component** (`+page.svelte`) — renders with fully hydrated, localized data

### CMS Cache Hierarchy (per data request — Travelpayouts/Flights)

```
Frontend request → CMS /api/v1/[entity]/page
                    ↓
            L1: Redis (hot cache, ~48h TTL)
                    ↓ miss
            L2: MongoDB TravelpayoutsCache collection (persistent)
                    ↓ miss
            Travelpayouts / Aviasales API (external)
                    ↓
            enrichFlights() → payload.find() cities/airlines/airports
                    ↓
            store in L2 → store in L1 → return to frontend
```

### Hotel Data Flow (planned — ETG integration)

**Static data (offline pipeline — Phases 2-6):**
```
ETG /hotel/info/dump/ → Zstd decompress → JSONL parse → batch 500
                                                           ↓
                                              MongoDB bulkWrite → EtgHotels (~2M)
ETG /hotel/region/dump/ → match by IATA/name → update Cities/Countries.hotels.etgRegionId
ETG /hotel/reviews/dump/ → parse → EtgReviews collection
ETG /hotel/poi/dump/ → parse → EtgPoi collection
```

**Incremental updates (daily via Ofelia scheduler):**
```
ETG /hotel/info/incremental_dump/ → upsert changed, mark deleted as isClosed
ETG /hotel/incremental_reviews/dump/ → merge new reviews (weekly)
```

**Live search (request-time — Phases 7-9):**
```
Frontend → POST /api/v1/hotels/search → HotelProvider.searchByRegion()
                                          ↓
                                  L1: Redis (15min TTL)
                                          ↓ miss
                                  ETG /search/serp/region/
                                          ↓
                                  SerpTransformer → enrich with EtgHotels static data
                                          ↓                    + EtgReviews + EtgPoi
                                  cache in Redis → return to frontend

Frontend → POST /api/v1/hotels/[hid]/page → HotelProvider.getHotelPage()
                                              ↓
                                      L1: Redis (10min TTL)
                                              ↓ miss
                                      ETG /search/hp/ (match_hash)
                                              ↓
                                      HotelPageTransformer → merge with EtgHotels
                                              ↓                → affiliate URL
                                      cache in Redis → return (incl. bookHash)
```

**Booking (affiliate redirect — no own flow):**
```
Frontend "Book" CTA → Ostrovok deep-link (affiliate URL with ETG_MARKER)
```

### Response Wrapper Contract

All CMS `/api/v1/*` endpoints return:
```typescript
// Success
{ success: true, meta: { locale, currency, cacheStatus, ...entity }, data: T }

// Error (with empty data structure for graceful degradation)
{ success: false, meta: { ... }, error: { code, message, statusCode }, data: EmptyT }
```

**State Management:**
- Server state passes via SvelteKit `load()` return values (serialized to page data)
- Client reactive state lives in `frontend/src/lib/states/*.svelte.ts` (Svelte 5 `$state` runes)
- User preferences stored in cookies (`currency`, `locale`, `userGeo`)

---

## Key Abstractions

### CacheManager (`cms/src/integrations/travelpayouts/core/cache-manager.ts`)
- **Purpose:** Three-tier cache with Redis L1, in-memory fallback, MongoDB L2
- **Interface:** `get<T>()`, `set<T>()`, `invalidate()`, `bulkGet()`, `bulkSet()`, `generateKey()`
- **Pattern:** Cache-Aside with stale-while-revalidate support
- **Singleton:** exported as `cacheManager`

### AviasalesProvider (`cms/src/integrations/travelpayouts/providers/aviasales/`)
- **Purpose:** Typed wrapper around Travelpayouts v3 API
- **Methods:** `getPricesForDates()`, `getGroupedPrices()`, `getCityDirections()`, `getSpecialOffers()`, `searchByPriceRange()`
- **Pattern:** BaseProvider → concrete provider → registered in `providerRegistry`

### Payload SDK Client (`frontend/src/lib/server/cms/payload.ts`)
- **Purpose:** Type-safe singleton SDK to query Payload REST API from SvelteKit server
- **Type:** `PayloadSDK<Config>` — parameterized with generated `Config` from `cms/src/payload-types.ts`
- **Wrapping utilities:** `findInCollection()`, `findGlobal()` in `cms/api.ts`

### Page Endpoint Pattern (`cms/src/app/api/v1/[entity]/[code]/page/route.ts`)
- **Purpose:** Composite data endpoint delivering all content for a single page in one request
- **Structure per endpoint:** validate params → resolve CMS entity → parallel cache-aside data layers → enrich → respond
- **Used by:** `findPageGlobal()`, `getCachedOrBuild()`, `pageSuccessResponse()`, `pageErrorResponse()`

### getCachedOrBuild (`cms/src/app/api/v1/page-cache-utils.ts`)
- **Purpose:** Cache-aside with hit tracking
- **Signature:** `getCachedOrBuild(cacheManager, { key, ttl, onMiss, logLabel }) → { data, hit }`
- **Usage:** Each data layer in page endpoints uses this pattern independently, enabling per-layer cache status reporting

### EtgHttpClient (`cms/src/integrations/etg/core/http-client.ts`) ✅ IMPLEMENTED
- **Purpose:** HTTP client for ETG/Worldota affiliate API v3
- **Auth:** Basic auth with `ETG_KEY_ID` + `ETG_API_KEY` (base64-encoded)
- **Methods:** `post<T>(endpoint, body?, options?)` — POST-only (all ETG endpoints use POST)
- **Returns:** `EtgHttpResponse<T>` — `{ ok, status, statusText, data, duration }`
- **Features:** Per-request timeout via AbortController (default 120s), no retry logic
- **Singleton:** instantiated with `etgConfig` from `config.ts`

### HotelProvider ⚠️ PLANNED (`cms/src/integrations/etg/providers/hotel-provider.ts`)
- **Purpose:** Live hotel search and hotel page data with Redis caching
- **Methods:** `searchByRegion()`, `searchByHotelIds()`, `getHotelPage()`, `sortResults()`
- **Caching:** Redis L1 only — SERP 15min TTL, Hotel Page 10min TTL
- **Contract:** Must preserve `book_hash` for booking flow, `is_package` flag, `residency` parameter

---

## Entry Points

### CMS Bootstrap
- **Location:** `cms/src/payload.config.ts`
- **Triggers:** Next.js server start
- **Responsibilities:** Register collections, globals, plugins (SEO, S3 storage, Redis KV), initialize `cacheManager` on startup

### CMS API Routes
- **Location:** `cms/src/app/(payload)/api/[...slug]/route.ts` — Payload built-in REST/GraphQL API
- **Location:** `cms/src/app/api/v1/**/route.ts` — Custom v1 API routes
- **Triggers:** Incoming HTTP GET requests

### Frontend Server Hooks
- **Location:** `frontend/src/hooks.server.ts`
- **Triggers:** Every incoming HTTP request to the SvelteKit app
- **Responsibilities:** Read/set cookies, resolve user geo, inject `locals.userGeo` and `locals.userPrefs`

### Frontend Root Layout Load
- **Location:** `frontend/src/routes/+layout.server.ts`
- **Triggers:** Every page request
- **Responsibilities:** Load flight navigation data (user-geo-personalized) and site globals

### Frontend Page Loads
- **Location:** `frontend/src/routes/**/*+page.server.ts`
- **Triggers:** Specific route matches
- **Responsibilities:** Fetch composite page data from CMS v1 API, pass to client via Svelte data props

---

## Error Handling

**Strategy:** Consistent structured error responses with empty data on failure; graceful degradation on all layers

**Patterns:**
- CMS API routes use `pageErrorResponse()` from `cms/src/app/api/v1/page-error-response.ts` — always includes `data: EmptyT` matching success structure
- Frontend `+page.server.ts` files throw SvelteKit `error(404 | 400 | 500)` when CMS returns failure
- Cache misses silently fall through to next layer; individual layer errors are logged but do not fail the whole request
- Geo resolution has 4 fallback levels with hardcoded ultimate default (Istanbul/IST)
- `ApiResponse<T>` always has `success: boolean`; callers check `.success` before using `.data`

---

## Cross-Cutting Concerns

**Logging:** `console.log/error/warn` with structured prefixes e.g. `[HOOKS]`, `[GEO]`, `[CacheManager]`, `[FLIGHTS_SERVER]`

**Validation:** Centralized via `parseAndValidatePageRequest()` in `cms/src/app/api/v1/page-request.ts` — validates `locale` (from Payload config) and `currency` (from `currencies.ts`)

**Authentication:** Payload CMS admin uses `Users` collection; public API routes have `access: { read: () => true }`; frontend has no auth layer

**Localization:** Locale-aware. Payload `localization` config drives locale support (no hardcoded locale list). Frontend reads `locale` from cookie (set in hooks). Passed as query param to all CMS API calls and validated against Payload config.

**Personalization:** `userGeo.iataCode` used as flight search `origin`; varies per user and not cached at HTTP layer (`Cache-Control: private` for personalized data, `public` for static data)

---

*Architecture analysis: 2026-03-08, updated 2026-04-11*
