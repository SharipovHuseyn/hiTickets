# Testing Patterns

**Analysis Date:** 2026-03-08
**Updated:** 2026-04-12 (Phase 11 hotel search tests)

## Test Frameworks

### CMS (`cms/`)

**Runner:** Vitest 4.x
- Config: `cms/vitest.config.mts`
- Environment: `jsdom`
- Setup file: `cms/vitest.setup.ts`
- Plugins: `@vitejs/plugin-react`, `vite-tsconfig-paths`
- Path alias: `@/` → `cms/src/`

**Playwright E2E:**
- Config: `cms/playwright.config.ts`
- E2E tests: `cms/tests/e2e/`

**Run Commands:**
```bash
# CMS — integration + unit (vitest)
pnpm run test:int

# CMS — E2E (playwright)
pnpm run test:e2e

# CMS — all
pnpm run test
```

### Frontend (`frontend/`)

**Runner:** Vitest 3.x with dual project config
- Config: `frontend/vite.config.ts` (inline `test` block)
- Two test projects:
  - `client`: browser environment (Playwright + Chromium), includes `*.svelte.spec.ts`
  - `server`: Node environment, includes all other `*.spec.ts` / `*.test.ts`
- `requireAssertions: true` — every test must have at least one assertion

**Playwright E2E:**
- Config: `frontend/playwright.config.ts`
- E2E tests: `frontend/e2e/`

**Run Commands:**
```bash
# Frontend — unit + server tests
npm run test:unit

# Frontend — E2E
npm run test:e2e

# Frontend — all
npm run test
```

---

## Test File Organization

### CMS

**Location:** Separate `cms/tests/` directory — NOT co-located with source

```
cms/tests/
├── unit/
│   ├── travelpayouts/
│   │   ├── aviasales/
│   │   │   └── transformers.spec.ts
│   │   ├── build-popular-routes.spec.ts
│   │   ├── enrichment.spec.ts
│   │   ├── rate-limiter.spec.ts
│   │   ├── cache-manager.spec.ts
│   │   └── geo.spec.ts
│   └── etg/
│       ├── config.spec.ts              # ✅ ETG config validation tests
│       └── http-client.spec.ts         # ✅ EtgHttpClient unit tests
│       # ⚠️ PLANNED (by phase):
│       # Phase 3: types.spec.ts (ETG type validators)
│       # Phase 4: zstd-utils.spec.ts, jsonl-parser.spec.ts, affiliate-url.spec.ts
│       # Phase 5: hotel-transformer.spec.ts, region-matcher.spec.ts
│       # Phase 6: incremental-importer.spec.ts
│       # Phase 7: hotel-provider.spec.ts (search, searchByIds, sort)
│       # Phase 8: search-validator.spec.ts, hotel-enricher.spec.ts
├── int/
│   ├── country-cards.int.spec.ts
│   ├── popular-routes.int.spec.ts
│   ├── route-flights-page.int.spec.ts
│   ├── api.int.spec.ts
│   └── flights-navigation.int.spec.ts
│   # ⚠️ PLANNED:
│   # Phase 5: hotel-import.int.spec.ts
│   # Phase 8: hotel-search-api.int.spec.ts, hotel-page-api.int.spec.ts
└── e2e/
    └── frontend.e2e.spec.ts
```

**Naming:**
- Unit tests: `<module-name>.spec.ts`
- Integration tests: `<feature>.int.spec.ts` (`.int.` infix is the vitest include pattern)
- E2E tests: `<feature>.e2e.spec.ts`

### Frontend

**Location:** Co-located with source files

```
frontend/src/
├── lib/
│   ├── utils/
│   │   ├── template.ts
│   │   ├── template.spec.ts         # co-located
│   │   ├── highlightText.ts
│   │   ├── highlightText.spec.ts    # co-located
│   │   └── formatEntity.spec.ts
│   ├── api/
│   │   ├── calendar-client.ts
│   │   ├── calendar-client.spec.ts  # co-located
│   │   └── calendar-transform.spec.ts
│   ├── server/
│   │   ├── cms/flight-analysis.spec.ts
│   │   └── geo/
│   │       ├── extract-ip.test.ts   # .test.ts extension also used
│   │       └── country-mapping.test.ts
│   ├── stores/
│   │   ├── hotel-search.svelte.ts
│   │   └── hotel-search.svelte.spec.ts  # 36 tests: search, filters (stars/price/kind), sort, reset
│   ├── components/
│   │   └── Hotels/
│   │       ├── CityAutocomplete.svelte.spec.ts      # 11 tests: autocomplete, keyboard nav, selection
│   │       └── HotelSearchResultCard.svelte.spec.ts  # 13 tests: card rendering, package rates, carousel
│   ├── helpers.spec.ts
├── routes/
│   ├── page.svelte.spec.ts          # Svelte component test
│   └── api/flights/calendar/
│       └── server.spec.ts           # SvelteKit API route test
└── demo.spec.ts
```

