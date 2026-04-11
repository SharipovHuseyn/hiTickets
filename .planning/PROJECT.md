# RAMIS — Hotel Integration (ETG Affiliate API)

## What This Is

Travel portal (hitickets.ru) extending its existing flights section with hotels. The CMS integrates with the Emerging Travel Group (ETG) Affiliate API to serve hotel search and hotel page data to the SvelteKit frontend. Same architecture as flights: CMS is the API gateway, the frontend never talks to ETG directly.

## Core Value

Users can search hotels in any city with dates and guests, view hotel details with live rates, and click through to Ostrovok/ETG to book — all served through a fast, cached CMS API with locale-aware responses.

## Requirements

### Validated

- ✓ CMS acts as API gateway — frontend communicates only with CMS, never with external APIs directly
- ✓ Redis L1 + MongoDB L2 caching infrastructure exists (`CacheManager` singleton)
- ✓ `Cities` and `Countries` Payload collections exist (IATA + ISO codes)
- ✓ `Hotels*` page globals exist in Payload (HotelsPage, HotelsSearchPage, HotelsHotelDetailsPage)
- ✓ Sandbox ETG API keys available

### Active

- [ ] ETG provider in CMS integration layer (HTTP Basic Auth, rate limiting)
- [ ] `Hotels` Payload collection for static hotel data from ETG dump
- [ ] ETG `region_id` field added to `Cities` and `Countries` collections
- [ ] ETG regions dump processing → map ETG regions to existing Cities/Countries
- [ ] Initial full hotel dump ingestion → populate `Hotels` collection
- [ ] Daily incremental hotel dump update job
- [ ] CMS API endpoint: hotel search by city/region (POST → ETG SERP)
- [ ] CMS API endpoint: hotel page with live rates (GET → ETG hotelpage)
- [ ] Affiliate redirect link builder (to Ostrovok/ETG booking page)
- [ ] Localization contract: backend locales come from Payload `localization` config; import supports all locales or explicit admin-selected locale

### Out of Scope

- In-house booking flow (card input, prebook, booking process) — affiliate redirect only
- ETG booking/post-booking/documents API — not needed for affiliate model
- Hotel reviews dump — v2
- Points of interest dump — v2
- Real-time suggest/autocomplete from ETG — v2 (city lookup via existing Cities collection)

## Context

**Existing architecture to mirror:**

```
cms/src/integrations/travelpayouts/   ← Aviasales (flights) provider
  core/cache-manager.ts               ← CacheManager singleton (reuse)
  core/http-client.ts                 ← Base HTTP client (extend)
  providers/aviasales/                ← Pattern to follow for ETG
  providers/base-provider.ts          ← Extend this

cms/src/app/api/v1/
  travelpayouts/flights/route.ts      ← Pattern for new /hotels/ routes
```

**ETG API fundamentals:**
- Base URL: `https://api.worldota.net` (production), `https://api-sandbox.worldota.net` (sandbox)
- Auth: HTTP Basic Auth — `KEY_ID:API_KEY` credentials
- Rate limiting: per-endpoint, exposed via response headers
- Key endpoints used in v1:
  - `POST /api/b2b/v3/search/serp/region/` — hotel search by region (synchronous, up to 100s timeout)
  - `POST /api/b2b/v3/hotel/page/` — hotel page with current rates
  - `POST /api/b2b/v3/hotel/dump/` — full hotel static dump
  - `POST /api/b2b/v3/hotel/incremental_dump/` — daily incremental hotel updates
  - `POST /api/b2b/v3/region/dump/` — regions catalog dump

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Affiliate redirect (not in-house booking) | Reduces complexity dramatically; ETG booking flow requires credit card tokenization, prebook, webhook handling — out of scope for v1 | — Pending |
| Live search: Redis L1 only (no MongoDB L2) | Hotel rates expire in minutes, not hours. Storing in MongoDB L2 adds writes with no benefit — rates are stale before they'd be reused from cold storage | ✓ Locked |
| Static hotel data: Hotels Payload collection (not cache) | Hotel names/photos/descriptions change on ETG's schedule (dump), not per-request. Primary source of truth in MongoDB, updated via scheduled jobs | ✓ Locked |
| ETG region_id as field on existing Cities/Countries | Avoids a separate mapping table. Cities collection already has coordinates, IATA code, ISO country code — ETG region_id is one more identifier for the same entity | ✓ Locked |
| Dump strategy: full dump once + daily incremental | ETG's documented integration pattern. Full dump ~gigabytes processed as background job; incremental keeps Hotels collection fresh without re-downloading everything | ✓ Locked |

## Caching Architecture

### Static data (persistent, not cache)

| Data | Storage | Update mechanism |
|------|---------|-----------------|
| Hotel names, photos, stars, coords, amenities | `Hotels` Payload collection (MongoDB) | Initial full dump + daily incremental ETG dump |
| ETG region IDs | `etgRegionId` field on `Cities` + `Countries` | ETG regions dump, one-time + periodic |

### Live data (Redis L1 cache only, no MongoDB L2)

| Request type | Cache key | TTL |
|---|---|---|
| Hotel search (SERP) | `regionId + checkin + checkout + guests + currency + residency` | 15 min |
| Hotel page (hotelpage) | `hid + checkin + checkout + guests + currency` | 10 min |

**Why no L2 for hotels:** Hotel rates are real-time availability data. A rate cached 30+ minutes ago may no longer be bookable. MongoDB L2 makes sense for flight prices (stable for hours/days) but not for hotel availability.

### Localization contract

- Backend source of truth for supported locales: Payload CMS `localization` config.
- ETG import scripts must support two modes: process all configured locales or process one explicitly selected locale.
- Seed/import flow must preserve localized values per locale key and avoid overwriting other locale values in single-locale runs.
- Frontend sends `locale`; CMS validates against Payload config and returns localized fields for the requested locale (with default fallback).

### Request flow

**Search:**
```
Frontend → CMS /api/v1/hotels/search?city=IST&checkin=…&checkout=…&guests=…&locale=…
  → Cities collection → get etgRegionId
  → Redis L1 check (TTL: 15min)
      miss → ETG POST /search/serp/region/
           → enrich each hid with Hotels collection (name, stars, photos)
           → store in Redis L1
  → return to frontend
```

**Hotel page:**
```
Frontend → CMS /api/v1/hotels/[hid]/page?checkin=…&checkout=…&guests=…&locale=…
  → Redis L1 check (TTL: 10min)
      miss → [parallel]
              ETG POST /hotel/page/ (live rates)
              Hotels collection (static data: name, description, photos, amenities)
           → merge live + static
           → store in Redis L1
  → return to frontend
```

## Constraints

- **Tech stack**: TypeScript, Next.js App Router, Payload CMS v3, MongoDB, Redis — no new infrastructure
- **Pattern**: Follow existing provider/cache/route pattern from Aviasales integration exactly
- **Auth**: ETG HTTP Basic Auth (KEY_ID:API_KEY) via new env vars `ETG_KEY_ID`, `ETG_API_KEY`
- **Dump processing**: Must not block the web server — background script (`tsx`) same pattern as existing seeds
- **Booking**: Affiliate redirect only — no in-house payment processing

---
*Last updated: 2026-03-08 after initialization*
