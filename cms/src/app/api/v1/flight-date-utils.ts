// cms/src/app/api/v1/flight-date-utils.ts

import type { NormalizedFlight } from '@/integrations/travelpayouts/providers/aviasales/types';

/**
 * Результат получения 7-дневного окна
 */
export interface Next7DaysWindow {
	/**
	 * Сегодняшняя дата в формате YYYY-MM-DD
	 */
	todayStr: string;

	/**
	 * Дата через 7 дней в формате YYYY-MM-DD
	 */
	sevenDaysLaterStr: string;

	/**
	 * Date объект для сегодня
	 */
	today: Date;

	/**
	 * Date объект для даты через 7 дней
	 */
	sevenDaysLater: Date;
}

/**
 * Получить строки дат для следующих 7 дней (сегодня + 6 дней)
 *
 * @returns Объект с датами в формате YYYY-MM-DD
 *
 * @example
 * ```typescript
 * const window = getNext7DaysWindow();
 * // window.todayStr = "2026-02-15"
 * // window.sevenDaysLaterStr = "2026-02-22"
 * ```
 */
export function getNext7DaysWindow(): Next7DaysWindow {
	const today = new Date();
	const sevenDaysLater = new Date(today);
	sevenDaysLater.setDate(today.getDate() + 7);

	return {
		todayStr: today.toISOString().split('T')[0],
		sevenDaysLaterStr: sevenDaysLater.toISOString().split('T')[0],
		today,
		sevenDaysLater,
	};
}

/**
 * Получить текущий месяц в формате YYYY-MM
 *
 * @returns Строка формата YYYY-MM
 *
 * @example
 * ```typescript
 * const month = getCurrentMonthString();
 * // month = "2026-02"
 * ```
 */
export function getCurrentMonthString(): string {
	const today = new Date();
	return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Фильтровать рейсы по следующим 7 дням
 *
 * @param flights - Массив рейсов для фильтрации
 * @returns Отфильтрованный массив рейсов
 *
 * @example
 * ```typescript
 * const allFlights = await aviasalesProvider.getPricesForDates({...});
 * const next7Days = filterFlightsBy7DayWindow(allFlights);
 * ```
 */
export function filterFlightsBy7DayWindow(
	flights: NormalizedFlight[],
): NormalizedFlight[] {
	const { todayStr, sevenDaysLaterStr } = getNext7DaysWindow();

	return flights.filter((flight) => {
		return (
			flight.departDate &&
			flight.departDate >= todayStr &&
			flight.departDate <= sevenDaysLaterStr
		);
	});
}

/**
 * Нормализовать параметр departure_at из query string
 *
 * Приоритеты:
 * 1. Параметр departure_at или month из query
 * 2. Текущий месяц (default)
 *
 * Формат:
 * - Если передан YYYY-MM-DD, обрежет до YYYY-MM
 * - Если передан YYYY-MM, вернет как есть
 * - Если не передан, вернет текущий месяц
 *
 * @param searchParams - URLSearchParams объект
 * @returns Строка формата YYYY-MM
 *
 * @example
 * ```typescript
 * const month = normalizeDepartureMonth(searchParams);
 * // Если ?departure_at=2026-03-15 → "2026-03"
 * // Если ?month=2026-04 → "2026-04"
 * // Если нет параметров → "2026-02" (текущий месяц)
 * ```
 */
export function normalizeDepartureMonth(searchParams: URLSearchParams): string {
	let departureAt = searchParams.get('departure_at') || searchParams.get('month');

	if (!departureAt) {
		return getCurrentMonthString();
	}

	// Если передана полная дата (YYYY-MM-DD), обрезаем до месяца
	if (departureAt.length > 7) {
		return departureAt.substring(0, 7);
	}

	return departureAt;
}

/**
 * Получить Date объект для начала месяца
 *
 * @param yearMonth - Строка формата YYYY-MM
 * @returns Date объект на 1 число месяца
 *
 * @example
 * ```typescript
 * const date = getMonthStartDate("2026-03");
 * // date = 2026-03-01T00:00:00.000Z
 * ```
 */
export function getMonthStartDate(yearMonth: string): Date {
	const [year, month] = yearMonth.split('-').map(Number);
	return new Date(year, month - 1, 1);
}

/**
 * Получить Date объект для конца месяца
 *
 * @param yearMonth - Строка формата YYYY-MM
 * @returns Date объект на последнее число месяца (23:59:59.999)
 *
 * @example
 * ```typescript
 * const date = getMonthEndDate("2026-02");
 * // date = 2026-02-28T23:59:59.999Z
 * ```
 */
export function getMonthEndDate(yearMonth: string): Date {
	const [year, month] = yearMonth.split('-').map(Number);
	// Следующий месяц, день 0 = последний день предыдущего месяца
	const lastDay = new Date(year, month, 0);
	lastDay.setHours(23, 59, 59, 999);
	return lastDay;
}

/**
 * Проверить, находится ли дата в указанном месяце
 *
 * @param dateStr - Дата в формате YYYY-MM-DD
 * @param yearMonth - Месяц в формате YYYY-MM
 * @returns true если дата принадлежит месяцу
 *
 * @example
 * ```typescript
 * isDateInMonth("2026-02-15", "2026-02"); // true
 * isDateInMonth("2026-03-01", "2026-02"); // false
 * ```
 */
export function isDateInMonth(dateStr: string, yearMonth: string): boolean {
	return dateStr.startsWith(yearMonth);
}

/**
 * Фильтровать рейсы по месяцу
 *
 * @param flights - Массив рейсов
 * @param yearMonth - Месяц в формате YYYY-MM
 * @returns Отфильтрованный массив рейсов
 *
 * @example
 * ```typescript
 * const monthFlights = filterFlightsByMonth(allFlights, "2026-03");
 * ```
 */
export function filterFlightsByMonth(
	flights: NormalizedFlight[],
	yearMonth: string,
): NormalizedFlight[] {
	return flights.filter(
		(flight) => flight.departDate && isDateInMonth(flight.departDate, yearMonth),
	);
}
