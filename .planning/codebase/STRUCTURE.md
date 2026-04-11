# Codebase Structure

**Analysis Date:** 2026-03-08
**Updated:** 2026-04-11 (ETG hotel integration)

## Directory Layout

```
ramis/                              # Monorepo root
├── cms/                            # Payload CMS + Next.js API backend
│   ├── src/
│   │   ├── app/                    # Next.js App Router
│   │   │   ├── (frontend)/         # (unused frontend route group)
│   │   │   ├── (payload)/          # Payload admin + built-in REST API
│   │   │   │   ├── admin/          # Payload admin UI
│   │   │   │   └── api/            # Payload auto-generated REST/GraphQL
│   │   │   └── api/v1/             # Custom v1 API routes
│   │   │       ├── airlines/       # Airline page composite endpoint
│   │   │       ├── airports/       # Airport page composite endpoint
│   │   │       ├── cities/         # City page composite endpoint
│   │   │       ├── countries/      # Country page composite endpoint
│   │   │       ├── routes/         # Route detail endpoints
│   │   │       ├── travelpayouts/  # Travelpayouts API proxy endpoints
│   │   │       ├── hotels/         # ⚠️ PLANNED: Hotel API endpoints
│   │   │       │   ├── search/route.ts          # Hotel search (ETG SERP)
│   │   │       │   ├── search/by-ids/route.ts   # Search by hotel IDs
│   │   │       │   ├── search/sort/route.ts     # Sort results
│   │   │       │   └── [hid]/page/route.ts      # Hotel page with rates
│   │   │       ├── page-request.ts
│   │   │       ├── page-response.ts
│   │   │       ├── page-error-response.ts
│   │   │       ├── page-cache-utils.ts
│   │   │       ├── page-static.ts
│   │   │       ├── cache-status.ts
│   │   │       ├── currencies.ts
│   │   │       ├── flight-date-utils.ts
│   │   │       ├── page-calendar-fetch.ts
│   │   │       └── page-facts-l2.ts
│   │   ├── collections/            # Payload collection & global configs
│   │   │   ├── Cities/config.ts
│   │   │   ├── Airlines/config.ts
│   │   │   ├── Airports/config.ts
│   │   │   ├── Countries/config.ts
│   │   │   ├── Blog/               # Blog articles + categories
│   │   │   ├── FlightsPage/        # Page-level global configs
│   │   │   ├── SiteGlobals/
│   │   │   ├── TravelpayoutsCache/ # L2 MongoDB cache collection
│   │   │   └── ...                 # ~40 more collections/globals
│   │   ├── fields/                 # Reusable Payload field definitions
│   │   │   ├── heroFields.ts
│   │   │   ├── seoBlockFields.ts
│   │   │   ├── imageFields.ts
│   │   │   └── socialFields.ts
│   │   ├── integrations/
│   │   │   ├── travelpayouts/      # External API integration (flights)
│   │   │   │   ├── core/
│   │   │   │   │   ├── cache-manager.ts
│   │   │   │   │   ├── redis-client.ts
│   │   │   │   │   ├── rate-limiter.ts
│   │   │   │   │   └── provider-registry.ts
│   │   │   │   ├── providers/
│   │   │   │   │   ├── base-provider.ts
│   │   │   │   │   └── aviasales/  # Aviasales/Travelpayouts v3 API client
│   │   │   │   ├── enrichment.ts   # IATA → named entity enrichment
│   │   │   │   ├── types.ts
│   │   │   │   ├── config.ts
│   │   │   │   └── index.ts        # Barrel export + provider registration
│   │   │   └── etg/                # ETG hotel integration ⚠️ IN PROGRESS
│   │   │       ├── config.ts       # ✅ ETG config (env vars, auth)
│   │   │       ├── index.ts        # ✅ Barrel re-export
│   │   │       ├── core/
│   │   │       │   └── http-client.ts # ✅ EtgHttpClient (Basic auth, POST)
│   │   │       ├── scripts/
│   │   │       │   └── test-connection.ts # ✅ Sandbox verification
│   │   │       ├── types/          # ⚠️ PLANNED: hotel, region, serp, hotel-page types
│   │   │       ├── utils/          # ⚠️ PLANNED: zstd, jsonl, batch, dump-downloader, affiliate-url
│   │   │       ├── matchers/       # ⚠️ PLANNED: region-matcher
│   │   │       ├── transformers/   # ⚠️ PLANNED: hotel-transformer, serp-transformer, hp-transformer
│   │   │       ├── importers/      # ⚠️ PLANNED: hotel, incremental, review, poi importers
│   │   │       ├── providers/      # ⚠️ PLANNED: hotel-provider (search, HP, sort)
│   │   │       ├── services/       # ⚠️ PLANNED: hotel-enricher, hotel-page-merger
│   │   │       └── validators/     # ⚠️ PLANNED: search-validator
│   │   ├── scripts/                # Seed/migration scripts
│   │   ├── seed/                   # Seed data fixtures
│   │   ├── payload.config.ts       # Payload configuration root
│   │   └── payload-types.ts        # Auto-generated TypeScript types (109K)
│   ├── media/                      # Local media uploads (dev only)
│   └── package.json
│
├── frontend/                       # SvelteKit travel portal
│   ├── src/
│   │   ├── hooks.server.ts         # Per-request middleware: geo, prefs, cookies
│   │   ├── app.d.ts                # TypeScript augmentation for App.Locals
│   │   ├── app.html                # HTML shell
│   │   ├── app.css                 # Global CSS
│   │   ├── routes/                 # SvelteKit file-based routing
│   │   │   ├── +layout.server.ts   # Root server load (globals + nav)
│   │   │   ├── +layout.svelte      # Root layout (Header, Footer, Hero)
│   │   │   ├── +page.svelte        # Home page
│   │   │   ├── +page.server.ts
│   │   │   ├── +page.ts
│   │   │   ├── airlines/[slug]/    # Airline detail + flights subpage
│   │   │   ├── airports/[slug]/    # Airport detail + flights subpage
│   │   │   ├── cities/[slug]/      # City detail + flights subpage
│   │   │   ├── countries/[slug]/   # Country detail + flights subpage
│   │   │   ├── flights/
│   │   │   │   ├── routes/[origin]/[destination]/  # Flight route details
│   │   │   │   └── search/
│   │   │   ├── hotels/
│   │   │   │   ├── +page.svelte        # Hotel landing (placeholder data, no API)
│   │   │   │   ├── [slug]/
│   │   │   │   │   └── +page.svelte    # ⚠️ EMPTY — hotel detail page planned (Phase 12)
│   │   │   │   └── search/
│   │   │   │       └── +page.svelte    # Hotel search UI (placeholder data, no API)
│   │   │   ├── railways/
│   │   │   │   ├── routes/[origin]-[destination]/
│   │   │   │   ├── search/
│   │   │   │   ├── stations/[slug]/
│   │   │   │   └── trains/[slug]/
│   │   │   ├── api/                # Frontend server-side API proxy routes
│   │   │   │   ├── geo/+server.ts      # GET /api/geo — geo detection
│   │   │   │   ├── flights/            # Flight API proxies
│   │   │   │   └── cities/[cityCode]/airports/
│   │   │   ├── privacy-policy/
│   │   │   └── terms-of-use/
│   │   ├── lib/                    # Shared library code
│   │   │   ├── index.ts            # Barrel export
│   │   │   ├── types.ts            # Shared types (UserGeo, UserPrefs, etc.)
│   │   │   ├── helpers.ts          # Helper functions
│   │   │   ├── utils.ts            # Utilities (cn, currency data, media URL)
│   │   │   ├── placeholder.data.ts # Dev/Storybook placeholder data
│   │   │   ├── share.svelte.ts     # Shared reactive helpers
│   │   │   ├── server/             # Server-only modules
│   │   │   │   ├── cms/            # Payload SDK + typed query functions
│   │   │   │   │   ├── api.ts          # findInCollection, findGlobal wrappers
│   │   │   │   │   ├── payload.ts      # Payload SDK singleton
│   │   │   │   │   ├── flights.ts      # CMS flight API client functions
│   │   │   │   │   ├── flights-types.ts # Shared flight type definitions
│   │   │   │   │   ├── cities.ts
│   │   │   │   │   ├── airlines.ts
│   │   │   │   │   ├── airports.ts
│   │   │   │   │   ├── countries.ts
│   │   │   │   │   ├── payload-types.ts # Mirror of CMS generated types
│   │   │   │   │   └── types/           # Extended CMS type helpers
│   │   │   │   └── geo/                 # Geolocation resolution
│   │   │   │       ├── index.ts         # getUserGeolocation()
│   │   │   │       ├── extract-ip.ts
│   │   │   │       ├── country-mapping.ts
│   │   │   │       └── types.ts
│   │   │   ├── components/         # Svelte UI components
│   │   │   │   ├── Header.svelte
│   │   │   │   ├── Footer/Footer.svelte
│   │   │   │   ├── HeroSection.svelte
│   │   │   │   ├── SearchForm/
│   │   │   │   ├── SearchFormSimple/
│   │   │   │   ├── Calendar/
│   │   │   │   ├── AlphabetSearch/
│   │   │   │   ├── MicroCards/
│   │   │   │   ├── PremadeSections/
│   │   │   │   ├── StatsGrid/
│   │   │   │   ├── Section/
│   │   │   │   ├── seo/             # SEO helpers (JsonLd)
│   │   │   │   ├── icons/
│   │   │   │   ├── ui/              # Generic UI primitives
│   │   │   │   │   # ⚠️ PLANNED hotel components (Phase 10-12):
│   │   │   │   ├── HotelSearchForm/ # Hotel search form (city, dates, guests)
│   │   │   │   ├── HotelCard/       # Search result card (photo, price, stars, rating)
│   │   │   │   ├── HotelGallery/    # Photo gallery on hotel detail page
│   │   │   │   ├── HotelRoomRates/  # Room rates table with affiliate CTA
│   │   │   │   ├── HotelAmenities/  # Amenities/facilities grid
│   │   │   │   ├── HotelReviews/    # Reviews summary (ETG reviews dump)
│   │   │   │   └── HotelNearby/     # Nearby POI list (ETG POI dump)
│   │   │   ├── states/             # Svelte 5 $state reactive stores
│   │   │   │   ├── hero-section.svelte.ts
│   │   │   │   └── search-form.svelte.ts
│   │   │   │   # ⚠️ PLANNED: hotel-search.svelte.ts, hotel-page.svelte.ts (Phase 10)
│   │   │   ├── contexts/           # Svelte context helpers
│   │   │   ├── adapters/           # Data adapters/transformers
│   │   │   ├── api/                # Client-side API fetch helpers (deprecated)
│   │   │   ├── assets/             # Static assets (flags, icons SVGs)
│   │   │   │   └── figma/
│   │   │   │       ├── flags/
│   │   │   │       └── icons/
│   │   │   ├── types/              # Extended TypeScript types directory
│   │   │   └── utils/              # Utility modules directory
│   │   ├── stories/                # Storybook component stories
│   │   └── types/                  # Global TypeScript declarations
│   ├── static/                     # Static files served directly
│   ├── e2e/                        # Playwright end-to-end tests
│   ├── scripts/                    # Build/utility scripts
│   └── package.json
│
├── devops/                         # Docker Compose infrastructure
│   ├── backend.compose.yml         # Payload CMS + MongoDB + Redis
│   ├── frontend.compose.yml        # SvelteKit frontend
│   ├── devops.compose.yml          # Traefik reverse proxy + Portainer
│   ├── traefik/
│   ├── mongo/
│   └── redis/
│   # ⚠️ PLANNED: Ofelia scheduler container (cron for ETG dump imports, Phase 6)
│
├── docs/                           # Architecture + API documentation
│   ├── ENDPOINT_ARCHITECTURE_RULES.md
│   ├── CITY_DATA_GET.md
│   ├── AIRLINE_DATA_GET.md
│   ├── AIRPORT_DATA_GET.md
│   ├── COUNTRY_DATA_GET.md
│   ├── FLIGHT_ROUTE_DATA_GET.md
│   ├── CACHE_MANAGEMENT_SYSTEM.md
│   └── travelpayouts/
│
└── ramis.code-workspace            # VSCode workspace config
```

