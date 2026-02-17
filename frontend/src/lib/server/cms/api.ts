import type { PaginatedDocs } from './custom-types';
import cms from './payload';
import type { Config } from './payload-types';
import type { CmsLocale, CmsLocaleOption } from './locale-types';

type FindOptions = Omit<Parameters<typeof cms.find>[0], 'collection'>;
type Collections = Config['collections'];
type Globals = Config['globals'];
type LocaleOption = CmsLocaleOption;

type FindGlobalOptions = {
	locale?: LocaleOption;
	fallbackLocale?: CmsLocale;
	draft?: boolean;
};

async function findInCollection<K extends keyof Collections>(
	collection: K,
	options: FindOptions = {}
): Promise<PaginatedDocs<Collections[K]>> {
	const { locale = 'ru', fallbackLocale = 'ru', ...restOptions } = options;

	try {
		const resp = await cms.find({
			collection,
			locale,
			fallbackLocale,
			...restOptions
		});
		return resp as PaginatedDocs<Collections[K]>;
	} catch (error) {
		console.error(`Ошибка при запросе коллекции ${collection} (локаль: ${locale}):`, error);
		throw new Error(
			`Ошибка при запросе коллекции ${collection}: ${
				error instanceof Error ? error.message : String(error)
			}`
		);
	}
}

async function findGlobal<K extends keyof Globals>(
	slug: K,
	options: FindGlobalOptions = {}
): Promise<Globals[K]> {
	const { locale = 'ru', fallbackLocale = 'ru', draft = false } = options;

	try {
		const resp = await cms.findGlobal({
			slug,
			locale,
			fallbackLocale,
			draft
		});
		return resp as Globals[K];
	} catch (error) {
		console.error(`Ошибка при запросе глобала ${slug} (локаль: ${locale}):`, error);
		throw new Error(
			`Ошибка при запросе глобала ${slug}: ${
				error instanceof Error ? error.message : String(error)
			}`
		);
	}
}

export { findInCollection, findGlobal, type LocaleOption, type CmsLocale };
