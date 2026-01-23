// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			userGeo: {
				iataCode: string;
				city: string | null;
				country: string | null;
			};
			userPrefs: {
				currency: string;
				locale: string;
			};
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
