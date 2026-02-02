import type { PageServerLoad } from './$types';
import { getAirlinesSlugs } from '$lib/server/cms/airlines';
import { findGlobal } from '$lib/server/cms/api';

export const load: PageServerLoad = async (event) => {
	const slugs = await getAirlinesSlugs(event.locals.locale);
	// console.debug('[LOAD] Airlines slugs:', slugs.docs);

	// Загрузить данные страницы airlines-page для hero и SEO блока
	let pageData = null;
	try {
		pageData = await findGlobal('airlines-page', {
			locale: event.locals.userPrefs?.locale || 'ru'
		});
		console.log('[airlines +page.server] Airlines page data loaded');
	} catch (error) {
		console.error('[airlines +page.server] Error loading page data:', error);
	}

	return {
		slugs,
		pageData
	};
};