**Naming:**
- Utility tests: `<module>.spec.ts`
- Server/geo tests: `<module>.test.ts` (both extensions supported)
- Svelte component tests: `<component>.svelte.spec.ts` (`.svelte.` infix routes to browser project)

---

## Test Structure

### Standard Suite Pattern

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest'

describe('ModuleName', () => {
  describe('functionName', () => {
    it('does something specific', () => {
      // Arrange
      const input = createTestData()
      // Act
      const result = functionUnderTest(input)
      // Assert
      expect(result).toHaveLength(2)
    })
  })
})
```

### Nested Describes for Grouping

Tests use nested `describe` blocks to group by scenario type:

```typescript
describe('analyzeFlightData', () => {
  describe('empty input handling', () => { ... })
  describe('single flight processing', () => { ... })
  describe('multiple flights aggregation', () => { ... })
  describe('top airlines min-heap', () => { ... })
  describe('edge cases', () => { ... })
})
```

### Setup/Teardown

```typescript
// CMS pattern — beforeEach for state reset
beforeEach(() => {
  vi.clearAllMocks()
})

// Frontend pattern — beforeEach + afterEach
beforeEach(() => {
  clearCalendarCache()
  mockFetch.mockClear()
})

afterEach(() => {
  vi.clearAllMocks()
})
```

---

## Mocking

### Global Mock (fetch)

```typescript
// Frontend: calendar-client.spec.ts
const mockFetch = vi.fn()
global.fetch = mockFetch

// Usage in tests
mockFetch.mockResolvedValueOnce({
  ok: true,
  json: async () => mockApiResponse
})
```

### Module-Level Mock with `vi.mock`

```typescript
// CMS integration test pattern — mock at top of file before imports
vi.mock('@/integrations/travelpayouts/providers/aviasales', () => {
  return {
    aviasalesProvider: {
      getCityDirections: vi.fn(async () => ({
        success: true,
        data: { AER: { origin: 'MOW', destination: 'AER', price: 100 } },
        currency: 'rub',
        error: null,
      })),
    },
  }
})

vi.mock('payload', () => {
  // In-memory mock of Payload CMS
  const find = (args: any) => {
    // ... return mock data based on collection/where
  }
  return { getPayload: async () => ({ find }) }
})

vi.mock('@payload-config', () => ({ default: {} }))
```

### Hoisted Mocks (Frontend API routes)

```typescript
// Using vi.hoisted() for mocks that need to be available before imports
const { mockGetCalendarPrices } = vi.hoisted(() => ({
  mockGetCalendarPrices: vi.fn()
}))

vi.mock('$lib/server/cms/flights', () => ({
  getCalendarPrices: mockGetCalendarPrices
}))

// Then import module under test
import { GET } from './+server'
```

### Per-test Mock Override

```typescript
// Override mock return for a single test
;(aviasalesProvider.getCityDirections as any).mockResolvedValueOnce({
  success: false,
  error: { code: 'UPSTREAM', message: 'fail' }
})
```

### Factory-Based Mocks (CMS unit tests)

```typescript
// Create mock Payload instance inline — no vi.mock needed
function createMockPayload(citiesData: Map<string, { iataCode: string; name: string }>) {
  return {
    find: vi.fn(async (args: any) => {
      const { collection, where, limit } = args
      if (collection === 'cities') {
        const codes: string[] = where?.iataCode?.in || []
        const docs = codes.map((c) => citiesData.get(c)).filter(Boolean)
        return { docs: docs.slice(0, limit || docs.length) }
      }
      return { docs: [] }
    }),
  } as any
}
```

**What to Mock:**
- External HTTP calls (`fetch`, provider HTTP clients)
- Payload CMS (`payload`, `@payload-config`)
- External provider modules (`@/integrations/travelpayouts/providers/aviasales`)
- SvelteKit server modules (`$lib/server/cms/flights`)

**What NOT to Mock:**
- Pure utility functions (test them directly: `template.ts`, `highlightText.ts`, `formatEntity.ts`)
- Data transformer functions (`transformers.ts` — test with real raw input objects)
- Class instances with simple logic (`RateLimiter` — instantiate real class in tests)

---

## Fixtures and Factories

### Test Data Factories (preferred pattern)

```typescript
// Factory with overrides pattern — used in flight-analysis.spec.ts
function createFlight(overrides: Partial<NormalizedDirection> = {}): NormalizedDirection {
  return {
    id: 'test-flight-1',
    origin: { iataCode: 'MOW', name: 'Москва' },
    destination: { iataCode: 'LED', name: 'Санкт-Петербург' },
    price: 5000,
    currency: 'RUB',
    transfers: 0,
    departDate: '2026-02-01',
    returnDate: null,
    expiresAt: '2026-01-31T23:59:59Z',
    fetchedAt: '2026-01-24T12:00:00Z',
    badges: [],
    ...overrides
  }
}

