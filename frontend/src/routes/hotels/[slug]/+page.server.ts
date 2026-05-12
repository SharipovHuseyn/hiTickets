import type { PageServerLoad } from './$types';
import { findGlobal, type LocaleOption } from '$lib/server/cms/api';
import type { HotelsHotelDetailsPage } from '$lib/server/cms/payload-types';

export const load: PageServerLoad = async ({ params, locals }) => {
	const locale = (locals.userPrefs?.locale as LocaleOption) || 'ru';
	const pageData = (await findGlobal('hotels-hotel-details-page', { locale })) as
		| HotelsHotelDetailsPage
		| null;

	return {
		slug: params.slug,
		locale,
		pageData
	};
};
