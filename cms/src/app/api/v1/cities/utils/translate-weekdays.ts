// cms/src/app/api/v1/cities/utils/translate-weekdays.ts

/**
 * Weekday translations for supported locales
 */
const WEEKDAY_TRANSLATIONS: Record<string, string[]> = {
	ru: ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'],
	en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
	az: ['B.e', 'B.e.', 'Ç.a.', 'Ç.', 'C.a.', 'C.', 'Ş.'],
}

/**
 * Translate weekday number to locale-specific string
 * @param dayNumber - 0 (Sunday) to 6 (Saturday)
 * @param locale - Locale code (ru, en, az)
 * @returns Localized weekday abbreviation
 */
export function translateWeekday(dayNumber: number, locale: string): string {
	const translations = WEEKDAY_TRANSLATIONS[locale] || WEEKDAY_TRANSLATIONS.en
	return translations[dayNumber] || translations[0]
}