---

## Directory Purposes

### `cms/src/collections/`
- **Purpose:** Payload CMS data model definitions — one directory per collection or global
- **Pattern:** Each has a `config.ts` exporting the collection/global configuration object
- **Collections** (document stores): Cities, Airlines, Airports, Countries, Blog/Articles, Blog/Categories, Media, Users, TravelpayoutsCache, AirRoutes, AirTickets, DirectionSlides, DirectionCategories, FlightsRoutePages. ⚠️ PLANNED: EtgHotels, EtgReviews, EtgPoi
- **Globals** (singleton documents): SiteGlobals, FlightsPage, FlightsRoutesPage, FlightsSearchPage, FlightsRouteDetailsPage, AirlinesPage, AirportsPage, CitiesPage, CountriesPage, HotelsPage, RailwaysPage, and variants
- **Key files:** `cms/src/payload.config.ts` registers all collections and globals

### `cms/src/fields/`
- **Purpose:** Reusable Payload field group definitions shared across collections
- **Key files:** `heroFields.ts`, `seoBlockFields.ts`, `imageFields.ts`, `socialFields.ts`, `airlineContactFields.ts`

### `cms/src/app/api/v1/`
- **Purpose:** Custom public REST API, versioned under `/api/v1/`
- **Pattern:** Each resource has a subdirectory; each HTTP method is a `route.ts` file
- **Shared utilities** live directly in `cms/src/app/api/v1/` (not in resource subdirectories)

