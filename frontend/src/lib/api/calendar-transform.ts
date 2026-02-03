import type { CalendarPrice } from '$lib/server/cms/flights-types';
import type { DayPrice, PriceCategory, CalendarStats } from '$lib/types/tickets-calendar';

/**
 * Добавляет категории к массиву цен из API для визуальной индикации
 *
 * @param data - массив CalendarPrice из CMS API
 * @param stats - статистика цен (для расчета категорий)
 * @returns массив DayPrice с добавленными категориями
 */
export function enrichWithCategories(data: CalendarPrice[], stats: CalendarStats): DayPrice[] {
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
			...item,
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
			...item,
			category
		};
	});
}

/**
 * Группирует цены по дням месяца (для календаря с несколькими предложениями в день)
 *
 * @param data - массив DayPrice
 * @returns Map с ключом = день месяца, значением = массив цен
 */
export function groupPricesByDay(data: DayPrice[]): Map<number, DayPrice[]> {
	const grouped = new Map<number, DayPrice[]>();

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
 * @param data - массив DayPrice с категориями
 * @returns массив DayPrice с минимальной ценой для каждого дня
 */
export function getMinPricePerDay(data: DayPrice[]): DayPrice[] {
	const grouped = groupPricesByDay(data);
	const dailyPrices: DayPrice[] = [];

	// Для каждого дня берем минимальную цену
	grouped.forEach((prices) => {
		const minPriceItem = prices.reduce((min, current) =>
			current.price < min.price ? current : min
		);
		dailyPrices.push(minPriceItem);
	});

	return dailyPrices;
}
