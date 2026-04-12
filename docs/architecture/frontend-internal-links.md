# Frontend Architecture Rule: Internal Links and `resolve(...)`

## Status

Accepted

## Scope

This rule applies to the `frontend/` package and all Svelte/SvelteKit components, shared UI primitives, page sections, placeholder data, CMS-to-frontend mappers, and any other code that produces links rendered in the frontend.

## Decision

For all **internal application links**, the project must use SvelteKit's built-in route types together with path resolution utilities:

- internal links are modeled with SvelteKit route types from `$app/types`
- internal links are rendered with `resolve(...)` from `$app/paths`
- the project must prefer built-in route types such as `Pathname` and `RouteId` over custom replacements like `AppHref`
- components must not invent parallel route-typing systems when SvelteKit already provides the canonical source of truth
- link normalization must happen at the data boundary, not inside UI components
- when iterating over typed internal links, a narrow cast inside `resolve(...)` is acceptable because it works around a TypeScript overload limitation rather than a data-modeling problem

In practice, the target component pattern is:

```/dev/null/example.svelte#L1-12
<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';

	interface Props {
		href: Pathname;
	}

	let { href }: Props = $props();
</script>

<a href={resolve(href as any)}>Open</a>
```

For direct literal links, prefer letting TypeScript infer the exact route literal:

```/dev/null/direct-literal.svelte#L1-8
<script lang="ts">
	import { resolve } from '$app/paths';
</script>

<a href={resolve('/about')}>About</a>
```

## Why this rule exists

SvelteKit already generates route-aware types from the filesystem router. Recreating those types manually introduces duplication and drift.

Using the built-in route types keeps links correct when:

- a base path is configured
- deployment paths differ between environments
- route-aware typing is enabled
- routes are added, renamed, or removed
- the codebase grows and links are reused across many components

Without a consistent rule, the codebase tends to drift into several anti-patterns:

- raw `href={someString}` for internal links
- custom project types that duplicate SvelteKit route types
- local casts spread across unrelated components without a clear reason
- ad hoc helpers like `toHref(...)`
- inconsistent treatment of internal, external, and anchor links
- UI components compensating for weak or ambiguous data models

This rule keeps routing concerns explicit, typed, and aligned with the framework.

## Architectural principles

### 1. Internal links should use the framework's canonical route types

If a value represents navigation within the app, it must not be typed as an unconstrained `string` by default.

Use SvelteKit's generated route types:

- `Pathname` for resolved internal pathnames that do not require route params at the callsite
- `RouteId` when working with route IDs and parameterized routes
- literal route strings where inference is sufficient

Do not create a parallel custom type like `AppHref` when the framework already provides the authoritative route model.

### 2. Components render links, they do not repair them

A component should receive a correctly typed internal link and render it with `resolve(...)`.

A component must not:

- guess whether a string is internal
- accept arbitrary `string` values for internal navigation
- normalize malformed link data inline
- create wrapper helpers that only hide casts or route typing

If a component needs to "fix" a link before rendering it, the problem is almost always in the upstream data model.

### 3. Normalize at the boundary

Link normalization belongs at the boundary where data enters the frontend, for example:

- placeholder/mock data definitions
- CMS mapping layers
- API adapters
- transformation utilities that prepare view models

By the time data reaches a Svelte component, the link should already be modeled correctly.

### 4. Internal, external, and anchor links are different concepts

These link categories must not be mixed under one ambiguous `string` field unless there is an explicit discriminated model.

Use separate modeling for:

- internal app links
- external URLs
- hash/anchor links

If a field can represent more than one category, use an explicit union with a discriminator.

### 5. TypeScript overload limitations are real and acceptable to work around narrowly

SvelteKit's `resolve(...)` is strongly typed through overloads. In some cases, especially inside:

- `{#each}` loops
- generic wrapper components
- reusable navigation primitives

TypeScript widens a route literal into a union and can no longer match a single overload.

In those cases, a narrow cast inside `resolve(...)` is acceptable:

- only when the value is already modeled with SvelteKit route types
- only as a workaround for overload resolution
- not as a substitute for proper data modeling

This is a TypeScript limitation, not an architectural failure.

## Required project pattern

### Internal links

Internal links must:

- use SvelteKit route types such as `Pathname`
- be rendered with `resolve(...)`

Example:

```/dev/null/internal-link.svelte#L1-12
<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';

	interface Props {
		href: Pathname;
	}

	let { href }: Props = $props();
</script>

<a href={resolve(href as any)}>Details</a>
```

### Direct route literals

When the route is written inline and known statically, prefer direct literals and inference:

```/dev/null/internal-literal.svelte#L1-8
<script lang="ts">
	import { resolve } from '$app/paths';
</script>

<a href={resolve('/countries')}>Countries</a>
```

### Route IDs with params

When resolving parameterized routes, use `RouteId`-compatible literals and pass params explicitly:

```/dev/null/route-id-link.svelte#L1-10
<script lang="ts">
	import { resolve } from '$app/paths';

	const href = resolve('/blog/[slug]', {
		slug: 'hello-world'
	});
</script>

<a href={href}>Post</a>
```

### External links

External links must remain plain external URLs and must not be passed through `resolve(...)`.

Example:

```/dev/null/external-link.svelte#L1-11
<script lang="ts">
	interface Props {
		url: string;
	}

	let { url }: Props = $props();
</script>

<a href={url} target="_blank" rel="noreferrer">External site</a>
```

### Anchor links

Hash links must be modeled explicitly and must not be treated as route paths.

Use a dedicated shared type for anchors instead of repeating inline template literal types in components.

Example:

