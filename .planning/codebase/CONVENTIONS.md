# Coding Conventions

**Analysis Date:** 2026-03-08
**Updated:** 2026-04-11 (ETG hotel integration)

## Project Structure

Two separate sub-projects with different conventions:

- **`cms/`** — Next.js + Payload CMS backend (TypeScript)
- **`frontend/`** — SvelteKit frontend (TypeScript + Svelte)

---

## Naming Patterns

### Files

**CMS (`cms/src/`):**
- Route handlers: `route.ts` (Next.js App Router convention)
- Integration modules: `kebab-case.ts` (e.g., `base-provider.ts`, `cache-manager.ts`, `rate-limiter.ts`)
- ETG integration modules: `kebab-case.ts` following the same pattern (e.g., `http-client.ts`, `hotel-transformer.ts`, `region-matcher.ts`, `dump-downloader.ts`, `affiliate-url.ts`)
- ETG sub-directories: `kebab-case/` by responsibility (e.g., `types/`, `utils/`, `matchers/`, `transformers/`, `importers/`, `providers/`, `services/`, `validators/`)
- Type files: `types.ts` per module directory
- Transformer files: `transformers.ts` per provider directory

**Frontend (`frontend/src/`):**
- SvelteKit pages: `+page.svelte`, `+layout.svelte`, `+server.ts`
- Components: `PascalCase.svelte` (e.g., `SearchFormDesktop.svelte`, `Header.svelte`)
- Utility modules: `camelCase.ts` (e.g., `calendar-client.ts`, `highlightText.ts`, `formatEntity.ts`)
- Spec files: co-located with source, `<filename>.spec.ts` or `<filename>.test.ts`
- Svelte component tests: `<component>.svelte.spec.ts`
- Server-only modules: placed under `src/lib/server/`

### Functions

- **camelCase** for all functions: `buildPopularRoutesData`, `enrichFlights`, `transformLatestPrices`
- **Verb-noun** naming for actions: `getCityName`, `getAirportName`, `buildFlightNavigationData`
- **Private helper functions** prefixed with nothing — but placed inside module scope (not exported)
- **Factory functions** in tests: `createFlight`, `createFlightWithAirline`, `makeRequest`

### Variables

- **camelCase** throughout: `citiesMap`, `countriesMap`, `uniqueAirlines`
- **Prefix underscore** for intentionally unused: `_marker`, `_direction` (matches ESLint ignore pattern)
- **`ignore` prefix** for caught errors to silence ESLint: `catch (ignoreError)`

### Types & Interfaces

- **PascalCase** for interfaces and types: `RateLimiterConfig`, `EnrichedFlight`, `PopularRoute`
- **`Raw` prefix** for unprocessed API response types: `RawLatestPrice`, `RawCityDirection`
- **`Normalized` prefix** for transformed types: `NormalizedFlight`, `NormalizedDirection`
- **`Enriched` prefix** for CMS-augmented types: `EnrichedFlight`, `EnrichedAirline`
- **`Etg` prefix** for ETG-specific types: `EtgHotel`, `EtgSearchParams`, `EtgSerpResponse`, `EtgHotelPageResponse`, `EtgRegion`, `EtgReview`, `EtgPoi`
- **`type` keyword** for imports of types: `import type { Foo } from './types'`

### Classes

- **PascalCase**: `RateLimiter`, `HttpClient`, `BaseProvider`
- ETG classes follow same pattern: `EtgHttpClient`, `HotelProvider`, `HotelEnricher`, `RegionMatcher`
- Abstract base classes use `abstract class` with `protected abstract` methods

---

## Code Style

### CMS (`cms/`)

**Formatter:** Prettier
- `singleQuote: true`
- `trailingComma: "all"`
- `printWidth: 100`
- `semi: false` (no semicolons)
- Config: `cms/.prettierrc.json`

**Linter:** ESLint (`cms/eslint.config.mjs`)
- Extends `next/core-web-vitals` and `next/typescript`
- `@typescript-eslint/no-explicit-any`: warn (used with `as any` escape hatch)
- `@typescript-eslint/no-unused-vars`: warn, underscore prefix ignores pattern
- `@typescript-eslint/ban-ts-comment`: warn

### Frontend (`frontend/`)

**Formatter:** Prettier
- `useTabs: true` (tabs, not spaces)
- `singleQuote: true`
- `trailingComma: "none"` (no trailing commas)
- `printWidth: 100`
- Plugins: `prettier-plugin-svelte`, `prettier-plugin-tailwindcss`
- Config: `frontend/.prettierrc`

**Linter:** ESLint (`frontend/eslint.config.js`)
- Extends `@eslint/js` recommended + `typescript-eslint` recommended + Svelte recommended
- `prettier` and `svelte.configs.prettier` for Prettier integration
- `no-undef: "off"` (TypeScript handles this)

> ⚠️ **Key difference**: CMS uses spaces + no semicolons; Frontend uses tabs + no trailing commas.

---

## Import Organization

### CMS imports

```typescript
// 1. Node/Next.js built-ins
import { NextRequest } from 'next/server'

// 2. Internal aliases (@ = cms/src/)
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales'
import { getPayload } from 'payload'
import config from '@payload-config'

// 3. Relative imports from same module
import { errorResponse, cachedResponse } from '../utils'
import { resolveLocale } from '../../locale-utils'
```

