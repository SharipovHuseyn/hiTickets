// Утилиты для форматирования дат
import type { DateValue } from '@internationalized/date';

/**
 * Форматирует DateValue в строку вида "12 сентября, ср"
 */
export function formatDateDisplay(date: DateValue | null | undefined): string {
	if (!date) return '';

	const jsDate = new Date(date.year, date.month - 1, date.day);
	
	const day = date.day;
	const month = jsDate.toLocaleDateString('ru-RU', { month: 'long' });
	const weekday = jsDate.toLocaleDateString('ru-RU', { weekday: 'short' });

	return `${day} ${month}, ${weekday}`;
}

/**
 * Форматирует DateValue в строку ISO для API (YYYY-MM-DD)
 */
export function formatDateISO(date: DateValue | null | undefined): string {
	if (!date) return '';
	
	const year = date.year;
	const month = String(date.month).padStart(2, '0');
	const day = String(date.day).padStart(2, '0');
	
	return `${year}-${month}-${day}`;
}