```/dev/null/anchor-link.svelte#L1-12
<script lang="ts">
	type AppAnchorHref = `#${string}`;

	interface Props {
		anchor: AppAnchorHref;
	}

	let { anchor }: Props = $props();
</script>

<a href={anchor}>Jump to section</a>
```

### Mixed link sources

If a component can receive either an internal or external link, use an explicit discriminated union.

Example:

```/dev/null/mixed-link.ts#L1-15
import type { Pathname } from '$app/types';

type AppAnchorHref = `#${string}`;

export type LinkTarget =
	| { kind: 'internal'; href: Pathname }
	| { kind: 'external'; url: string }
	| { kind: 'anchor'; anchor: AppAnchorHref };
```

Then render each case explicitly.

## Project conventions

### Recommended type sources

Use the following sources by default:

- `$app/types` for internal route types
- a shared frontend type for anchors if needed, for example `AppAnchorHref = \`#${string}\``

Recommended internal link types:

- `Pathname` for internal links passed into components
- `RouteId` when working with route IDs and params
- direct route literals when the value is static and local

### Naming conventions

Use names that communicate intent:

- `href: Pathname` for internal links
- `url: string` for external URLs
- `anchor: AppAnchorHref` for hash links

Avoid ambiguous names when the link category matters.

If a field is internal, prefer:

- `href`
- `internalHref`

If a field is external, prefer:

- `url`
- `externalUrl`

## Anti-patterns

The following patterns are not allowed for internal links.

### Raw internal string rendered directly

```/dev/null/bad-raw-string.svelte#L1-9
<script lang="ts">
	interface Props {
		href: string;
	}

	let { href }: Props = $props();
</script>

<a href={href}>Open</a>
```

Why this is bad:

- it bypasses SvelteKit path resolution
- it weakens type safety
- it makes internal links indistinguishable from arbitrary strings

### Custom route type that duplicates SvelteKit

```/dev/null/bad-custom-type.ts#L1-4
export type AppHref = '/' | '/about' | '/contacts';
```

Why this is bad:

- it duplicates framework-generated knowledge
- it drifts when routes change
- it creates a second source of truth

### Local cast used to hide weak typing

```/dev/null/bad-cast.svelte#L1-9
<script lang="ts">
	import { resolve } from '$app/paths';

	let { href }: { href: string } = $props();
</script>

<a href={resolve(href as '/')}>Open</a>
```

Why this is bad:

- it hides a data modeling problem
- it spreads unsafe casts across components
- it creates noisy, fragile templates

### Proxy helper that only wraps a cast

```/dev/null/bad-helper.svelte#L1-12
<script lang="ts">
	const toHref = (value: string) => value as never;

	let { href }: { href: string } = $props();
</script>

<a href={toHref(href)}>Open</a>
```

Why this is bad:

- it adds indirection without semantics
- it does not improve correctness
- it violates the single source of truth principle

## Implementation guidance

### For new code

When adding a new component that renders an internal link:

1. define the prop with a SvelteKit route type such as `Pathname`
2. import `resolve` from `$app/paths`
3. render the link with `href={resolve(href as any)}` if overload resolution requires it
4. ensure the caller passes a correctly typed internal link

If the route is a direct literal, prefer `resolve('/some-route')` and let TypeScript infer the exact type.

### For existing code

When refactoring existing components:

1. identify whether each `href` is internal, external, or anchor-based
2. replace internal `string` link fields with `Pathname` or another appropriate SvelteKit route type
3. update upstream data definitions and mappers first
4. replace raw internal `href={...}` with `href={resolve(...)}`
5. use a narrow cast inside `resolve(...)` only when TypeScript overload resolution requires it
6. keep external and anchor links explicit and separate

### For placeholder and CMS data

If placeholder data or mapped CMS data contains internal links, type them with SvelteKit route types at the source.

Do this:

```/dev/null/good-data.ts#L1-8
import type { Pathname } from '$app/types';

export interface HotelCardData {
	name: string;
	href: Pathname;
}
```

Do not do this:

```/dev/null/bad-data.ts#L1-8
export interface HotelCardData {
	name: string;
	href: string;
}
```

## Review checklist

When reviewing frontend code, verify the following:

- Is this link internal, external, or an anchor?
- If internal, is it typed with a SvelteKit route type such as `Pathname`?
- If internal, is it rendered with `resolve(...)`?
- If a cast exists inside `resolve(...)`, is it there only because of TypeScript overload limitations?
- Is the component free of local casts that compensate for weak data typing?
- Is normalization happening upstream instead of in the component?
- If the field can represent multiple link kinds, is the model explicit?

## Consequences

### Positive

- consistent SvelteKit-compliant internal navigation
- no duplicated route typing system
- stronger alignment with framework-generated types
- easier maintenance when routes change
- clearer separation between data modeling and rendering

### Trade-offs

- some `resolve(...)` calls in loops or generic components may require a narrow cast
- existing `string` link fields must be migrated
- placeholder and mapper layers need stronger typing
- mixed link models require explicit unions instead of convenience strings

These trade-offs are intentional and acceptable for a codebase that prioritizes correctness and consistency.

## Rule summary

Use this rule everywhere in the frontend:

- **Internal link** → SvelteKit built-in route type + `resolve(...)`
- **External link** → plain external URL, no `resolve(...)`
- **Anchor link** → explicit anchor type, no `resolve(...)`
- **Prefer `Pathname` and `RouteId` over custom route types**
- **Allow a narrow cast inside `resolve(...)` only for TypeScript overload limitations**
- **Never use arbitrary `string` for internal links**
- **Never add wrapper helpers that only hide link casts**
- **Normalize links at the data boundary**