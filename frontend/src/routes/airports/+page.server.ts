import { getAirportsSlugs } from '$lib/server/cms/airport';
import type { PageServerLoad } from './$types';
import { findGlobal } from '$lib/server/cms/api';
import type { CmsLocaleOption } from '$lib/server/cms/locale-types';

export const load: PageServerLoad = async (event) => {
	const slugs = await getAirportsSlugs();
	// console.debug('[LOAD] Airports slugs:', slugs.docs);

	// Загрузить данные страницы airports-page для hero и SEO блока
	let pageData = null;
	try {
		pageData = await findGlobal('airports-page', {
			locale: (event.locals.userPrefs?.locale || 'ru') as CmsLocaleOption
		});
		console.log('[airports +page.server] Airports page data loaded');
	} catch (error) {
		console.error('[airports +page.server] Error loading page data:', error);
	}

	return {
		slugs,
		pageData
	};
};
