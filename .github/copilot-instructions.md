# AI Coding Guide — ramis-travel

A travel booking platform monorepo with SvelteKit frontend and Payload CMS backend.

## Architecture Overview

**Monorepo structure** (`ramis.code-workspace`):

- `frontend/` — SvelteKit 2 + Svelte 5 (runes), TailwindCSS 4, adapter-node for production
- `cms/` — Payload CMS 3 + Next.js 15, MongoDB, bilingual (ru/en) content management
- `devops/` — Docker Compose orchestration (Traefik, Portainer, Redis, MongoDB)
- `docs/` — Integration guides (Travelpayouts API, Postman collections)

**Package manager:** pnpm, use `pnpm` commands.

## Project Conventions

### Frontend (Svelte 5 Runes)

Use these rules by default (reference implementation: `frontend/src/routes/flights/+page.svelte`):

**Component Props typing**:

- Props type name must be `Props`
- Simple props: use `interface Props { ... }`
- Extended props: use intersections (`type Props = {...} & HTML...Attributes`)
- When excluding keys, use `Omit<...>`

**Styling** (`frontend/src/app.css`):

- TailwindCSS 4 + design tokens via `@theme inline`
- Use CSS variables from the design system (`--color-*`, `--breakpoint-*`, `--radius-*`)
- Breakpoints: `tablet` (768px), `desktop` (1600px)
- Never use inline hex colors; use variables (e.g., `var(--accent-blue)`)
- Dark mode relies on `.dark` variable overrides

**Icons:**

- Keep SVG icons as standalone `.svelte` components in `frontend/src/lib/assets/figma/icons/`
- Use components directly (e.g., `<IconArrowRight />`) with optional props like `class`, `size`

**Testing:**

- Unit: `src/**/*.svelte.spec.ts` (Vitest browser mode, `@vitest/browser`)
- E2e: `e2e/*.test.ts` (Playwright)
- Component docs: `src/stories/*.stories.svelte` (Storybook)

### CMS (Payload v3)

**Collections vs Globals** (`cms/src/payload.config.ts`):

- Collections are repeatable entities (e.g., `Users`) and use `CollectionConfig`
- Globals are singletons, use `GlobalConfig`
- Collection/global configs live under `cms/src/collections/<Name>/config.ts`

**Localization:**

- Default locale is `ru`; fallback is `en`
- Keep bilingual fields enabled via `payload.config.ts` (`localization.locales`)
- For seeded external data, use `name_translations` pattern (see `cms/src/seed/index.ts`)

**Type generation:**

- After schema/collection changes run `cd cms && pnpm generate:types`
- Sync types to frontend via `pnpm sync-cms-types`

**SEO plugin:**

- Enabled for key content collections/globals (blog/articles, routes, geo entities, legal and ticket pages)
- Title pattern: `hitickets.ru — {doc.title}`
- Description source: `doc.excerpt`

**Seeding data** (`cms/src/seed/`):

- Run `pnpm seed` (or targeted: `pnpm seed countries cities airports`)
- Data sources: REST Countries, Travelpayouts, Yandex Rasp
- Slug normalization uses `cyrillicToLatin`; airports can include Yandex station codes

## Integration Points

### Frontend ↔ CMS

- Frontend consumes Payload REST/GraphQL APIs via `@payloadcms/sdk`
- Type safety: `frontend/src/lib/server/cms/payload-types.ts` (synced from CMS)

### Travelpayouts Integration

- Architecture: `docs/travelpayouts/01-CORE-INFRASTRUCTURE.md`, `02-AVIASALES-FLIGHTS.md`
- Implementation: `cms/src/integrations/travelpayouts/`
  - `core/` — HttpClient, CacheManager, RateLimiter
  - `providers/` — AviasalesProvider, BaseProvider
  - `utils/` — Geo utilities (city/country from headers)
- Provider registry pattern: `providerRegistry.register('aviasales', aviasalesProvider)`
- Cache: `TravelpayoutsCache` collection stores API responses

### Docker Orchestration

- `devops/backend.compose.yml` — CMS + MongoDB
- `devops/frontend.compose.yml` — SvelteKit app
- `devops/devops.compose.yml` — Traefik, Portainer, Redis

## Pre-commit Checks

```bash
# Frontend
cd frontend && pnpm check && pnpm lint && pnpm test

# CMS
cd cms && pnpm lint && pnpm test
```

## Follow these rules by default. If an exception is needed, provide a justification in the PR description and link to this guide.

## Core Principles & Workflow
1. **Never** modify generated files (`payload-types.ts`, `importMap.js`)
2. **Always** run `pnpm generate:types` after changing CMS collections
3. **Always** use CSS variables from `app.css`, not hardcoded colors
4. **Always** prefer native web standards over adding dependencies
5. **Code Style**: Use Prettier and ESLint configurations in project
6. **Branching**: Feature branches → merge to `main` via PRs
7. **Testing**: Write unit/integration tests for new features
8. **Always** apply best practices: SOLID, DRY, KISS, YAGNI, Separation of Concerns
9. **Do not** create additional documentation (READMEs) unless explicitly requested
10. **Always** ask 1-2 clarifying questions if the task is unclear or lacks context
11. **Always** request framework/SDK documentation using context7 (or relevant tool) when available
12. **Never** commit .env files or hardcode secrets. Use environment variables
13. **Commit Messages**: Follow Conventional Commits format (e.g., feat: add user login, fix: correct grid layout)
14. **Strict Typing**: Never use any. Use unknown with narrowing if type is uncertain
15. **Utility Types**: Use built-in utility types (Partial, Pick, Omit) for type transformations instead of manual definitions
16. **Immutability**: Prefer immutable data patterns. Use .map, .filter, .reduce over mutating loops (push, splice)
17. **Single Source of Truth**: Avoid empty wrappers/proxy functions. If a helper does not add semantics or simplify complexity, call the canonical utility directly
18. **Parse, Don't Validate**: Use libraries like Zod or Valibot to validate data at system boundaries (API inputs, URL params) instead of manual checks
19. **Semantic HTML**: Always use semantic tags (<main>, <article>, <button type="button"> for actions, <a> for navigation). Ensure Accessibility (A11y) standards
20. **Tailwind Best Practices**:
  - Use class={cn(...)} for conditional classes
  - Prefer theme config for repeated values (e.g., grid columns) over magic arbitrary values like grid-cols-[75px_...]
  - Always use CSS variables via Tailwind classes (e.g., bg-primary, text-muted) instead of hardcoded hex colors
21. **Svelte 5 Patterns**:
  - NO let: syntax or legacy reactivity ($: )
  - Always use Runes: $state, $derived, $effect, $props
  - Use {#snippet} instead of slots
  - Keep logic in .svelte.ts modules when shared
  - In $effect, avoid manual previous-value diffing for reactive props/state; prefer direct dependency tracking and idempotent sync. 
  - Never create effect cycles by reading and writing the same state in one effect path.
22. **Testing**: Write unit tests for util functions and integration tests for critical user flows
23. **Security**: Use a Secret Manager for production secrets. Never log PII (Personal Identifiable Information)

