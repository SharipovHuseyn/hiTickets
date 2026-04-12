import type { PageServerLoad } from './$types';
import { findGlobal } from '$lib/server/cms/api';
import { lexicalConverter } from 'lexical-html-converter';
import type { CmsLocaleOption } from '$lib/server/cms/locale-types';

export const load: PageServerLoad = async (event) => {
	const privacy = await findGlobal('privacy-policy', {
		locale: event.locals.userPrefs.locale as CmsLocaleOption
	});
	console.log('privacy', privacy);
	let parsedHtml = '';

	if (privacy?.content) {
		const result = lexicalConverter.convert({ editorState: privacy.content });
		parsedHtml = result.html;
	}

	return {
		title: privacy.heading,
		content: parsedHtml,
		meta: privacy.meta
	};
};
