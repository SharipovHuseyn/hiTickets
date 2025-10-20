# AI Coding Guide — ramis-travel

A travel booking platform monorepo with SvelteKit frontend and Payload CMS backend.

## Architecture Overview

**Two independent apps:**
- `frontend/` — SvelteKit 2 + Svelte 5 (runes), TailwindCSS 4, adapter-node for production
- `cms/` — Payload CMS 3 + Next.js 15, MongoDB, bilingual (ru/en) content management

**Package manager:** pnpm v10 (pinned via `packageManager` field). Always use `pnpm` commands.

## Critical Workflows

### Frontend Development
```bash
cd frontend
pnpm install
pnpm dev          # Dev server with HMR
pnpm build        # Production build
pnpm check        # Type-check Svelte components
pnpm test         # Run unit + e2e tests
pnpm storybook    # Component dev at :6006
```

### CMS Development
```bash
cd cms
pnpm install
pnpm dev          # Next dev + Payload admin at :3000
pnpm generate:types        # Generate TypeScript types from collections
pnpm generate:importmap    # Regenerate admin UI import map
pnpm test         # Vitest integration + Playwright e2e
```

**Local MongoDB:** Run `docker-compose up` from `cms/` directory. Set `DATABASE_URI=mongodb://127.0.0.1/<dbname>` in `cms/.env`.

## Project Conventions

### Frontend (Svelte 5 Runes)

**Component patterns** (`frontend/src/routes/flights/+page.svelte`):
- Use `$state`, `$derived`, `$effect` runes (not deprecated stores)
- Inline reusable markup with `{#snippet name(...)}` blocks (see flights page for examples)
- State management: `let variable = $state(initialValue)`
- Transitions: Import from `svelte/transition` (e.g., `slide`, `quintOut`)

**Styling** (`frontend/src/app.css`):
- TailwindCSS 4 with `@theme` directive for design tokens
- Custom CSS variables: `--color-*`, `--breakpoint-*`, `--radius-*`
- Responsive breakpoints: `tablet` (768px), `desktop` (1600px)
- Typography classes: `h1-h6`, `.p1`, `.p2`, `.p3`, `.p4` with responsive sizing
- Never inline hex colors — use CSS variables

**Icons:**
- Extract SVGs to `frontend/src/lib/assets/figma/icons/` as standalone `.svelte` components
- Import and use as `<IconName />` (see `IconArrowRight`, `IconTelegram` usage in routes)

**Testing:**
- Unit tests: `src/**/*.svelte.spec.ts` with Vitest browser mode (`@vitest/browser`)
- E2e tests: `e2e/*.test.ts` with Playwright
- Storybook: `src/stories/*.stories.svelte` for component docs

### CMS (Payload v3)

**Collections vs Globals** (`cms/src/payload.config.ts`):
- Collections: repeatable content (Users, Media, BlogArticles) — use `CollectionConfig`
- Globals: singleton content (AirTicketsPage, Airlines, Airports) — use `GlobalConfig`
- All definitions in `cms/src/collections/<Name>/config.ts`

**Localization:**
- Default locale: `ru`, fallback to `en`
- All content fields support both languages
- Configure in `payload.config.ts` → `localization.locales`

**Type generation:**
- After modifying collections: `cd cms && pnpm generate:types`
- Creates `cms/src/payload-types.ts` (never edit manually)
- Use generated types in API routes and components

**SEO plugin:**
- Applied to collections: `blog-articles`, `air-routes`, `countries`, `cities`, `airlines`, `airports`
- Applied to globals: `air-tickets`, `privacy-policy`, `terms-of-use`
- Auto-generates title as `hitickets.ru — {doc.title}`

**API access:**
- REST: `http://localhost:3000/api/<collection-slug>`
- GraphQL: `http://localhost:3000/api/graphql`
- Custom routes: `cms/src/app/my-route/route.ts` (see example)

## Integration Points

**Frontend ↔ CMS:**
- Frontend consumes Payload REST/GraphQL APIs
- Environment config: `frontend/build/env.js` (adapter-node env handling)
- CMS serves admin at `/admin`, content API at `/api`

**Database:**
- MongoDB required for CMS (mongoose adapter)
- Local dev: `cms/docker-compose.yml` or `devops/mongo/`
- Connection string: `DATABASE_URI` in `cms/.env`

**Docker orchestration:**
- `devops/backend.compose.yml` — CMS + MongoDB
- `devops/frontend.compose.yml` — SvelteKit app
- `devops/devops.compose.yml` — Traefik, Portainer, Redis

## Key Files

**Frontend:**
- `frontend/svelte.config.js` — SvelteKit + adapter-node config
- `frontend/vite.config.ts` — Vite + TailwindCSS plugin, test setup
- `frontend/src/app.css` — Design system tokens and base styles
- `frontend/src/routes/+layout.svelte` — Root layout
- `frontend/src/lib/components/` — Shared components

**CMS:**
- `cms/src/payload.config.ts` — Payload entry point, plugin registration
- `cms/src/collections/*/config.ts` — Collection schemas
- `cms/src/payload-types.ts` — Generated TypeScript types (do not edit)
- `cms/next.config.mjs` — Next.js configuration

## Pre-commit Checks

```bash
# Frontend
cd frontend && pnpm run check && pnpm run lint && pnpm test

# CMS
cd cms && pnpm run lint && pnpm test
```

## Rules

1. **Never** modify generated files (`payload-types.ts`, `importMap.js`)
2. **Never** commit `.env` files or hardcode secrets
3. **Always** run `pnpm generate:types` after changing CMS collections
4. **Always** use CSS variables from `app.css`, not hardcoded colors
5. **Always** extract inline SVGs to `frontend/src/lib/assets/figma/icons/`
6. Follow Svelte 5 runes patterns — no `let:`, use `$state` and `{#snippet}`
