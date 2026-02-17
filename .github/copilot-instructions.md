# AI Coding Guide — ramis-travel

A travel booking platform monorepo with SvelteKit frontend and Payload CMS backend.

## Architecture Overview

**Monorepo structure** (`ramis.code-workspace`):

- `frontend/` — SvelteKit 2 + Svelte 5 (runes), TailwindCSS 4, adapter-node for production
- `cms/` — Payload CMS 3 + Next.js 15, MongoDB, bilingual (ru/en) content management
- `devops/` — Docker Compose orchestration (Traefik, Portainer, Redis, MongoDB)
- `docs/` — Integration guides (Travelpayouts API, Postman collections)

**Package manager:** pnpm v10 (pinned via `packageManager` field). Always use `pnpm` commands.

## Critical Workflows

### Frontend Development

```bash
cd frontend
pnpm install
pnpm dev          # Dev server with HMR at :5173
pnpm build        # Production build (adapter-node)
pnpm check        # Type-check Svelte components
pnpm test         # Run unit (Vitest browser) + e2e (Playwright)
pnpm storybook    # Component dev at :6006
pnpm sync-cms-types  # Copy payload-types.ts from CMS
```

**Testing patterns** (`frontend/vite.config.ts`):

- Client tests: `src/**/*.svelte.{test,spec}.{js,ts}` — Vitest browser mode with Playwright/Chromium
- Server tests: `src/**/*.{test,spec}.{js,ts}` (exclude `.svelte.*`) — Node environment
- E2e tests: `e2e/*.test.ts` — Playwright
- Run `pnpm test:unit` for unit tests only

### CMS Development

```bash
cd cms
pnpm install
pnpm dev          # Next dev + Payload admin at :3000
pnpm generate:types        # Generate TypeScript types from collections
pnpm generate:importmap    # Regenerate admin UI import map
pnpm seed         # Seed database (countries, cities, airports, airlines)
pnpm test         # Vitest integration + Playwright e2e
```

**CRITICAL after schema changes:**

1. `pnpm generate:types` in `cms/` (creates `payload-types.ts`)
2. `pnpm sync-cms-types` in `frontend/` (copies types for API consumption)

**Local MongoDB:** Run `docker-compose up -d` from `cms/` directory. Set `DATABASE_URI=mongodb://127.0.0.1:27017/ramis-travel` in `cms/.env`.

## Project Conventions

### Frontend (Svelte 5 Runes)

**Component patterns** (see `frontend/src/routes/flights/+page.svelte`):

- Use `$state`, `$derived`, `$derived.by`, `$effect` runes (not deprecated stores)
- Inline reusable markup with `{#snippet name(...)}` blocks:
  ```svelte
  {#snippet qaItem(id: string, title: string, content: string)}
    <div>{title}</div>
  {/snippet}
  {@render qaItem('1', 'Question', 'Answer')}
  ```
- NO `let:` syntax — use snippets or components
- Transitions: Import from `svelte/transition` (e.g., `slide`, `quintOut`)

**Component props typing** (see `frontend/src/lib/components/AllCountriesButton.svelte`):

- Props type must always be named `Props`
- Preferred format for simple props:
  ```typescript
  interface Props {
    propName: propType;
  }
  ```
- For extending types, use type intersection:
  ```typescript
  type Props = {
    class?: string;
    href?: string;
  } & HTMLAnchorAttributes;
  ```
- When excluding properties from extended types:
  ```typescript
  type Props = {
    class?: string;
  } & Omit<HTMLAnchorAttributes, "class">;
  ```

**Styling** (`frontend/src/app.css`):

- TailwindCSS 4 with `@theme inline` directive for design tokens
- Custom CSS variables: `--color-*`, `--breakpoint-*`, `--radius-*`
- Responsive breakpoints: `tablet` (768px), `desktop` (1600px)
- Typography classes: `h1-h6`, `.p1`, `.p2`, `.p3`, `.p4` with responsive sizing
- **NEVER inline hex colors** — use CSS variables like `var(--accent-blue)`, `var(--gray-600)`
- Dark mode: `.dark` class overrides variables (e.g., `--base-text-color: var(--white)`)

