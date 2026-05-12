# Frontend Conventions

## Server Load Pattern

- When a page needs CMS globals, load them into a local `pageData` variable with `try/catch` and return the variable, not an inline `await` inside the returned object.
- Keep client-side hotel search results fetching on the client; `+page.server.ts` should only normalize URL params and preload page metadata/globals.

## SEO Pages

- Frontend pages that render SEO should use `SeoHead` with `siteGlobals` from the root layout data and `locale` passed through from page/server data.
- Breadcrumb JSON-LD should be built from `page.url.origin` so canonical schema URLs stay absolute and stable.
