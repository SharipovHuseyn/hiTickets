import type { PageServerLoad } from './$types';
import { getAirlinesSlugs } from '$lib/server/cms/airlines';
import { findGlobal, type LocaleOption } from '$lib/server/cms/api';
import { lexicalConverter } from 'lexical-html-converter';

export const load: PageServerLoad = async (event) => {
	const userLocale = (event.locals.userPrefs.locale as LocaleOption) || 'ru';
	const slugs = await getAirlinesSlugs(userLocale);
	// console.debug('[LOAD] Airlines slugs:', slugs.docs);

	// Загрузить данные страницы airlines-page для hero и SEO блока
	let pageData = null;
	try {
		pageData = await findGlobal('airlines-page', {
			locale: userLocale
		});
		if (pageData?.seoBlock?.text) {
			const seoBlockDescription = lexicalConverter.convert({ editorState: pageData.seoBlock.text });
			pageData.seoBlock.text = seoBlockDescription.html;
		}
	} catch (error) {
		console.error('[airlines +page.server] Error loading page data:', error);
	}

	return {
		slugs,
		pageData
	};
};
