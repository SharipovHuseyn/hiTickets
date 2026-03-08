# Phase 07 Plan 01: Hotels Search — RED Integration Test Stubs

## What Was Written

**File:** `cms/tests/int/hotels-search.int.spec.ts`

Three integration test stubs covering the API contract for `GET /api/v1/hotels/search`:

1. **"returns 400 when required params are missing"** — calls route with no query params, asserts `status=400`, `body.success===false`, `body.error.message` is truthy
2. **"returns 200 with correct response shape for valid params"** — calls route with `?cityCode=MSK&checkin=2026-06-01&checkout=2026-06-03&adults=2`, asserts `status=200`, full response shape (`success`, `meta`, `data.hotels[]`, `data.currency`), HotelCard shape (`hid`, `rate`, `hotel`)
3. **"sets Cache-Control s-maxage=900 on successful response"** — same valid request, asserts `Cache-Control` header contains `s-maxage=900`

## Mock Shapes Used

### `@/integrations/etg` — `hotelProvider.searchSerp`
```typescript
vi.mock('@/integrations/etg', () => ({
  hotelProvider: {
    searchSerp: vi.fn(async () => [
      { hid: 'test_hotel', name: 'Test Hotel', stars: 4, price: 150, currency: 'USD', matchHash: 'abc123' },
    ]),
  },
}))
```

### `payload` — `getPayload().find` with two collection branches
- `collection: 'cities'` + `where.iataCode.equals: 'MSK'` → `{ docs: [{ iataCode: 'MSK', etgRegionId: 12345 }] }`
- `collection: 'hotels'` + `where.etgHotelId.in: ['test_hotel']` → `{ docs: [{ etgHotelId: 'test_hotel', name: 'Test Hotel CMS', starRating: 4, photos: [{ url: '...' }] }] }`
- Other queries → `{ docs: [] }`

### `@payload-config`
```typescript
vi.mock('@payload-config', () => ({ default: {} }))
```

## RED Status Confirmed

**Failure mode:** `Failed to resolve import "@/app/api/v1/hotels/search/route"` — Vite/Vitest's `import-analysis` plugin rejects the dynamic import at transform time because the route file does not yet exist.

**Test output:**
```
FAIL  tests/int/hotels-search.int.spec.ts
Error: Failed to resolve import "@/app/api/v1/hotels/search/route" from "tests/int/hotels-search.int.spec.ts". Does the file exist?
```

All 3 tests in the file are RED. All 150 other tests remain green — no regression.

**Commit:** `ba445cb` — `test(07-01): add RED integration test stubs for hotels/search`

## Deviations from Plan

None. The test file follows the exact pattern from `country-cards.int.spec.ts`:
- Same mock structure (`vi.mock` at top level, `beforeEach(() => vi.resetModules())`, `makeRequest()` helper, dynamic imports inside each test)
- Same file layout and describe block style
- All three test cases copied verbatim from plan spec
