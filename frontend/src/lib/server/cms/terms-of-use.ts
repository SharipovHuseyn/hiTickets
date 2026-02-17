import { findGlobal } from './api';
import type { LocaleOption } from './api';

async function getTermsOfUse(locale?: LocaleOption) {
	const terms = await findGlobal('terms-of-use', {
		locale
	});

	return terms || null;
}

export { getTermsOfUse };