// Specialized factory for common variant
function createFlightWithAirline(
  iataCode: string,
  name: string,
  price: number,
  origin: string = 'MOW',
  destination: string = 'LED',
  duration?: number
): NormalizedDirection {
  return createFlight({
    id: `flight-${iataCode}-${price}`,
    airline: { iataCode, name },
    origin: { iataCode: origin, name: `City ${origin}` },
    destination: { iataCode: destination, name: `City ${destination}` },
    price,
    duration
  })
}
```

### Inline Static Data

```typescript
// Static test data defined at describe scope — used in build-popular-routes.spec.ts
const defaultCities = new Map([
  ['MOW', { iataCode: 'MOW', name: 'Москва' }],
  ['AER', { iataCode: 'AER', name: 'Сочи' }],
  ['CDG', { iataCode: 'CDG', name: 'Париж' }],
])

// Mock API response object defined once and reused
const mockApiResponse: CalendarResponse = {
  success: true,
  data: [...],
  stats: { minPrice: 1000, maxPrice: 5000, avgPrice: 3000 }
}
```

### Request Helpers

```typescript
// CMS integration tests — helper to create NextRequest-like object
function makeRequest(url: string) {
  return {
    nextUrl: new URL(url),
    headers: new Headers(),
  } as any
}

// Frontend server route tests
function createEvent(urlString: string): GetEvent {
  return {
    url: new URL(urlString),
    cookies: { get: () => undefined }
  } as unknown as GetEvent
}
```

**Location:** Factories and helpers are defined inline within the test file — no shared `fixtures/` directory.

---

## Test Types

### Unit Tests

**Scope:** Pure functions, classes with no external I/O
- Location: `cms/tests/unit/` (CMS), co-located (frontend)
- Pattern: Direct instantiation, no mocking of internal logic
- Examples:
  - `cms/tests/unit/travelpayouts/rate-limiter.spec.ts` — `RateLimiter` class behavior
  - `cms/tests/unit/travelpayouts/aviasales/transformers.spec.ts` — transformer functions
  - `frontend/src/lib/utils/template.spec.ts` — `interpolate` function
  - `frontend/src/lib/utils/highlightText.spec.ts` — `highlightText` function

### Integration Tests (CMS)

**Scope:** Route handlers + mocked external services + in-memory Payload
- Location: `cms/tests/int/` (`.int.spec.ts` naming required by vitest include pattern)
- Pattern: Import route handler dynamically after mocks are set, call it with a fake request, assert on Response
- Mocks: Payload CMS, external provider SDKs

```typescript
describe('GET /api/v1/travelpayouts/country-cards (int)', () => {
  it('returns country cards with price and image', async () => {
    const { GET } = await import('@/app/api/v1/travelpayouts/country-cards/route')
    const req = makeRequest('http://localhost/api/v1/travelpayouts/country-cards?origin=MOW')
    const res = await GET(req)
    expect(res.status).toBe(200)
  })
})
```

### E2E Tests

**Framework:** Playwright
- CMS: `cms/tests/e2e/frontend.e2e.spec.ts`
- Frontend: `frontend/e2e/demo.test.ts` (smoke test)
- Frontend: `frontend/e2e/hotel-search.spec.ts` (15 tests: search flow, filters, sort, pagination, URL sync)

### Svelte Component Tests (Frontend)

**Framework:** `vitest-browser-svelte` + Playwright (browser project)
- Naming: `*.svelte.spec.ts`
- Pattern: render + query by role

```typescript
import { render } from 'vitest-browser-svelte'
import { page } from '@vitest/browser/context'
import Page from './+page.svelte'

it('should render h1', async () => {
  render(Page)
  const heading = page.getByRole('heading', { level: 1 })
  await expect.element(heading).toBeInTheDocument()
})
```

---

## Common Patterns

### Async Testing

```typescript
// Standard async/await
it('fetches calendar data', async () => {
  const result = await fetchCalendarPrices(params)
  expect(result.success).toBe(true)
})

// Error testing with rejects
it('throws when API fails', async () => {
  await expect(fetchCalendarPrices(params)).rejects.toThrow('Missing parameters')
})
```

### Verifying Mock Calls

```typescript
// Assert call count
expect(mockFetch).toHaveBeenCalledTimes(1)

