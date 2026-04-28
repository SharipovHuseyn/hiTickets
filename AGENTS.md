# hitickets ticket and hotels aggregator

## Mandatory Serena Protocol (MUST)

For every NEW SESSION and immediately AFTER context compression:

1. Call `serena_activate_project("mvp-bot-constructor")`
2. Call `serena_initial_instructions()`
3. Call `serena_get_current_config()`
4. In the first user-facing reply print: `SERENA_READY: <version>, <project>`
   Before steps 1-4, do NOT use non-Serena code exploration/edit tools.
   Serena-first workflow:

- discovery: `get_symbols_overview`, `find_symbol`, `search_for_pattern`
- references: `find_referencing_symbols`
- edits: `replace_symbol_body`, `replace_content`, `insert_before_symbol`, `insert_after_symbol`, `rename_symbol`, `safe_delete_symbol`
  Fallback to non-Serena tools is allowed only if:
  a) non-code file is required,
  b) Serena tool failed for this operation,
  c) user explicitly requested full-file read.
  When fallback is used, state one-line reason.

## Repository Structure

Monorepo with three packages (no workspace manager):

| Directory   | Stack                                  | Port |
| ----------- | -------------------------------------- | ---- |
| `cms/`      | Payload CMS 3.x + Next.js 16 + MongoDB | 3000 |
| `frontend/` | SvelteKit + Svelte 5 + Tailwind 4      | 5173 |
| `devops/`   | Docker Compose + Traefik configs       | -    |

Each package has its own `pnpm` lockfile. Run commands from within each directory.

## Critical Workflow: Type Sharing

CMS types must be manually synced to frontend:

```bash
# After changing any Payload collection/global
cd cms && pnpm generate:types
cd ../frontend && pnpm sync-cms-types
```

This copies `cms/src/payload-types.ts` to `frontend/src/lib/server/cms/payload-types.ts`.

## Commands

### CMS (`cms/`)

```bash
pnpm dev              # Start dev server (localhost:3000)
pnpm devsafe          # Clean .next cache then start dev
pnpm generate:types   # Regenerate payload-types.ts after schema changes
pnpm seed             # Seed all entities (countries, cities, airports, airlines)
pnpm seed airports    # Seed specific entity
pnpm test:int         # Integration tests (vitest)
pnpm test:e2e         # E2E tests (playwright, requires dev server)
pnpm lint             # ESLint
```

### Frontend (`frontend/`)

```bash
pnpm dev              # Start dev server (localhost:5173)
pnpm check            # svelte-check typecheck
pnpm lint             # Prettier + ESLint
pnpm test:unit        # Unit tests (vitest browser mode)
pnpm test:e2e         # E2E tests (playwright, builds first)
pnpm storybook        # Storybook on port 6006
pnpm sync-cms-types   # Pull types from CMS
```

## Environment Setup

CMS requires `.env` (copy from `.env.example`):

- `DATABASE_URI` - MongoDB connection string
- `PAYLOAD_SECRET` - Any secret string
- `REDIS_URL` - Optional for caching (falls back to in-memory)
- Various API keys for Travelpayouts, Yandex, ETG integrations

## Architecture Notes

- **Localization**: ru (default), en. CMS has fallback enabled.
- **Collections**: ~40 Payload collections/globals. Main data: Countries, Cities, Airports, Airlines. Many page config globals (FlightsPage, HotelsPage, etc.)
- **External APIs**: Travelpayouts (flights/hotels), Yandex Rasp (schedules), Tutu (railways), ETG/Worldota (hotels)
- **Caching**: Redis-backed CacheManager initialized on CMS startup
- **Storage**: S3-compatible for media uploads

### Frontend Internal Link Rule

For all internal application links in `frontend/`, follow the SvelteKit internal link pattern and treat it as an architectural rule.

Core requirements:

- Internal links must use a dedicated shared type such as `AppHref`
- Internal links must be rendered with `resolve(...)` from `$app/paths`
- Components must not use local casts like `resolve(href as '/')`
- Components must not introduce proxy helpers like `toHref(...)` only to satisfy typing
- Link normalization must happen at the data boundary (placeholder data, CMS mappers, adapters), not inside UI components
- External URLs and hash anchors must be modeled separately from internal app links
- Hash anchors must use a dedicated shared type such as `AppAnchorHref`, not an inline template literal type repeated across components

Required rendering pattern:

```ts
import { resolve } from '$app/paths';
import type { AppHref } from '$lib/types/navigation';

// internal link
<a href={resolve(href)}>...</a>

// anchor link
import type { AppAnchorHref } from '$lib/types/navigation';
<a href={anchor}>...</a>
```

Do not do this for internal links:

```ts
<a href={href}>...</a>
<a href={resolve(href as '/')}>...</a>
const toHref = (value: string) => value as never;
```

Full architecture documentation:

- `docs/architecture/frontend-internal-links.md`

When working on frontend components, always check and follow that document before changing link models or `href` rendering.

## Testing Structure

CMS tests in `cms/tests/`:

- `unit/` - Unit tests
- `int/` - Integration tests (vitest: `*.int.spec.ts`)
- `e2e/` - E2E tests (playwright)

Frontend tests:

- `src/**/*.spec.ts` - Unit tests (vitest browser)
- `e2e/` - E2E tests (playwright)

## Docker

Development stack via `devops/`:

```bash
# From devops/
docker compose -f backend.compose.yml up    # CMS + MongoDB + Redis
docker compose -f frontend.compose.yml up   # Frontend
docker compose -f devops.compose.yml up     # Traefik
```

Requires external volumes: `mongo_data`, `redis_data` and network `traefik_network`.
