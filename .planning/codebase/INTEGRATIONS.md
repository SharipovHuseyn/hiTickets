# External Integrations

**Analysis Date:** 2026-03-08
**Updated:** 2026-04-11 (ETG hotel integration)

## APIs & External Services

### Travel Data

**Travelpayouts / Aviasales Data API:**
- Purpose: Flight price data, cheap tickets, calendars, popular directions, affiliate deeplinks
- SDK/Client: Custom HTTP client (`cms/src/integrations/travelpayouts/core/http-client.ts`)
- Auth: `TRAVELPAYOUTS_TOKEN` env var (passed as query param per API spec)
- Affiliate: `TRAVELPAYOUTS_MARKER` (appended to `aviasales.ru` search URLs)
- Base URL: `TRAVELPAYOUTS_BASE_URL` (default: `https://api.travelpayouts.com`)
- Endpoints used (defined in `cms/src/integrations/travelpayouts/providers/aviasales/endpoints.ts`):
  - `GET /aviasales/v3/prices_for_dates` - Prices for specific dates (preferred)
  - `GET /aviasales/v3/grouped_prices` - Grouped prices / calendar
  - `GET /aviasales/v3/get_latest_prices` - Latest prices
  - `GET /aviasales/v3/get_special_offers` - Special offers
  - `GET /aviasales/v3/get_popular_directions` - Popular directions to a city
  - `GET /v2/prices/month-matrix` - Month price calendar
  - `GET /v1/city-directions` - Popular directions by IATA city code
  - `GET /whereami` - Geolocation by IP (used by frontend geo service)
- Integration layer: `cms/src/integrations/travelpayouts/` - provider registry, cache manager, rate limiter, HTTP client with retries
- Transforms: `cms/src/integrations/travelpayouts/providers/aviasales/transformers.ts`

**Tutu.ru (Railways suggestions via Travelpayouts):**
- Purpose: Railway station/route suggestions
- Client: Shared Travelpayouts HTTP client with separate config
- Auth: `TRAVELPAYOUTS_TOKEN` (shared token)
- Base URL: `TUTU_BASE_URL` (default: `https://suggest.travelpayouts.com`)
- Config: `cms/src/integrations/travelpayouts/config.ts` → `getTutuConfig()`

**Yandex Rasp (Schedules) API:**
- Purpose: Enrich airport data with Yandex station codes during seeding/data import
- Client: Native `fetch` with AbortController timeout
- Auth: `YANDEX_RASP_API_KEY` env var
- Base URL: `https://api.rasp.yandex.net/v3.0/`
- Endpoint: `GET /v3.0/schedule/?station={iata}&system=iata&format=json`
- Usage: Called in Payload afterChange hooks for Airports collection
- Source: `cms/src/collections/Airports/utils/fetchYandexCode.ts`

**Travelpayouts `/whereami` (Geolocation):**
- Purpose: Detect user city/country from IP address for default search origin
- Client: Native `fetch` with 5s timeout (`AbortSignal.timeout`)
- Auth: None (public endpoint)
- Called from: `frontend/src/lib/server/geo/index.ts` → `fetchTravelpayoutsGeo()`
- Fallback chain: Travelpayouts → Cloudflare/Traefik headers → CMS city lookup → hardcoded default (Istanbul/IST)

**ETG / Worldota (Emerging Travel Group) — Affiliate Hotel API v3:** ⚠️ PARTIALLY IMPLEMENTED
- Purpose: Hotel search, hotel static data (dumps), reviews, POI, affiliate deep-links to Ostrovok
- SDK/Client: Custom HTTP client (`cms/src/integrations/etg/core/http-client.ts`) ✅ IMPLEMENTED
- Auth: Basic HTTP auth — `Authorization: Basic base64(ETG_KEY_ID:ETG_API_KEY)` (per ETG spec)
- Config: `cms/src/integrations/etg/config.ts` ✅ IMPLEMENTED
- Sandbox URL: `https://api-sandbox.worldota.net` (default — no IP whitelist needed)
- Production URL: `https://api.worldota.net` (requires IP whitelist — see STATE.md blockers)
- Affiliate marker: `ETG_MARKER` — appended to Ostrovok deep-links
- **Model:** Affiliate only — no booking flow. Users redirected to Ostrovok for booking.
- **Content policy:** ETG internal content (photos, descriptions, reviews) cannot be search-indexed or used for SEO. TripAdvisor reviews cannot be shared.
- Endpoints planned:
  - **Static Content (dump import):**
    - `POST /api/b2b/v3/hotel/info/dump/` — Full hotel dump (~2M hotels, Zstd-compressed JSONL, weekly update)
    - `POST /api/b2b/v3/hotel/info/incremental_dump/` — Incremental hotel dump (daily changes, JSON body: `language` required)
    - `POST /api/b2b/v3/hotel/region/dump/` — Regions dump (cities/countries mapping)
    - `POST /api/b2b/v3/hotel/reviews/dump/` — Full reviews dump (weekly, per language, no TripAdvisor)
    - `POST /api/b2b/v3/hotel/incremental_reviews/dump/` — Incremental reviews dump
    - `POST /api/b2b/v3/hotel/poi/dump` — POI dump (nearby points of interest per hotel)
    - `POST /api/b2b/v3/hotel/static/` — Static taxonomy data (meals, amenities, etc. — monthly refresh)
  - **Live Search (proxied at request time):**
    - `POST /api/b2b/v3/search/serp/region/` — Search hotels by region ID (SERP)
    - `POST /api/b2b/v3/search/serp/hotels/` — Search hotels by hotel IDs (max 200)
    - `POST /api/b2b/v3/search/serp/region/sort/` — Sort SERP results (price/popularity/stars/reviews)
    - `POST /api/b2b/v3/search/hp/` — Hotel page with rates (uses `match_hash`)
  - **Not used:** `multicomplete` (local Cities DB used instead), `prebook`, `booking/*`, `cancel`, `voucher`, `webhooks` — affiliate model, no own booking
