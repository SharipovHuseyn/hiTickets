import type { Config } from '@/payload-types'

export type CmsLocale = Config['locale']

export interface ResolvedLocaleResult {
	locale: CmsLocale
	validLocales: CmsLocale[]
	invalidLocale?: string
}

export interface LocaleSelectionArgs {
	locale?: string
	allLocales: boolean
}

export function getValidLocales(payloadConfig: unknown): CmsLocale[] {
	const locales = (payloadConfig as { localization?: { locales?: Array<{ code?: string } | string> } })?.localization?.locales
	if (!Array.isArray(locales) || locales.length === 0) {
		return ['ru'] as CmsLocale[]
	}

	return locales
		.map((locale: { code?: string } | string) =>
			typeof locale === 'string' ? locale : locale?.code,
		)
		.filter((localeCode: string | undefined): localeCode is CmsLocale => Boolean(localeCode))
}

export function resolveLocale(
	requestedLocale: string | null | undefined,
	payloadConfig: unknown,
	fallbackLocale: string = 'ru',
): ResolvedLocaleResult {
	const validLocales = getValidLocales(payloadConfig)
	const fallback = fallbackLocale.toLowerCase()

	const defaultLocale =
		(validLocales.includes(fallback as CmsLocale)
			? (fallback as CmsLocale)
			: validLocales[0]) || ('ru' as CmsLocale)

	if (!requestedLocale) {
		return { locale: defaultLocale, validLocales }
	}

	const normalizedRequestedLocale = requestedLocale.toLowerCase()
	if (!validLocales.includes(normalizedRequestedLocale as CmsLocale)) {
		return {
			locale: defaultLocale,
			validLocales,
			invalidLocale: normalizedRequestedLocale,
		}
	}

	return {
		locale: normalizedRequestedLocale as CmsLocale,
		validLocales,
	}
}

export function resolveScriptLocales(
	args: LocaleSelectionArgs,
	payloadConfig: unknown,
): ResolvedLocaleResult & { locales: CmsLocale[] } {
	const validLocales = getValidLocales(payloadConfig)

	if (args.allLocales) {
		return {
			locale: validLocales[0] ?? ('ru' as CmsLocale),
			validLocales,
			locales: validLocales,
		}
	}

	const localeResult = resolveLocale(args.locale, payloadConfig)
	return {
		...localeResult,
		locales: [localeResult.locale],
	}
}
