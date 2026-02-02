import type { CalendarPrice } from '$lib/server/cms/flights-types';
import type { DayPrice, PriceCategory } from '$lib/types/tickets-calendar';

/**
 * Статистика цен календаря
 */
export interface CalendarStats {
	minPrice: number | null;
	maxPrice: number | null;
	avgPrice: number | null;
	daysWithPrices: number;
	groupBy: string;
}

/**
 * Трансформирует массив цен из API в формат для компонента TicketsPriceCalendar
 *
 * @param data - массив CalendarPrice из CMS API
 * @param stats - статистика цен (для расчета категорий)
 * @returns массив DayPrice для отображения в календаре
 */
export function transformCalendarPrices(data: CalendarPrice[], stats: CalendarStats): DayPrice[] {
	// Защита от не-массивов
	if (!Array.isArray(data) || data.length === 0) {
		return [];
	}

	const { minPrice, maxPrice } = stats;

	// Найти самый быстрый перелет (минимальная длительность)
	const itemsWithDuration = data.filter((item) => item.duration !== undefined && item.duration > 0);
	const fastestItem =
		itemsWithDuration.length > 0
			? itemsWithDuration.reduce((fastest, current) =>
					current.duration! < fastest.duration! ? current : fastest
				)
			: null;

	// Если нет разброса цен, все "normal" (кроме fastest)
	if (!minPrice || !maxPrice || minPrice === maxPrice) {
		return data.map((item) => ({
			day: new Date(item.date).getDate(),
			price: item.price,
			category:
				fastestItem && item.date === fastestItem.date ? 'fastest' : ('normal' as PriceCategory)
		}));
	}

	// Рассчитываем пороги для категорий
	const priceRange = maxPrice - minPrice;
	const cheapThreshold = minPrice + priceRange * 0.25; // Нижние 25%
	const expensiveThreshold = maxPrice - priceRange * 0.25; // Верхние 25%

	return data.map((item) => {
		let category: PriceCategory;

		// Приоритет fastest
		if (fastestItem && item.date === fastestItem.date) {
			category = 'fastest';
		} else if (item.price <= cheapThreshold) {
			category = 'cheap';
		} else if (item.price >= expensiveThreshold) {
			category = 'expensive';
		} else {
			category = 'normal';
		}

		return {
			day: new Date(item.date).getDate(),
			price: item.price,
			category
		};
	});
}

/**
 * Группирует цены по дням месяца (для календаря с несколькими предложениями в день)
 *
 * @param data - массив CalendarPrice
 * @returns Map с ключом = день месяца, значением = массив цен
 */
export function groupPricesByDay(data: CalendarPrice[]): Map<number, CalendarPrice[]> {
	const grouped = new Map<number, CalendarPrice[]>();

	for (const item of data) {
		const day = new Date(item.date).getDate();
		const existing = grouped.get(day) || [];
		existing.push(item);
		grouped.set(day, existing);
	}

	return grouped;
}

/**
 * Находит минимальную цену для каждого дня
 *
 * @param data - массив CalendarPrice
 * @param stats - статистика для расчета категорий
 * @returns массив DayPrice с минимальной ценой для каждого дня
 */
export function getMinPricePerDay(data: CalendarPrice[], stats: CalendarStats): DayPrice[] {
	const grouped = groupPricesByDay(data);
	const dailyPrices: CalendarPrice[] = [];

	// Для каждого дня берем минимальную цену
	grouped.forEach((prices, day) => {
		const minPriceItem = prices.reduce((min, current) =>
			current.price < min.price ? current : min
		);
		dailyPrices.push(minPriceItem);
	});

	return transformCalendarPrices(dailyPrices, stats);
}