### `cms/src/integrations/travelpayouts/`
- **Purpose:** Self-contained integration module for Travelpayouts/Aviasales API
- **Key files:** `index.ts` (barrel + provider auto-registration), `core/cache-manager.ts` (singleton CacheManager)

### `frontend/src/routes/`
- **Purpose:** SvelteKit file-based routing; each directory is a URL segment
- **File conventions:**
  - `+page.svelte` — page component
  - `+page.server.ts` — server-side load (runs only on server, has access to `locals`)
  - `+page.ts` — universal load (runs on server first request, then client navigation)
  - `+layout.svelte` — layout wrapper for child routes
  - `+layout.server.ts` — server layout load
  - `+server.ts` — API endpoint handler

### `frontend/src/lib/server/`
- **Purpose:** Server-only code (never bundled to client). All imports must be within server contexts.
- **Sub-modules:** `cms/` (Payload communication), `geo/` (IP geolocation)

### `frontend/src/lib/states/`
- **Purpose:** Svelte 5 `$state` reactive global stores, initialized from server-loaded data in `+layout.svelte`
- **Pattern:** Export a `$state` object, mutate directly (no store API)

### `frontend/src/lib/components/`
- **Purpose:** Reusable Svelte components, organized by feature/domain
- **Complex components** have their own subdirectory with `index.ts` or named `.svelte` file

