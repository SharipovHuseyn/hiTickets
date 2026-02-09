import type { PageServerLoad } from './$types';
import { getCitiesSlugs } from '$lib/server/cms/cities';
import type { LocaleOption } from '$lib/server/cms/api';
import { findGlobal } from '$lib/server/cms/api';
import { lexicalConverter } from 'lexical-html-converter';

export const load: PageServerLoad = async (event) => {
	const userLocale = (event.locals.userPrefs.locale as LocaleOption) || 'ru';
	const slugs = await getCitiesSlugs(userLocale);

	// Загрузить данные страницы cities-page для hero и SEO блока
	let pageData = null;
	try {
		pageData = await findGlobal('cities-page', { locale: userLocale });
		if (pageData?.seoBlock?.text) {
			const seoBlockDescription = lexicalConverter.convert({ editorState: pageData.seoBlock.text });
			pageData.seoBlock.text = seoBlockDescription.html;
		}
	} catch (error) {
		console.error('[cities +page.server] Error loading page data:', error);
	}

	return {
		slugs,
		pageData
	};
};
