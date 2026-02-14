export interface CacheStatusPart {
	key: string;
	value: 'hit' | 'miss' | 'n/a';
}

interface BuildCacheStatusOptions {
	separator?: ',' | '|';
	uppercase?: boolean;
}

export function buildCacheStatus(
	parts: CacheStatusPart[],
	options: BuildCacheStatusOptions = {},
): string {
	const separator = options.separator ?? ',';

	return parts
		.map(({ key, value }) => {
			const normalizedValue = options.uppercase ? value.toUpperCase() : value;
			return `${key}:${normalizedValue}`;
		})
		.join(separator);
}