---

## Key File Locations

### Entry Points
- `cms/src/payload.config.ts` — CMS configuration, plugins, DB, Redis, startup hook
- `frontend/src/hooks.server.ts` — Frontend request middleware chain
- `frontend/src/routes/+layout.server.ts` — Root layout data load (runs every page)
- `frontend/src/routes/+layout.svelte` — Root layout component

### Configuration
- `cms/src/payload.config.ts` — Payload CMS full config
- `cms/src/payload-types.ts` — Auto-generated TypeScript types (do not edit manually)
- `frontend/svelte.config.js` — SvelteKit config (Node adapter)
- `frontend/vite.config.ts` — Vite build config
- `frontend/tsconfig.json` — TypeScript config with path aliases
- `devops/backend.compose.yml` — CMS deployment (Payload + MongoDB + Redis)

### Core Logic
- `cms/src/integrations/travelpayouts/core/cache-manager.ts` — Three-tier cache implementation
- `cms/src/integrations/travelpayouts/providers/aviasales/index.ts` — Travelpayouts API provider
- `cms/src/integrations/travelpayouts/enrichment.ts` — IATA code → entity enrichment
- `cms/src/app/api/v1/page-request.ts` — Request validation utility
- `cms/src/app/api/v1/page-cache-utils.ts` — Cache-aside pattern helper
- `frontend/src/lib/server/geo/index.ts` — User geolocation resolution
- `frontend/src/lib/server/cms/api.ts` — Typed Payload SDK wrappers
- `frontend/src/lib/server/cms/flights.ts` — CMS Travelpayouts proxy client

