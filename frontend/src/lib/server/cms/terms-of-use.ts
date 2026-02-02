import { findGlobal } from './api';

async function getTermsOfUse(locale?: string) {
	const terms = await findGlobal('terms-of-use', {
		locale
	});

	return terms || null;
}

export { getTermsOfUse };