**Path aliases:** `@/` maps to `cms/src/`

### Frontend imports

```typescript
// 1. Vitest/test utilities (in spec files)
import { describe, it, expect, vi } from 'vitest'

// 2. Named imports from the module under test
import { fetchCalendarPrices, clearCalendarCache } from './calendar-client'

// 3. SvelteKit path aliases
import type { CalendarPrice } from '$lib/server/cms/flights-types'
```

**Path aliases:** `$lib/` maps to `frontend/src/lib/`

---

## Error Handling

### API Route Pattern (CMS)

```typescript
// Return typed error responses — never throw from route handlers
if (!directionsResult.success || !directionsResult.data) {
  return errorResponse('API_ERROR', directionsResult.error?.message || 'No data returned', 500)
}

// Wrap DB calls in try/catch, return structured error
try {
  const payload = await getPayload({ config })
  // ...
  return cachedResponse(data, TTL, { meta })
} catch (error) {
  console.error('[module-name] Error message:', error)
  return errorResponse(
    'INTERNAL_ERROR',
    error instanceof Error ? error.message : 'Unknown error',
    500,
  )
}
```

### Service Layer Pattern (CMS)

```typescript
// Return null on cache/DB miss, catch and log errors
try {
  const result = await payload.find({ ... })
  return result.docs[0]?.name || null
} catch (error) {
  console.error(`Error fetching city ${iataCode}:`, error)
  cache.set(iataCode, null)
  return null
}
```

### Provider/HTTP Pattern

```typescript
// Return ApiResponse<T> discriminated union — never throw
return {
  success: false,
  error: {
    code: 'RATE_LIMITED',
    message: `Rate limit exceeded, retry after ${waitTime}ms`,
    details: { waitTime },
  },
  meta: { requestId, duration, fromCache: false, provider: this.config.name },
}
```

### Error Type Guards

```typescript
error instanceof Error ? error.message : 'Unknown error'
```

---

## Logging

**Framework:** `console` (native)

**Patterns:**
- **Prefix with module name in brackets**: `console.log('[country-cards] message')`
- **Prefix with subsystem**: `console.log('[ENRICHMENT] Starting enrichment...')`
- **ETG logging prefix**: `console.log('[ETG] ...')` for general ETG, `console.log('[ETG:HttpClient] ...')` for specific modules, `console.log('[ETG:Import] ...')` for import pipeline
- **Use `console.error` for errors**, `console.warn` for degraded behavior, `console.log` for info, `console.info` for optional debug info
- **Rate-limit warnings**: `console.warn('[ProviderName] Rate limited, wait ${waitTime}ms')`
- Debug logs are scattered throughout enrichment functions — not gated by environment

---

## Comments

**JSDoc/Russian language:**
- Inline JSDoc comments are written in **Russian** throughout the codebase
- Function-level JSDoc with `/** ... */` for all exported functions
- Parameter docs with `@param` for complex functions:

```typescript
/**
 * Создать обогащённые данные популярных маршрутов
 * @param payload - Payload CMS instance
 * @param directions - Объект из v1/city-directions: { "AER": {...} }
 * @param originIataCode - IATA код города отправления
 */
export async function buildPopularRoutesData(...) {}
```

**Inline comments:**
- Section separators use `// ============================================` with label
- Business logic explanations in Russian: `// Пропускаем если нет названия или цены`
- English used for `eslint-disable` comments and some technical annotations

**File headers:**
- Files often begin with a comment showing their relative path: `// cms/src/integrations/travelpayouts/core/rate-limiter.ts`

---

## Module Design

### Exports

- **Named exports** throughout — no default exports except framework conventions (`+page.svelte` components, `next.config.mjs`, etc.)
- Barrel index files at integration roots: `cms/src/integrations/travelpayouts/index.ts`
- **Singleton exports** for stateful singletons: `export const rateLimiter = new RateLimiter()`

### Function Design

**Parameter pattern:**
- Complex inputs passed as typed objects with clear interfaces
- Optional parameters use `= 'default'` defaults, not `| undefined`
- Locale parameter `locale: CmsLocale = 'ru'` consistently defaulted

**Return values:**
- Async enrichment functions return `Promise<EnrichedType[]>`
- API providers return `Promise<ApiResponse<T>>` (discriminated union)
- Route handlers return `Promise<Response>` (Next.js `Response` or SvelteKit `Response`)
- Utilities return plain values or null (never throw)

### Class Design (CMS Provider Layer)

- Abstract base class `BaseProvider` at `cms/src/integrations/travelpayouts/providers/base-provider.ts`
- Concrete providers extend base and implement `protected abstract getRateLimiterName(): string`
- Internal state is `private`, shared dependencies are `protected`
- Singletons registered at module level after class definition

---

## TypeScript Usage

- **`as any`** is used as an escape hatch in enrichment functions where cache type is complex — flagged with `// eslint-disable-next-line @typescript-eslint/no-explicit-any`
- **`as unknown as T`** for test mocks (e.g., `} as unknown as GetEvent`)
- **`// @ts-expect-error`** used in tests for intentional runtime safety tests
- Strict typing enforced via `tsconfig.json` (TypeScript 5.9.x)
- **`import type`** used for type-only imports throughout

---

*Convention analysis: 2026-03-08, updated 2026-04-11 (ETG hotel integration)*