- Integration layer: `cms/src/integrations/etg/` — config, HTTP client, types, transformers, importers, providers, scripts
- Key constraints:
  - All ETG endpoints use POST with JSON body (not GET with query params)
  - Dump download links expire after 1 hour — must re-request API for fresh link
  - `residency` parameter required for search (affects pricing/availability)
  - `book_hash` from HP response must be preserved for Ostrovok deep-link
  - `is_package = true` rates cannot show standalone hotel price
  - Sandbox: limited to 4 region IDs (2011, 2395, 2734, 6053839), reviews in `en` only

## Data Storage

### Databases

**MongoDB:**
- Provider: Self-hosted (`mongo:latest` image)
- Connection: `DATABASE_URI` env var (format: `mongodb://user:pass@host:27017/payloadcms`)
- Client: `@payloadcms/db-mongodb` (mongooseAdapter) → `cms/src/payload.config.ts`
- Managed by: Payload CMS (collections + migrations)
- Data: All CMS content — Cities, Countries, Airports, Airlines, FlightsRoutePages, Blog, TravelpayoutsCache, etc.
- Port: 27017 (exposed in `devops/backend.compose.yml`)
- Volume: `mongo_data` (external Docker volume)
- Config: `devops/mongo/mongodb.conf`

### Caching

**Redis:**
- Provider: Self-hosted (`redis:8.2-alpine` image)
- Connection: `REDIS_URL` env var (format: `redis://:password@host:6379`)
- Clients:
  1. `@payloadcms/kv-redis` - Payload internal KV (locks, upload caching), key prefix: `payload-kv`
  2. `redis` ^5.10.0 (direct) - Travelpayouts API response cache (L1), managed by `cms/src/integrations/travelpayouts/core/redis-client.ts`
- Fallback: In-memory `Map` when Redis is unavailable (`cms/src/integrations/travelpayouts/core/cache-manager.ts`)
- Cache architecture: Two-level
  - L1: Redis (or in-memory) — fast, short TTL, Travelpayouts API responses
  - L2: MongoDB `TravelpayoutsCache` collection — persistent, longer TTL
  - Page endpoints use only L1 (flag: `disableL2`)
- Volume: `redis_data` (external Docker volume)

### File Storage

**S3-Compatible Object Storage:**
- Purpose: Payload CMS media uploads (images, files)
- Client: `@payloadcms/storage-s3` plugin + `@aws-sdk/client-s3` / `@aws-sdk/lib-storage`
- Config in `cms/src/payload.config.ts` → `s3Storage()`
- Bucket path prefix: `hitickets/media`
- Env vars: `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`
- `S3_ENDPOINT` supports custom endpoints (compatible with non-AWS providers like MinIO, Selectel, etc.)
- `forcePathStyle: true` — indicates non-AWS S3-compatible storage

## Authentication & Identity

**Payload CMS Auth:**
- Provider: Payload built-in (JWT-based)
- Secret: `PAYLOAD_SECRET` env var
- Users collection: `cms/src/collections/Users/config.ts`
- Scope: CMS admin panel access only; frontend is fully unauthenticated (public content delivery)

**No end-user authentication** — the frontend (`frontend/`) serves public pages only; no login/registration flow exists.

## Geolocation (Infrastructure-level)

**Cloudflare Headers (Optional/Passthrough):**
- If traffic routes through Cloudflare, these headers are read by `frontend/src/lib/server/geo/extract-ip.ts`:
  - `cf-connecting-ip` — client IP
  - `cf-ipcountry` — country code
  - `cf-ipcity` — city name
  - `cf-region`, `cf-timezone`
