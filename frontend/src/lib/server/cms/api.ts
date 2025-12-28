import type { PaginatedDocs } from './custom-types';
import cms from './payload';
import type { Config } from './payload-types';

type FindOptions = Omit<Parameters<typeof cms.find>[0], 'collection'>;
type Collections = Config['collections'];
type TypedLocale = Config['locale'];
type LocaleOption = 'all' | TypedLocale | undefined;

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

export { findInCollection, type LocaleOption };
