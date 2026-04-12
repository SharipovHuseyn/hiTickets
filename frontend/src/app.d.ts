// See https://svelte.dev/docs/kit/types#app.d.ts

import type { UserGeo, UserPrefs } from '$lib';

// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			userGeo: UserGeo;
			userPrefs: UserPrefs;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

// Stub for Payload CMS module augmentation in synced payload-types.ts
declare module 'payload' {
	// eslint-disable-next-line @typescript-eslint/no-empty-object-type
	interface GeneratedTypes {}
}

export {};
