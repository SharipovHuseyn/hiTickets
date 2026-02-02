import type { PageServerLoad } from './$types';
import { findGlobal } from '$lib/server/cms/api';
import { lexicalConverter } from 'lexical-html-converter';

export const load: PageServerLoad = async (event) => {
	const terms = await findGlobal('terms-of-use', {
		locale: event.locals.userPrefs.locale
	});

	let parsedHtml = '';

	if (terms?.content) {
		const result = lexicalConverter.convert({ editorState: terms.content });
		parsedHtml = result.html;
	}

	return {
        title: terms.heading,
		content: parsedHtml,
		meta: terms.meta
	};
};