// Assert call arguments
expect(payload.find).toHaveBeenCalledWith({
  collection: 'cities',
  where: {
    iataCode: { in: expect.arrayContaining(['MOW', 'AER', 'CDG']) },
  },
  limit: 3,
  locale: 'ru',
})

// Assert URL constructed correctly
const callUrl = mockFetch.mock.calls[0][0] as string
expect(callUrl).toContain('origin=MOW')
expect(callUrl).toContain('direct=true')
```

### Cache Behavior Testing

```typescript
// First call fetches
await fetchCalendarPrices(params)
expect(mockFetch).toHaveBeenCalledTimes(1)

// Second call uses cache
await fetchCalendarPrices(params)
expect(mockFetch).toHaveBeenCalledTimes(1) // still 1

// Force refresh bypasses cache
await fetchCalendarPrices(params, true)
expect(mockFetch).toHaveBeenCalledTimes(2)
```

### Performance Testing

```typescript
// Used for large dataset validation
const startTime = performance.now()
const result = analyzeFlightData(flights)
const duration = performance.now() - startTime
expect(duration).toBeLessThan(100) // ms
```

### TypeScript Error Testing

```typescript
// Use @ts-expect-error for intentional type violations
// @ts-expect-error Testing runtime safety
const result = analyzeFlightData(null)
```

### `toMatchObject` for Partial Assertions

```typescript
// Assert subset of properties
expect(result[0]).toMatchObject({
  date: '2026-02-01',
  price: 5000,
  category: 'normal'
})
```

---

## ETG Hotel Integration Tests

### Existing Tests (Phase 1 — completed)

**`cms/tests/unit/etg/config.spec.ts`** — ETG configuration validation:
- Verifies `getEtgConfig()` returns correct structure from env vars
- Tests fallback to default base URL
- Tests error on missing required env vars (`ETG_API_KEY`, `ETG_API_PASSWORD`)

**`cms/tests/unit/etg/http-client.spec.ts`** — EtgHttpClient unit tests:
- Tests Basic auth header construction
- Tests POST request formatting
- Tests error handling for network failures
- Tests response parsing

### Planned Tests by Phase

| Phase | Test Type | Files | What to test |
|-------|-----------|-------|-------------|
| 3 (Types) | Unit | `types.spec.ts` | Type guard functions, schema validation |
| 4 (Utils) | Unit | `zstd-utils.spec.ts`, `jsonl-parser.spec.ts`, `affiliate-url.spec.ts` | Zstd decompression, JSONL streaming, affiliate URL generation |
| 5 (Import) | Unit + Int | `hotel-transformer.spec.ts`, `region-matcher.spec.ts`, `hotel-import.int.spec.ts` | Dump → collection mapping, region matching accuracy, full import pipeline |
| 6 (Incremental) | Unit | `incremental-importer.spec.ts` | Delta detection, upsert logic, review import filtering |
| 7 (Provider) | Unit | `hotel-provider.spec.ts` | Search param building, response transformation, sort logic |
| 8 (API) | Int | `hotel-search-api.int.spec.ts`, `hotel-page-api.int.spec.ts` | API route handlers with mocked provider |
| 10 (Frontend Service) | Component | `hotel-search.svelte.spec.ts` | ✅ Store search, filters, sort (36 tests) |
| 11 (Search Page) | Component + E2E | `CityAutocomplete.svelte.spec.ts`, `HotelSearchResultCard.svelte.spec.ts`, `hotel-search.spec.ts` | ✅ Component rendering (24 tests), search flow E2E (15 tests) |
| 12 (Detail Page) | Component + E2E | TBD | Hotel detail page rendering, room selection |

### ETG Test Mocking Strategy

- **EtgHttpClient:** Mock at module level (`vi.mock`) in provider/service tests — never make real ETG API calls in tests
- **Dump files:** Use small fixture `.jsonl` files (5-10 records) for import tests — no real zstd compression needed (test decompression separately)
- **Payload CMS:** Same factory-based mock pattern as Travelpayouts tests (`createMockPayload`)
- **ETG search responses:** Create typed fixture objects matching `EtgSerpResponse` schema

---

## Coverage

**Requirements:** None enforced (no `coverage` threshold configuration found)

**View Coverage:**
```bash
# Frontend
npm run test:unit -- --coverage

# CMS
pnpm run test:int -- --coverage
```

---

## Storybook (Frontend Only)

The frontend includes Storybook for component development:
- Stories: `frontend/src/stories/`
- Run: `npm run storybook`
- ESLint plugin: `eslint-plugin-storybook` configured in `frontend/eslint.config.js`

---

*Testing analysis: 2026-03-08, updated 2026-04-12 (Phase 11 hotel search tests)*