### Types
- `cms/src/payload-types.ts` — Ground truth for all CMS entity types (auto-generated)
- `frontend/src/lib/server/cms/payload-types.ts` — Mirror of CMS types in frontend
- `frontend/src/lib/server/cms/flights-types.ts` — Flight API response types
- `frontend/src/lib/types.ts` — Client-shared types (UserGeo, UserPrefs, Currency, Locale)
- `frontend/src/app.d.ts` — SvelteKit `App.Locals` type augmentation

### Testing
- `frontend/src/lib/*.spec.ts` — Vitest unit tests co-located with source
- `frontend/src/lib/server/cms/*.spec.ts` — Server module tests
- `frontend/src/routes/**/*.spec.ts` — Route-level tests
- `frontend/e2e/` — Playwright end-to-end tests

---

## Naming Conventions

### Files
- **Payload collection configs:** `PascalCase/config.ts` (e.g., `Cities/config.ts`)
- **Svelte components:** `PascalCase.svelte` (e.g., `SearchForm.svelte`)
- **Svelte reactive state files:** `kebab-case.svelte.ts` (e.g., `search-form.svelte.ts`)
- **SvelteKit route files:** Fixed names: `+page.svelte`, `+page.server.ts`, `+page.ts`, `+layout.svelte`, `+server.ts`
- **Test files:** `*.spec.ts` (Vitest) co-located with source, or `*.test.ts`
- **TypeScript utility files:** `kebab-case.ts` (e.g., `page-request.ts`, `cache-manager.ts`)
- **Next.js route handlers:** `route.ts` in App Router directories

### Directories
- **CMS collections:** `PascalCase/` (e.g., `Airlines/`, `FlightsRoutePages/`)
- **Frontend routes:** `kebab-case` with `[slug]` for dynamic segments (e.g., `cities/[slug]/flights/`)
- **Frontend lib sub-modules:** `camelCase` or `kebab-case` (e.g., `server/cms/`, `lib/components/`)

### Symbols
- **Types/Interfaces:** `PascalCase` (e.g., `UserGeo`, `NormalizedFlight`)
- **Functions:** `camelCase` (e.g., `findInCollection`, `getCachedOrBuild`)
- **Constants:** `UPPER_SNAKE_CASE` (e.g., `HTTP_CACHE_TTL`, `PAGE_CACHE_TTL`)
- **Svelte components:** `PascalCase` in both filename and usage
- **Payload slugs (collection names):** `kebab-case` (e.g., `'cities'`, `'travelpayouts-cache'`, `'etg-hotels'`, `'etg-reviews'`, `'etg-poi'`)
- **Cache keys:** `entity-layer:param1:param2` all lowercase (e.g., `city-page-static:mow:ru`)

---

## Where to Add New Code

### New CMS Collection
1. Create directory: `cms/src/collections/MyEntity/`
2. Add `config.ts` with `CollectionConfig` export
3. Import and register in `cms/src/payload.config.ts` collections array
4. Regenerate types: `pnpm payload generate:types` in `cms/`

### New CMS Global (singleton page config)
1. Create directory: `cms/src/collections/MyEntityPage/`
2. Add `config.ts` with `GlobalConfig` export
3. Import and register in `cms/src/payload.config.ts` globals array
4. Add to `seoPlugin` arrays if SEO metadata is needed

