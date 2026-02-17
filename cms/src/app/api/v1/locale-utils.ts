import type { Config } from '@/payload-types'

export type CmsLocale = Config['locale']

export function getValidLocales(payloadConfig: any): CmsLocale[] {
	const locales = payloadConfig?.localization?.locales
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
	payloadConfig: any,
	fallbackLocale: string = 'ru',
): { locale: CmsLocale; validLocales: CmsLocale[]; invalidLocale?: string } {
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
