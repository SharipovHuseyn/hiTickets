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

export {};