### New CMS API Endpoint
1. Create directory under `cms/src/app/api/v1/my-resource/`
2. Add `route.ts` with `export async function GET(request: NextRequest)`
3. Use shared utilities: `parseAndValidatePageRequest`, `pageSuccessResponse`, `pageErrorResponse`, `buildCacheStatus`
4. Use `getCachedOrBuild` + `cacheManager` for any caching layers
5. Document in `docs/MY_RESOURCE_DATA_GET.md`

### New Frontend Route (Page)
1. Create directory: `frontend/src/routes/my-section/[slug]/`
2. Add `+page.server.ts` — fetch from CMS using `$lib/server/cms/api.ts` or `$lib/server/cms/flights.ts`
3. Add `+page.svelte` — render with data from load
4. Add `+page.ts` if client navigation needs parent data merging

### New Frontend API Endpoint
1. Add `+server.ts` to `frontend/src/routes/api/my-endpoint/`
2. Implement `export const GET: RequestHandler = async ({ request, locals }) => ...`

### New Svelte Component
- **Standalone:** `frontend/src/lib/components/MyComponent.svelte`
- **With sub-files:** `frontend/src/lib/components/MyComponent/MyComponent.svelte` + `index.ts`
- **Test:** Co-locate as `MyComponent.spec.ts`

### New Reusable Field Group (CMS)
- Add to `cms/src/fields/myFeatureFields.ts`
- Import and spread into collection field arrays

### Shared Utilities (Frontend)
- Server-only: `frontend/src/lib/server/` (appropriate sub-module)
- Both client/server: `frontend/src/lib/utils.ts` or new file in `frontend/src/lib/utils/`

### ETG Hotel Integration Code
- **ETG modules:** `cms/src/integrations/etg/<subdirectory>/` — types, utils, matchers, transformers, importers, providers, services, validators
- **ETG collections:** `cms/src/collections/EtgHotels/config.ts`, `EtgReviews/config.ts`, `EtgPoi/config.ts` — register in `payload.config.ts`
- **Hotel API routes:** `cms/src/app/api/v1/hotels/` — search, search-by-ids, sort, hotel page
- **Frontend hotel server modules:** `frontend/src/lib/server/cms/hotels.ts` — CMS hotel API client functions
- **Frontend hotel stores:** `frontend/src/lib/states/hotel-search.svelte.ts`, `hotel-page.svelte.ts`
- **Frontend hotel components:** `frontend/src/lib/components/Hotel*/` — HotelSearchForm, HotelCard, HotelGallery, HotelRoomRates, HotelAmenities, HotelReviews, HotelNearby

---

## Special Directories

### `cms/src/payload-types.ts`
- **Purpose:** Auto-generated TypeScript type definitions for all Payload collections and globals
- **Generated:** Yes — run `pnpm payload generate:types` in `cms/`
- **Committed:** Yes
- **Do not edit manually**

### `frontend/src/lib/server/cms/payload-types.ts`
- **Purpose:** Mirror of CMS generated types, available to the SvelteKit server-side code
- **Generated:** Manually copied/synced from CMS
- **Committed:** Yes

### `cms/media/`
- **Purpose:** Local media upload storage (development only)
- **Production:** S3 storage via `@payloadcms/storage-s3` plugin

### `frontend/build/`
- **Purpose:** SvelteKit production build output
- **Generated:** Yes — `pnpm build`
- **Committed:** No (gitignored)

### `devops/`
- **Purpose:** Docker Compose files for all services: Payload CMS, MongoDB, Redis, SvelteKit frontend, Traefik reverse proxy
- **Key files:**
  - `backend.compose.yml` — CMS + MongoDB + Redis
  - `frontend.compose.yml` — SvelteKit
  - `devops.compose.yml` — Traefik + Portainer

### `.planning/`
- **Purpose:** Project planning and codebase analysis documents
- **Generated:** Yes — by GSD planning tools
- **Committed:** Yes

---

*Structure analysis: 2026-03-08, updated 2026-04-11 (ETG hotel integration)*
