import type { PageServerLoad } from './$types';
import { findGlobal, type LocaleOption } from '$lib/server/cms/api';

export interface CountryCard {
	name: string;
	isoCode: string;
	image: string;
	price?: number | null;
}

/**
 * Server load for flights page
 * Fetches country cards data from CMS
 */
export const load: PageServerLoad = async ({ parent, cookies, fetch: serverFetch, locals }) => {
	const { userGeo } = await parent();
	const userLocale = locals.userPrefs.locale as LocaleOption || 'ru';
	let countryCards: CountryCard[] = [];

	try {
		const locale = cookies.get('locale') || 'ru';
		const currency = cookies.get('currency') || 'RUB';

		console.log('[flights +page.server] Fetching country cards for origin:', userGeo?.iataCode);

		// Fetch country cards from our frontend API endpoint using SvelteKit's fetch
		const queryParams = new URLSearchParams({
			locale,
			currency
		});

		if (userGeo?.iataCode) {
			queryParams.append('origin', userGeo.iataCode);
		}

		const response = await serverFetch(`/api/flights/country-cards?${queryParams}`, {
			headers: {
				Accept: 'application/json'
			}
		});

		if (response.ok) {
			const data = await response.json();
			if (data.success && data.data) {
				countryCards = data.data;
				console.log('[flights +page.server] Loaded country cards:', countryCards.length);
			} else {
				console.error('[flights +page.server] Failed to load country cards:', data.error);
			}
		} else {
			console.error('[flights +page.server] API error:', response.status);
		}
	} catch (error) {
		console.error('[flights +page.server] Error fetching country cards:', error);
	}

	// Загрузить данные страницы flights-page для hero и SEO блока
	let pageData = null;
	try {
		pageData = await findGlobal('flights-page', { locale:userLocale });
		console.log('[flights +page.server] Flights page data loaded');
		console.log('[flights +page.server] Data: ', pageData);
	} catch (error) {
		console.error('[flights +page.server] Error loading page data:', error);
	}

	return {
		countryCards,
		userPrefs: locals.userPrefs,
		pageData
	};
};
