---
phase: 07-hotel-search-api
plan: 02
subsystem: cms/api
tags: [hotel-search, etg, payload, next-api-route, caching]
dependency_graph:
  requires: [07-01]
  provides: [GET /api/v1/hotels/search]
  affects: [cms/src/app/api/v1/hotels/search/route.ts]
tech_stack:
  added: []
  patterns: [payload.find batch lookup, cachedJsonResponse TTL, SerpRequestParams object]
key_files:
  created:
    - cms/src/app/api/v1/hotels/search/route.ts
  modified: []
decisions:
  - etgHotelId stored as number in MongoDB but ETG hids are strings — use String(h.etgHotelId) as map key
  - Hotels missing from CMS collection appear in response with hotel null (not filtered out)
  - cachedJsonResponse(body, 900) sets s-maxage=900 on the CDN-facing Cache-Control header
metrics:
  duration: ~5 minutes
  completed: 2026-03-09
  tasks_completed: 2
  files_created: 1
---

# Phase 07 Plan 02: Hotel Search Route Implementation Summary

**One-liner:** GET /api/v1/hotels/search integrating ETG SERP with Payload CMS hotel enrichment and s-maxage=900 cache headers.

## Route File

`cms/src/app/api/v1/hotels/search/route.ts`

### Exports
- `dynamic = 'force-dynamic'` — opt out of Next.js static caching
- `GET(request: NextRequest): Promise<NextResponse>` — main handler

### Key Logic (5 steps)

1. **Param validation** — checks `cityCode`, `checkin`, `checkout`, `adults`; returns 400 `MISSING_PARAMS` if any missing
2. **City lookup** — `payload.find({ collection: 'cities', where: { iataCode: { equals: cityCode } } })` → reads `etgRegionId` from document root
3. **ETG SERP call** — `hotelProvider.searchSerp(SerpRequestParams)` with full params object (not just regionId)
4. **Hotels enrichment** — batch `payload.find({ collection: 'hotels', where: { etgHotelId: { in: hids } } })`, builds `Map<string, EnrichedHotel>` using `String(h.etgHotelId)` as key
5. **Response** — `cachedJsonResponse(body, 900)` → `Cache-Control: public, s-maxage=900, stale-while-revalidate=1800`

## Test Results

**3/3 hotels-search integration tests GREEN:**
- ✓ returns 400 when required params are missing
- ✓ returns 200 with correct response shape for valid params
- ✓ sets Cache-Control s-maxage=900 on successful response

**Total passing:** 153 tests (≥ 150 required, no regressions)

**Pre-existing failure:** `tests/int/api.int.spec.ts` — hook timeout due to `ECONNREFUSED 127.0.0.1:6379` (Redis not available in test environment). This is unrelated to Plan 02 changes.

## TypeScript Compile Result

`pnpm tsc --noEmit` — no errors in `hotels/search/route.ts`. Pre-existing errors in `src/integrations/etg/scripts/import-hotels*.ts` (missing `mongodb` type declarations) are unrelated.

## Deviations from Plan

### etgHotelId String/Number Coercion (as documented in plan)

The plan explicitly called out that `etgHotelId` is stored as a **number** in MongoDB while ETG `hids` from `searchSerp` are **strings**. The test mock confirms this pattern:

```typescript
// Mock returns etgHotelId as string 'test_hotel'
{ etgHotelId: 'test_hotel', ... }
// ETG SERP returns hid: 'test_hotel'
{ hid: 'test_hotel', ... }
```

The `hotelMap.set(String(h.etgHotelId), ...)` cast ensures the lookup `hotelMap.get(r.hid)` works correctly regardless of the stored type.

**No other deviations** — plan executed exactly as written.
