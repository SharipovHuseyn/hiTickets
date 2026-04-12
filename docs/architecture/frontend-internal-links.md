# Frontend Architecture Rule: Internal Links and `resolve(...)`

## Status

Accepted

## Scope

This rule applies to the `frontend/` package and all Svelte/SvelteKit components, shared UI primitives, page sections, placeholder data, CMS-to-frontend mappers, and any other code that produces links rendered in the frontend.

## Decision

For all **internal application links**, the project must use the SvelteKit path resolution pattern:

- internal links are modeled with a dedicated project type
- internal links are rendered with `resolve(...)` from `$app/paths`
- components must not perform local type casts or introduce wrapper helpers only to satisfy link typing
- link normalization must happen at the data boundary, not inside UI components

In practice, the target component pattern is:

```/dev/null/example.svelte#L1-12
<script lang="ts">
	import { resolve } from '$app/paths';
	import type { AppHref } from '$lib/types/navigation';

	interface Props {
		href: AppHref;
	}

	let { href }: Props = $props();
</script>

<a href={resolve(href)}>Open</a>
```

## Why this rule exists

SvelteKit expects internal navigation paths to be resolved through its path utilities so that links remain correct when:

- a base path is configured
- deployment paths differ between environments
- route-aware typing is enabled
- the codebase grows and links are reused across many components

Without a consistent rule, the codebase tends to drift into several anti-patterns:

- raw `href={someString}` for internal links
- local casts such as `resolve(href as '/')`
- ad hoc helpers like `toHref(...)`
- inconsistent treatment of internal, external, and anchor links
- UI components compensating for weak or ambiguous data models

This rule prevents that drift and keeps routing concerns explicit, typed, and centralized.

## Architectural principles

### 1. Internal links are a first-class domain concept

If a value represents navigation within the app, it must not be typed as an unconstrained `string` by default. It should use a dedicated project type such as `AppHref`.

This makes the intent explicit:

- this value is for internal navigation
- this value is expected to be safe for `resolve(...)`
- this value should not be confused with an external URL or a hash anchor

### 2. Components render links, they do not repair them

A component should receive a correctly typed internal link and render it with `resolve(...)`.

A component must not:

- guess whether a string is internal
- cast arbitrary strings to route types
- create local proxy helpers that only wrap a cast
- normalize malformed link data inline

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

## Required project pattern

### Internal links

Internal links must:

- use a dedicated type such as `AppHref`
- be rendered with `resolve(...)`

Example:

```/dev/null/internal-link.svelte#L1-12
<script lang="ts">
	import { resolve } from '$app/paths';
	import type { AppHref } from '$lib/types/navigation';

	interface Props {
		href: AppHref;
	}

	let { href }: Props = $props();
</script>

<a href={resolve(href)}>Details</a>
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

Use a dedicated shared type such as `AppAnchorHref` from the shared navigation types module instead of repeating an inline template literal type in components.

Example:

```/dev/null/anchor-link.svelte#L1-12
<script lang="ts">
	import type { AppAnchorHref } from '$lib/types/navigation';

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
import type { AppAnchorHref, AppHref } from '$lib/types/navigation';

export type LinkTarget =
	| { kind: 'internal'; href: AppHref }
	| { kind: 'external'; url: string }
	| { kind: 'anchor'; anchor: AppAnchorHref };
```

Then render each case explicitly.

## Project conventions

### Recommended shared type location

Create and maintain a shared navigation type module in the frontend, for example:

- `frontend/src/lib/types/navigation.ts`

Recommended exports:

- `AppHref` for internal links
- `AppAnchorHref` for hash/anchor links
- optional explicit types for external links if needed
- optional discriminated unions for mixed link targets

### Naming conventions

Use names that communicate intent:

- `href: AppHref` for internal links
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

### Local cast inside component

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

1. define the prop as `AppHref`
2. import `resolve` from `$app/paths`
3. render the link with `href={resolve(href)}`
4. ensure the caller passes a correctly typed internal link

### For existing code

When refactoring existing components:

1. identify whether each `href` is internal, external, or anchor-based
2. replace internal `string` link fields with `AppHref`
3. update upstream data definitions and mappers first
4. remove local casts and helper wrappers from components
5. replace raw internal `href={...}` with `href={resolve(...)}`
6. keep external and anchor links explicit and separate

### For placeholder and CMS data

If placeholder data or mapped CMS data contains internal links, type them as internal links at the source.

Do this:

```/dev/null/good-data.ts#L1-8
import type { AppHref } from '$lib/types/navigation';

export interface HotelCardData {
	name: string;
	href: AppHref;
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
- If internal, is it typed as `AppHref`?
- If internal, is it rendered with `resolve(...)`?
- Is the component free of local casts for link typing?
- Is normalization happening upstream instead of in the component?
- If the field can represent multiple link kinds, is the model explicit?

## Consequences

### Positive

- consistent SvelteKit-compliant internal navigation
- cleaner components with less routing noise
- stronger type safety
- easier future support for base paths and deployment changes
- clearer separation between data modeling and rendering

### Trade-offs

- existing `string` link fields must be migrated
- placeholder and mapper layers need stronger typing
- mixed link models require explicit unions instead of convenience strings

These trade-offs are intentional and acceptable for a new codebase that prioritizes correctness and consistency.

## Rule summary

Use this rule everywhere in the frontend:

- **Internal link** → dedicated internal link type + `resolve(...)`
- **External link** → plain external URL, no `resolve(...)`
- **Anchor link** → explicit anchor type, no `resolve(...)`
- **Never cast links locally inside components**
- **Never add wrapper helpers that only hide link casts**
- **Normalize links at the data boundary**