import type { PageServerLoad } from './$types';
import { getCountriesSlugs } from '$lib/server/cms/countries';
import type { LocaleOption } from '$lib/server/cms/api';
import { findGlobal } from '$lib/server/cms/api';
import { lexicalConverter } from 'lexical-html-converter';


export const load: PageServerLoad = async (event) => {
	const userLocale = (event.locals.userPrefs.locale as LocaleOption) || 'ru';
	const slugs = await getCountriesSlugs(userLocale);

	// Загрузить данные страницы countries-page для hero и SEO блока
	let pageData = null;
	try {
		pageData = await findGlobal('countries-page', { locale: userLocale });
		if (pageData?.seoBlock?.text) {
			const seoBlockDescription = lexicalConverter.convert({ editorState: pageData.seoBlock.text });
			pageData.seoBlock.text = seoBlockDescription.html;
		}
		console.log('[countries +page.server] Countries page data loaded:', pageData);
	} catch (error) {
		console.error('[countries +page.server] Error loading page data:', error);
	}

	return {
		slugs,
		pageData
	};
};