**Icons:**

- Extract SVGs as standalone `.svelte` components in `frontend/src/lib/assets/figma/icons/`
- Import and use as `<IconArrowRight />`, `<IconTelegram />`
- Accept optional props: `class`, `size`, etc.

**Testing:**

- Unit tests: `src/**/*.svelte.spec.ts` with Vitest browser mode (`@vitest/browser`)
- E2e tests: `e2e/*.test.ts` with Playwright
- Storybook: `src/stories/*.stories.svelte` for component docs

### CMS (Payload v3)

**Collections vs Globals** (`cms/src/payload.config.ts`):

- **Collections** (repeatable): `Users`, `Media`, `BlogArticles`, `Countries`, `Cities`, `Airlines`, `Airports`, `TravelpayoutsCache`
  - Use `CollectionConfig` type
  - All in `cms/src/collections/<Name>/config.ts`
- **Globals** (singleton): `AirTicketsPage`, `AirRoutes`, `FlightNavigation`, `PrivacyPolicy`, `TermsOfUse`
  - Use `GlobalConfig` type
  - Access control: typically `read: () => true` for public content

**Localization:**

- Default locale: `ru`, fallback to `en`
- All content fields support both languages
- Configure in `payload.config.ts` → `localization.locales`
- Use `name_translations` pattern for externally seeded data (see `cms/src/seed/index.ts`)

**Type generation:**

- After modifying collections: `cd cms && pnpm generate:types`
- Creates `cms/src/payload-types.ts` (NEVER edit manually)
- Use generated types in API routes and frontend via `sync-cms-types`

**SEO plugin:**

- Applied to collections: `blog-articles`, `air-routes`, `countries`, `cities`, `airlines`, `airports`
- Applied to globals: `air-tickets`, `privacy-policy`, `terms-of-use`
- Auto-generates title: `hitickets.ru — {doc.title}`
- Generates description from `doc.excerpt`

**API access:**

- REST: `http://localhost:3000/api/<collection-slug>`
- GraphQL: `http://localhost:3000/api/graphql`
- Custom routes: `cms/src/app/my-route/route.ts`

**Seeding data** (`cms/src/seed/`):

- Run `pnpm seed` or `pnpm seed countries cities airports`
- Sources: REST Countries API, Travelpayouts API, Yandex Rasp API
- Uses cyrillicToLatin transliteration for slugs
- Automatically fetches Yandex station codes for airports

## Integration Points

### Frontend ↔ CMS

- Frontend consumes Payload REST/GraphQL APIs via `@payloadcms/sdk`
- Type safety: `frontend/src/lib/server/cms/payload-types.ts` (synced from CMS)
- Environment config: `frontend/build/env.js` (adapter-node env handling)

### Travelpayouts Integration

- Architecture: `docs/travelpayouts/01-CORE-INFRASTRUCTURE.md`, `02-AVIASALES-FLIGHTS.md`, `03-TUTU-RAILWAYS.md`
- Implementation: `cms/src/integrations/travelpayouts/`
  - `core/` — HttpClient, CacheManager, RateLimiter
  - `providers/` — AviasalesProvider, BaseProvider
  - `utils/` — Geo utilities (city/country from headers)
- Provider registry pattern: `providerRegistry.register('aviasales', aviasalesProvider)`
- Cache: `TravelpayoutsCache` collection stores API responses

### Database

- MongoDB required for CMS (mongoose adapter)
- Local dev: `cms/docker-compose.yml` or `devops/mongo/`
- Connection string: `DATABASE_URI` in `cms/.env`

### Docker Orchestration

- `devops/backend.compose.yml` — CMS + MongoDB
- `devops/frontend.compose.yml` — SvelteKit app
- `devops/devops.compose.yml` — Traefik, Portainer, Redis

## Key Files

**Frontend:**

- `frontend/svelte.config.js` — SvelteKit + adapter-node config
- `frontend/vite.config.ts` — Vite + TailwindCSS plugin, dual test projects (client/server)
- `frontend/src/app.css` — Design system tokens and base styles
- `frontend/src/routes/+layout.svelte` — Root layout
- `frontend/src/lib/components/` — Shared components

