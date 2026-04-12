import type { Pathname, RouteId } from '$app/types';

export type AppHref = Pathname;
export type AppRouteId = RouteId;
export type AppAnchorHref = `#${string}`;
export type ExternalUrl = `http://${string}` | `https://${string}`;

export type LinkTarget =
	| { kind: 'internal'; href: AppHref }
	| { kind: 'external'; url: ExternalUrl | string }
	| { kind: 'anchor'; anchor: AppAnchorHref };
