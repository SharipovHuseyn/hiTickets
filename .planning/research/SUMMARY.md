# Research Summary: RAMIS — Hotel Integration (ETG Affiliate API)

**Domain:** Hotel search portal with affiliate redirect booking model
**Researched:** 2026-03-08
**Overall confidence:** HIGH (stack is fixed; ETG docs are official and current)

---

## Executive Summary

RAMIS extends hitickets.ru (an existing flights portal) with hotel search, powered by the ETG (Emerging Travel Group / WorldOTA) Affiliate API. The architecture is already decided and constrained: TypeScript, Next.js App Router, Payload CMS v3, MongoDB, Redis — and a clear provider/cache pattern to follow from the existing Aviasales/Travelpayouts integration.

The integration has three distinct workstreams that must be sequenced carefully. First, static data must be established: ETG region IDs must be mapped to existing `Cities`/`Countries` documents, and the `Hotels` collection must be populated from ETG's full hotel dump (~millions of records). Only after this static foundation is in place can live search work. Second, the live search layer — SERP (hotel list with rates) and HP (hotel page with bookable rates) — can be built and wired to new CMS API routes. Third, the data must stay fresh via daily incremental dump jobs.

The most critical technical risks are: (1) dump decompression format — ETG dumps are **Zstd** (`.zst`), not gzip; (2) Payload's ORM is unsuitable for bulk upsert at scale — raw MongoDB `bulkWrite` is required; (3) the ETG API has specific caching restrictions (hotelpage must not be cached in MongoDB L2); and (4) the affiliate pricing correctness depends on always passing `residency` and correctly handling non-included taxes. All four risks are well-understood and have clear prevention strategies documented in PITFALLS.md.

The feature scope is appropriately constrained for v1: search by city, results list with SERP prices, hotel detail page with live rates, and a single affiliate CTA redirecting to Ostrovok. Maps, reviews, price calendars, and wishlists are explicitly deferred to v2.

---

## Key Findings

**Stack:** Fully locked — Next.js / Payload CMS v3 / MongoDB / Redis. Add only `fzstd` for Zstd decompression.

**Architecture:** CMS acts as API gateway; frontend never calls ETG directly. Follow the existing Aviasales provider/cache/route pattern exactly. Two-tier storage: MongoDB for static hotel data (dump-based), Redis L1 only for live rates (SERP 15min TTL, HP 10min TTL).

**Critical pitfall:** ETG dump files are Zstd-compressed (`.zst`), not gzip. Node.js `zlib` cannot decompress them. Use `fzstd`.

---

## Implications for Roadmap

Based on research, recommended phase structure:

1. **Foundation: ETG Provider + Region Mapping**
   - Build the `ETGProvider` class following the `BaseProvider` pattern
   - Add `etgRegionId` to `Cities` and `Countries` collections in Payload
   - Process the ETG regions dump to populate `etgRegionId` on existing cities
   - This phase creates the minimum viable data layer for search to work
   - Avoids: IP whitelist gotcha (establish credentials early), `region_id` confusion
   - *Pitfall flag:* IP whitelist must be submitted before any production calls

2. **Data Foundation: Hotel Dump Import**
   - Create the `Hotels` Payload collection schema
   - Write a `tsx` background script for full dump import using MongoDB `bulkWrite`
   - Write daily incremental dump update job with missed-run detection and alerting
   - This phase is a prerequisite for SERP enrichment (hotel names/photos in results)
   - Avoids: Zstd decompression trap, Payload bulk upsert performance trap, dump URL expiry trap
   - *Pitfall flag:* Use `fzstd`, not `zlib`. Use `bulkWrite`, not Payload ORM. Re-fetch URL before each download.

3. **Live Search: SERP + Hotel Page API Routes**
   - CMS route: `POST /api/v1/hotels/search` → ETG SERP → Redis L1 cache → enrich from Hotels collection
   - CMS route: `GET /api/v1/hotels/[hid]/page` → parallel ETG HP + Hotels collection → Redis L1 cache
   - Affiliate redirect link builder with `marker` param
   - Avoids: hotelpage L2 caching trap, `search_hash` vs `match_hash` confusion, `residency` omission, tax display errors
   - *Pitfall flag:* `match_hash` (not `search_hash`) used in HP call. Never cache HP in MongoDB.

4. **Frontend Integration**
   - SvelteKit pages consuming new CMS hotel API routes
   - SERP page, hotel detail page, search form with city autocomplete from existing `Cities` collection
   - Affiliate CTA with pre-filled Ostrovok deep-link

**Phase ordering rationale:**
- Foundation (provider + regions) must come before everything — no search works without `etgRegionId` on cities
- Dump import comes before live search — SERP results need hotel names/photos from the `Hotels` collection for a useful UI
- Live search before frontend — API must exist before it can be consumed
- Dump jobs are background processes and can be developed in parallel with the API routes, but the initial full import must complete before the search routes are useful

**Research flags for phases:**
- Phase 1: Needs care around IP whitelisting timeline — plan for sandbox-only development until whitelist confirmed
- Phase 2: Dump processing is the highest-risk phase technically (Zstd, bulk write, streaming NDJSON) — deserves its own plan with explicit test criteria
- Phase 3: ETG error mapping (especially `hotels_not_found` as 200 empty result) needs explicit test cases
- Phase 4: Standard SvelteKit patterns, low risk, unlikely to need deep research

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Fully constrained by existing codebase; no technology choices needed |
| Features | HIGH | ETG API docs are official and current; PROJECT.md clearly defines scope |
| Architecture | HIGH | Pattern is established (Aviasales integration); explicitly documented in PROJECT.md |
| Pitfalls | HIGH | Derived from official ETG docs, Next.js docs, Payload docs — not speculation |
| Affiliate link format | MEDIUM | Ostrovok partner link format from docs; exact `marker` ID and slug format need confirmation with account manager |

---

## Gaps to Address

- **Affiliate marker ID:** The `marker` (partner tracking ID) for Ostrovok attribution is not in any researched doc. Must be obtained from ETG/Ostrovok account manager before frontend CTA is implemented.
- **Affiliate link slug format:** Whether the Ostrovok hotel URL uses `hid` directly or a separate slug requires confirmation. If slug lookup is needed, this adds a mapping step.
- **Redis key strategy for SERP:** SERP responses for popular cities can be 500KB–2MB. If Redis memory becomes a concern in production, a key redesign (store hotel IDs only, fetch static data from MongoDB on hit) may be needed — but this is a v1+ optimization, not a blocker.
- **Dump scheduling:** The cron mechanism is unspecified (system cron, Payload scheduled job, platform scheduler). This needs a decision at the start of Phase 2 based on the deployment environment.
- **ETG `top` vs `preferable` dump inventory flag:** `top` = top 500K hotels by paid bookings; `preferable` = hotels with availability in last 6 months. For initial import, `top` is recommended to limit scope. Full inventory can be added later.