- Traefik alternative: `x-forwarded-for`, `x-geo-country`, `x-geo-city`

**IP Geolocation Resolution (Server Hook):**
- Handled in `frontend/src/hooks.server.ts` (runs on every request)
- Result cached in `userGeo` cookie (1 hour TTL)
- Source: `frontend/src/lib/server/geo/`

## Monitoring & Observability

**Reverse Proxy / Access Logs:**
- Traefik logs all access: `/var/log/traefik/access.log` (common format)
- Traefik error log: `/var/log/traefik/traefik.log` (INFO level)
- Config: `devops/traefik/traefik.yaml`

**Error Tracking:**
- Not detected (no Sentry, Datadog, or similar SDK found)

**Logs:**
- `console.log` / `console.error` throughout both apps
- Payload uses `payload.logger` internally (Pino-based)

## CI/CD & Deployment

**Hosting:**
- Custom VPS with Docker Compose
- Domain: `hitickets.ru` (frontend: `dev.hitickets.ru`, CMS: `cms.hitickets.ru`, Traefik: `traef.dev.hitickets.ru`)
- TLS: Let's Encrypt via Traefik `tlsChallenge` (`devops/traefik/traefik.yaml`)

**Container Management:**
- Portainer UI at `port.dev.hitickets.ru` (port 9000)

**CI Pipeline:**
- None detected — no GitHub Actions workflow files found (`.github/` only contains `copilot-instructions.md`)

**Build:**
- CMS: `pnpm run build` → Next.js standalone output → `node server.js`
- Frontend: `pnpm run build` → SvelteKit Node adapter → `node build`
- Both use multi-stage Dockerfiles with non-root users

## Webhooks & Callbacks

**Incoming:**
- None detected

**Outgoing:**
- None detected (no outgoing webhook configuration found)

## Affiliate / Deeplinks

**Aviasales (Travelpayouts):**
- Search deeplink format: `https://www.aviasales.ru/search/{origin}{DDMM}{destination}{DDMM}1?marker={TRAVELPAYOUTS_MARKER}`
- Booking URL: `https://www.aviasales.ru{link}?marker={TRAVELPAYOUTS_MARKER}`
- Builder functions: `cms/src/integrations/travelpayouts/providers/aviasales/endpoints.ts` → `buildSearchUrl()`, `buildBookingUrl()`

**Ostrovok (ETG):** ⚠️ PLANNED
- Deep-link format: TBD (ETG blocker: Ostrovok deep-link format not yet confirmed — see STATE.md)
- Affiliate marker: `ETG_MARKER` env var
- Builder: `cms/src/integrations/etg/utils/affiliate-url-builder.ts` (planned Phase 9)
- Model: Affiliate redirect only — no booking/payment processing on RAMIS side

## Environment Configuration

**Required env vars (CMS):**
- `DATABASE_URI` — MongoDB connection string
- `PAYLOAD_SECRET` — JWT secret
- `TRAVELPAYOUTS_TOKEN` — Travelpayouts API token

**Optional env vars (CMS):**
- `YANDEX_RASP_API_KEY` — Yandex Rasp enrichment (airport data only)
- `TRAVELPAYOUTS_MARKER` — Affiliate marker (flights)
- `TRAVELPAYOUTS_BASE_URL` — Travelpayouts base URL
- `TUTU_BASE_URL` — Tutu railways base URL (default: `https://suggest.travelpayouts.com`)
- `CACHE_ENABLED`, `CACHE_DEFAULT_TTL` — Cache toggles
- `REDIS_URL` — Redis connection string (optional; falls back to in-memory)
- `GEO_DETECTION_ENABLED` — Toggle geo detection
- `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT` — Media storage
- `ETG_KEY_ID` — ETG API key ID (Basic auth username)
- `ETG_API_KEY` — ETG API key (Basic auth password)
- `ETG_BASE_URL` — ETG base URL (default: `https://api-sandbox.worldota.net`)
- `ETG_MARKER` — ETG affiliate marker for Ostrovok deep-links

**Required env vars (Frontend):**
- `PAYLOAD_API_URL` — CMS REST API URL (e.g., `http://payload:3000/api`)

**Optional env vars (Frontend):**
- `S3_ENDPOINT` — S3 endpoint for media asset URLs
- `BODY_SIZE_LIMIT` — SvelteKit body size limit

**Secrets location:**
- Local dev: `cms/.env`, `frontend/.env` (gitignored)
- Production: Injected via Docker Compose environment from host `.env` (`devops/.env`)

---

*Integration audit: 2026-03-08, updated 2026-04-11*
