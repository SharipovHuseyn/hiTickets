/**
 * SEO Utilities
 * Утилиты для работы с SEO метатегами и JSON-LD
 */

import type { SiteGlobal } from '$lib/server/cms/payload-types';
import type { CmsLocale } from '$lib/server/cms/locale-types';
import type { SeoMeta } from '$lib/types/seo';
import { interpolate, type RecordValue } from './template';

/**
 * Merge SEO Data from Page and Global Settings
 *
 * Объединяет локальные мета-данные страницы с глобальными настройками.
 * Применяет интерполяцию шаблонов для title и description.
 *
 * @param pageMeta - Мета-данные конкретной страницы из CMS
 * @param siteGlobals - Глобальные настройки SEO из CMS
 * @param context - Контекст для интерполяции (например, {airline: {name: "Aeroflot"}})
 * @returns Объединённые SEO данные
 */
export function mergeSeoData(
	pageMeta: Partial<SeoMeta> | null | undefined,
	siteGlobals: SiteGlobal | null | undefined,
	context?: Record<string, unknown>
): SeoMeta {
	const seoGlobals = siteGlobals?.seoGlobals;
	const twitterGlobals = siteGlobals?.twitterGlobals;

	// Title с суффиксом
	let title = pageMeta?.title || '';
	const titleSuffix = seoGlobals?.titleSuffix || '';
	if (title && titleSuffix) {
		title = `${title} — ${titleSuffix}`;
	} else if (!title) {
		title = titleSuffix || 'hitickets.ru';
	}

	// Description с суффиксом (опционально)
	let description = pageMeta?.description || '';
	const descriptionSuffix = seoGlobals?.descriptionSuffix || '';
	if (description && descriptionSuffix) {
		description = `${description} ${descriptionSuffix}`;
	}

	// Интерполяция если есть контекст
	if (context) {
		title = interpolate(title, context as Record<string, RecordValue>);
		description = interpolate(description, context as Record<string, RecordValue>);
	}

	// Robots - используем значение из страницы или default
	const robots = pageMeta?.robots || 'index, follow';

	// Twitter Card - используем значение из страницы или глобальный default
	const twitterCard = pageMeta?.twitterCard || 'summary_large_image';

	// Image - из страницы или из siteGlobals
	let image = pageMeta?.image;
	// TODO: Добавить logo поле в SiteGlobal в CMS
	// if (!image && siteGlobals?.logo && typeof siteGlobals.logo === 'object') {
	// 	image = {
	// 		url: siteGlobals.logo.url || '',
	// 		alt: siteGlobals.logo.alt || undefined,
	// 		width: siteGlobals.logo.width || undefined,
	// 		height: siteGlobals.logo.height || undefined
	// 	};
	// }

	return {
		title,
		description,
		canonical: pageMeta?.canonical,
		robots,
		image,
		twitterCard
	};
}

/**
 * Build Canonical URL
 *
 * Генерирует канонический URL из пути и origin
 *
 * @param path - Путь страницы (например, /airlines/aeroflot/flights)
 * @param origin - Origin сайта (например, https://hitickets.ru)
 * @returns Полный канонический URL
 */
export function buildCanonicalUrl(path: string, origin: string): string {
	// Убираем trailing slash и объединяем
	const cleanOrigin = origin.replace(/\/$/, '');
	const cleanPath = path.startsWith('/') ? path : `/${path}`;
	return `${cleanOrigin}${cleanPath}`;
}

/**
 * Map Locale to Language Code
 *
 * Преобразует локаль пользователя в код языка для JSON-LD
 *
 * @param locale - Локаль из userPrefs (ru, en, или другие)
 * @returns Валидный код языка для schema.org
 */
export function mapLocaleToLanguage(locale: string): CmsLocale {
	const normalized = locale.toLowerCase().trim();
	const baseLocale = normalized.split('-')[0];
	if (!baseLocale) {
		return 'ru';
	}

	return baseLocale as CmsLocale;
}
