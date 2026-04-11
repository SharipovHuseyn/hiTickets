# Technology Stack

**Analysis Date:** 2026-03-08
**Updated:** 2026-04-11 (ETG hotel integration)

## Languages

**Primary:**
- TypeScript 5.9.3 - Used across both `cms/` and `frontend/`, strict mode enabled in both

**Secondary:**
- JavaScript (`.js`, `.mjs`, `.cjs`) - Config files and scripts

## Runtime

**Environment:**
- Node.js 22.x (Alpine) - Both CMS and frontend Docker images use `node:22-alpine`
- Node.js >=18.20.2 || >=20.9.0 required per `cms/package.json` engines field

**Package Manager:**
- pnpm 10.x (CMS: `pnpm@10.18.0`, Frontend: `pnpm@10.19.0`)
- Lockfiles: `cms/pnpm-lock.yaml` ✓, `frontend/pnpm-lock.yaml` ✓

## Frameworks

### CMS (`cms/`)

**Core:**
- Payload CMS 3.74.0 - Headless CMS running inside Next.js
- Next.js 16.1.6 - App Router (hosts Payload admin panel + API)
- React 19.2.4 / React DOM 19.2.4 - Payload UI layer

**CMS Plugins:**
- `@payloadcms/db-mongodb` 3.74.0 - MongoDB adapter
- `@payloadcms/kv-redis` ^3.74.0 - Redis KV adapter (Payload internal locks/cache)
- `@payloadcms/richtext-lexical` 3.74.0 - Lexical rich text editor
- `@payloadcms/plugin-seo` ^3.74.0 - SEO metadata management
- `@payloadcms/storage-s3` ^3.74.0 - S3-compatible media storage
- `@payloadcms/payload-cloud` 3.74.0 - Payload Cloud plugin

**Testing:**
- Vitest 4.0.18 - Unit and integration tests (`cms/vitest.config.mts`)
- Playwright 1.58.1 - E2E tests (`cms/playwright.config.ts`)
- @testing-library/react 16.3.2 - React component testing

**Build/Dev:**
- TypeScript compiler (noEmit via Next.js/Webpack)
- tsx ^4.21.0 - TypeScript script runner (seeds, migrations)
- cross-env ^10.1.0 - Cross-platform env vars
- eslint 9.x (`eslint-config-next`) - Linting
- Prettier ^3.8.1 - Formatting (`singleQuote: true, trailingComma: 'all', semi: false`)

### Frontend (`frontend/`)

**Core:**
- SvelteKit ^2.47.2 - Full-stack frontend framework
- Svelte ^5.41.1 - Component framework (Svelte 5 runes syntax)
- `@sveltejs/adapter-node` ^5.4.0 - Node.js SSR adapter (NOT adapter-auto)
- Vite ^7.1.11 - Build tool

**CSS:**
- Tailwind CSS ^4.1.15 - Utility-first CSS via `@tailwindcss/vite` plugin
- `@tailwindcss/forms` ^0.5.10 - Form reset styles
- `@tailwindcss/typography` ^0.5.19 - Prose styles
- tailwind-merge ^3.3.1 - Class merging utility
- clsx ^2.1.1 - Conditional class utility

**UI Components:**
- bits-ui ^2.15.4 - Headless accessible UI primitives
- mode-watcher ^1.1.0 - Dark/light mode management

**Localization:**
- `@internationalized/date` ^3.10.1 - Date/time formatting

**CMS Integration:**
- `@payloadcms/sdk` ^3.69.0 - Payload REST SDK for frontend-to-CMS calls
- lexical-html-converter ^1.1.2 - Convert Payload Lexical rich text to HTML
- Frontend syncs CMS types via script: `sync-cms-types` (copies `cms/src/payload-types.ts` to `frontend/src/lib/server/cms/payload-types.ts`)

**Testing:**
- Vitest ^3.2.4 - Test runner (two projects: `client` in browser, `server` in node)
- `@vitest/browser` ^3.2.4 - Browser-mode tests
- vitest-browser-svelte ^0.1.0 - Svelte browser test support
- Playwright ^1.56.1 - E2E tests (`frontend/playwright.config.ts`)

**Storybook:**
- Storybook ^9.1.13 - Component docs/stories
- `@storybook/sveltekit` - SvelteKit integration
- `@chromatic-com/storybook` - Chromatic visual testing (integration present, not confirmed active)