**CMS:**

- `cms/src/payload.config.ts` — Payload entry point, plugin registration, localization
- `cms/src/collections/*/config.ts` — Collection/global schemas
- `cms/src/payload-types.ts` — Generated TypeScript types (NEVER edit)
- `cms/src/seed/index.ts` — Seeding logic with transliteration
- `cms/src/integrations/travelpayouts/` — External API integration

## Pre-commit Checks

```bash
# Frontend
cd frontend && pnpm check && pnpm lint && pnpm test

# CMS
cd cms && pnpm lint && pnpm test
```

## Rules

0. **Always** apply best practices: DRY, KISS, performance, accessibility, security, minimal code invasiveness
1. **Do not** create additional documentation (READMEs, summaries) unless explicitly requested
3. **Always** request framework/SDK documentation using `context7` tool when available
4. **Never** modify generated files (`payload-types.ts`, `importMap.js`)
6. **Always** run `pnpm generate:types` after changing CMS collections
7. **Always** use CSS variables from `app.css`, not hardcoded colors
8. **Single source of truth**: avoid empty wrappers/proxy functions and duplicated validation/parsing logic. If a helper does not add semantics, remove it and call the canonical utility directly.
9. **Always** prefer native web standards over adding dependencies
11. **Code Style**: Use Prettier and ESLint configurations in project
12. **Commit Messages**: Follow Conventional Commits format
13. **Branching**: Feature branches → merge to `main` via PRs
14. **Testing**: Write unit/integration tests for new features

## Core Principles & Workflow

0.  **Always** apply best practices: SOLID, DRY, KISS, YAGNI, Separation of Concerns.
1.  **Do not** create additional documentation (READMEs) unless explicitly requested.
2.  **Always** ask 1-2 clarifying questions if the task is unclear or lacks context.
3.  **Always** request framework/SDK documentation using context7 (or relevant tool) when available.
4.  **Never** commit .env files or hardcode secrets. Use environment variables.
5.  **Commit Messages**: Follow Conventional Commits format (e.g., feat: add user login, fix: correct grid layout).

## TypeScript & Logic

6.  **Strict Typing**: Never use any. Use unknown with narrowing if type is uncertain.
7.  **Parse, Don't Validate**: Use libraries like Zod or Valibot to validate data at system boundaries (API inputs, URL params) instead of manual checks.
8.  **Immutability**: Prefer immutable data patterns. Use .map, .filter, .reduce over mutating loops (push, splice).
9.  **Single Source of Truth**: Avoid empty wrappers/proxy functions. If a helper does not add semantics or simplify complexity, call the canonical utility directly.

## UI & CSS (Tailwind + HTML)

10. **Semantic HTML**: Always use semantic tags (<main>, <article>, <button type="button"> for actions, <a> for navigation). Ensure Accessibility (A11y) standards.
11. **Tailwind Best Practices**:
    - Use class={cn(...)} for conditional classes.
    - Prefer theme config for repeated values (e.g., grid columns) over magic arbitrary values like grid-cols-[75px_...].
    - Always use CSS variables via Tailwind classes (e.g., bg-primary, text-muted) instead of hardcoded hex colors.
12. **Svelte 5 Patterns**:
    - NO let: syntax or legacy reactivity ($: ).
    - Always use Runes: $state, $derived, $effect, $props.
    - Use {#snippet} instead of slots.
    - Keep logic in .svelte.ts modules when shared.


## Payload CMS & Backend 
16. **CMS Config**:
  - **Never** modify generated files (payload-types.ts).
  - **Always** run pnpm generate:types after changing collections. 
17. **Business Logic**: Place logic in Hooks (beforeChange, afterRead) or separate Service Layers, not inside route handlers. 
18. **Access Control**: Define permissions in Collection Config (access property), not just in the UI layer.

## Operations & Security 
19. **Testing**: Write unit tests for util functions and integration tests for critical user flows. 
20. **Security**: Use a Secret Manager for production secrets. Never log PII (Personal Identifiable Information).