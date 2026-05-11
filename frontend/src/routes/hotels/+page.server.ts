import type { PageServerLoad } from './$types';
import { findGlobal, type LocaleOption } from '$lib/server/cms/api';
import type { ResolvedAmenity } from '$lib/types/hotels';

export interface HotelsPageData {
	pageGlobalData: Record<string, unknown> | null;
	discoverCountry: {
		isoCode: string;
		slug: string;
		name: string;
		etgRegionId: number | null;
		cities: Array<{
			slug: string;
			name: string;
			iataCode: string;
			etgRegionId: number | null;
		}>;
	} | null;
	bestHotelDestinations: Array<{
		isoCode: string;
		slug: string;
		name: string;
		etgRegionId: number | null;
		cities: Array<{
			slug: string;
			name: string;
			iataCode: string;
			etgRegionId: number | null;
		}>;
	}>;
	popularHotelsByCity: Array<{
		citySlug: string;
		cityName: string;
		iataCode: string;
		etgRegionId: number | null;
		countrySlug: string;
		countryName: string;
		isoCode: string;
		hotels: Array<{
			hid: number;
			hotel_info: {
				name: string | null;
				starRating: number | null;
				amenities: ResolvedAmenity[];
				primaryPhoto: string | null;
				images: string[];
				cityName: string;
				citySlug: string;
				countryName: string;
				countrySlug: string;
				isoCode: string;
			};
			reviews: {
				averageRating: number | null;
				reviewTitle: string | null;
				reviewCount: number | null;
			};
			pricePerNight: { value: number; currency: string } | null;
		}>;
	}>;
	hotelReviews: Array<{
		hid: number;
		hotelName: string | null;
		author: string | null;
		rating: number | null;
		reviewTitle: string | null;
		reviewCount: number | null;
		text: string | null;
		date: string | null;
	}>;
	travelJournal: null;
}

export interface HotelsPageError {
	code: string;
	message: string;
	statusCode: number;
}

export const load: PageServerLoad = async ({ parent, fetch: serverFetch, locals }) => {
	const { userGeo } = await parent();
	const locale = (locals.userPrefs?.locale as LocaleOption) || 'ru';
	const currency = locals.userPrefs?.currency || 'RUB';
	const country = locals.userGeo?.country || userGeo?.country || 'RU';
	const origin = locals.userGeo?.iataCode || userGeo?.iataCode;

	let hotelsPageData: HotelsPageData | null = null;
	let hotelsPageError: HotelsPageError | null = null;
	let pageData: Record<string, unknown> | null = null;

	try {
		const cmsBaseUrl = process.env.CMS_URL || 'http://localhost:3000';
		if (origin) {
			const queryParams = new URLSearchParams({ locale, currency, country, origin });

			const response = await serverFetch(`${cmsBaseUrl}/api/v1/hotels/page?${queryParams}`, {
				headers: { Accept: 'application/json' }
			});

			if (response.ok) {
				const body = await response.json();
				if (body.success && body.data) {
					hotelsPageData = body.data as HotelsPageData;
				} else {
					if (body.data) {
						hotelsPageData = body.data as HotelsPageData;
					}
					hotelsPageError = body.error as HotelsPageError;
					console.error('[hotels +page.server] API error:', body.error);
				}
			} else {
				const body = await response.json().catch(() => null);
				if (body?.data) {
					hotelsPageData = body.data as HotelsPageData;
				}
				hotelsPageError = (body?.error as HotelsPageError | undefined) ?? {
					code: 'HTTP_ERROR',
					message: `Hotels page API request failed with status ${response.status}`,
					statusCode: response.status
				};
				console.error('[hotels +page.server] HTTP error:', response.status, body?.error);
			}
		} else {
			console.warn(
				'[hotels +page.server] Skipping hotels page API request because origin is missing'
			);
		}
	} catch (error) {
		console.error('[hotels +page.server] Fetch error:', error);
	}

	try {
		pageData = (await findGlobal('hotels-page', { locale })) as unknown as Record<
			string,
			unknown
		> | null;
	} catch (error) {
		console.error('[hotels +page.server] Error loading page data:', error);
	}

	return {
		hotelsPageData,
		hotelsPageError,
		pageData,
		userPrefs: locals.userPrefs,
		locale,
		currency,
		country,
		origin: origin ?? null
	};
};