**Build/Dev:**
- eslint 9.x (`eslint-plugin-svelte`, `typescript-eslint`) - Linting
- Prettier ^3.6.2 with `prettier-plugin-svelte` + `prettier-plugin-tailwindcss` - Formatting
  - `useTabs: true, singleQuote: true, trailingComma: 'none', printWidth: 100`

## Key Dependencies

**Critical:**
- `payload` 3.74.0 (`cms/`) - Core CMS engine
- `@payloadcms/sdk` ^3.69.0 (`frontend/`) - Frontend accesses CMS via REST SDK at `PAYLOAD_API_URL`
- `redis` ^5.10.0 (`cms/`) - Direct Redis client for Travelpayouts cache L1
- `@aws-sdk/client-s3` + `@aws-sdk/lib-storage` ^3.982.0 - S3 media uploads
- `sharp` 0.34.5 - Image processing for Payload media uploads

**ETG Hotel Integration (⚠️ PLANNED — not yet installed):**
- `fzstd` — Zstandard decompression for ETG dump files (.jsonl.zst format)

**Infrastructure:**
- `graphql` ^16.12.0 - Payload GraphQL API support
- `dotenv` 17.2.3 - Env var loading in CMS

**Scheduling (⚠️ PLANNED — not yet configured):**
- Ofelia — Docker-based job scheduler for periodic ETG dump imports (incremental hotel/review/POI updates). Runs as a sidecar container in `devops/backend.compose.yml`

## Configuration

**Environment (CMS `cms/.env.example`):**
- `DATABASE_URI` - MongoDB connection string
- `PAYLOAD_SECRET` - Payload JWT secret
- `YANDEX_RASP_API_KEY` - Yandex Rasp API key
- `TRAVELPAYOUTS_TOKEN` - Travelpayouts/Aviasales API token
- `TRAVELPAYOUTS_MARKER` - Affiliate marker
- `TRAVELPAYOUTS_BASE_URL` - Base URL (default: `https://api.travelpayouts.com`)
- `TUTU_BASE_URL` - Tutu railways API base URL (default: `https://suggest.travelpayouts.com`)
- `CACHE_ENABLED` - Enable caching (default: `true`)
- `CACHE_DEFAULT_TTL` - Cache TTL seconds (default: `3600`)
- `REDIS_URL` - Redis connection string (optional; falls back to in-memory)
- `GEO_DETECTION_ENABLED` - Enable geolocation detection (default: `true`)
- `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT` - S3 media storage
- `ETG_API_KEY` - ETG/Worldota API key (Basic auth username)
- `ETG_API_PASSWORD` - ETG/Worldota API password (Basic auth password)
- `ETG_BASE_URL` - ETG API base URL (default: `https://api.worldota.net`)
- `ETG_PARTNER_SLUG` - Ostrovok partner slug for affiliate deep-links

**Environment (Frontend `frontend/.env`):**
- `PAYLOAD_API_URL` - URL to Payload CMS REST API (e.g., `http://payload:3000/api`)
- `S3_ENDPOINT` - S3 endpoint for media URLs

**Build:**
- CMS: `cms/next.config.mjs` (wrapped with `withPayload`), `cms/tsconfig.json` (path aliases: `@/*` → `src/*`, `@payload-config`)
- Frontend: `frontend/svelte.config.js` (adapter-node), `frontend/vite.config.ts` (Tailwind + SvelteKit plugins, vitest config), `frontend/tsconfig.json` (extends `.svelte-kit/tsconfig.json`)

## Platform Requirements

**Development:**
- Node.js >=18.20.2 || >=20.9.0
- pnpm 9.x or 10.x
- Docker + Docker Compose (for MongoDB, Redis, Traefik)
- MongoDB instance
- Redis instance (optional; in-memory fallback available)

**Production:**
- Docker containers on custom VPS
- Traefik as reverse proxy with automatic TLS (Let's Encrypt via `tlschallenge`)
- Services: `frontend` (port 5000), `payload`/CMS (port 3000), MongoDB (port 27017), Redis (8.2-alpine)
- Container orchestration via Docker Compose (`devops/backend.compose.yml`, `devops/frontend.compose.yml`, `devops/devops.compose.yml`)
- Portainer for container management UI

---

*Stack analysis: 2026-03-08, updated 2026-04-11 (ETG hotel integration)*
