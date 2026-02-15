// cms/src/app/api/v1/page-calendar-fetch.ts

import type { NormalizedCalendarPrice } from '@/integrations/travelpayouts/providers/aviasales/types';
import type { AviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';

/**
 * Статистика по календарю цен
 */
export interface CalendarStats {
	/**
	 * Минимальная цена
	 */
	minPrice: number | null;

	/**
	 * Максимальная цена
	 */
	maxPrice: number | null;

	/**
	 * Средняя цена (округленная)
	 */
	avgPrice: number | null;

	/**
	 * Минимальная длительность полета (мин)
	 */
	minDuration: number | null;

	/**
	 * Средняя длительность полета (мин, округленная)
	 */
	avgDuration: number | null;

	/**
	 * Максимальная длительность полета (мин)
	 */
	maxDuration: number | null;

	/**
	 * Количество дней с доступными ценами
	 */
	daysWithPrices: number;
}

/**
 * Данные календаря с рассчитанной статистикой
 */
export interface CalendarData {
	/**
	 * Массив цен по датам
	 */
	data: NormalizedCalendarPrice[];

	/**
	 * Статистика по ценам и длительности
	 */
	stats: CalendarStats;
}

/**
 * Рассчитать статистику по календарю
 *
 * @param prices - Массив цен календаря
 * @returns Объект со статистикой
 *
 * @example
 * ```typescript
 * const prices = [...]; // NormalizedCalendarPrice[]
 * const stats = calculateCalendarStats(prices);
 * // stats = {
 * //   minPrice: 5000, maxPrice: 15000, avgPrice: 8500,
 * //   minDuration: 120, avgDuration: 180, maxDuration: 240,
 * //   daysWithPrices: 28
 * // }
 * ```
 */
export function calculateCalendarStats(
	prices: NormalizedCalendarPrice[],
): CalendarStats {
	if (prices.length === 0) {
		return {
			minPrice: null,
			maxPrice: null,
			avgPrice: null,
			minDuration: null,
			avgDuration: null,
			maxDuration: null,
			daysWithPrices: 0,
		};
	}

	// Расчет статистики по ценам
	const priceValues = prices.map((p) => p.price);
	const minPrice = Math.min(...priceValues);
	const maxPrice = Math.max(...priceValues);
	const avgPrice = Math.round(
		priceValues.reduce((sum, p) => sum + p, 0) / priceValues.length,
	);

	// Расчет статистики по длительности (только для рейсов с известной duration)
	const durations = prices
		.map((p) => p.duration)
		.filter((d): d is number => d !== undefined && d > 0);

	let minDuration: number | null = null;
	let avgDuration: number | null = null;
	let maxDuration: number | null = null;

	if (durations.length > 0) {
		minDuration = Math.min(...durations);
		maxDuration = Math.max(...durations);
		avgDuration = Math.round(
			durations.reduce((sum, d) => sum + d, 0) / durations.length,
		);
	}

	return {
		minPrice,
		maxPrice,
		avgPrice,
		minDuration,
		avgDuration,
		maxDuration,
		daysWithPrices: prices.length,
	};
}

/**
 * Опции для получения календаря
 */
export interface FetchCalendarOptions {
	/**
	 * Код города отправления
	 */
	origin: string;

	/**
	 * Код города назначения
	 */
	destination: string;

	/**
	 * Месяц вылета в формате YYYY-MM
	 */
	departureAt: string;

	/**
	 * Локаль (ru, en)
	 */
	locale: string;

	/**
	 * Валюта (RUB, USD, etc)
	 */
	currency: string;

	/**
	 * Только прямые рейсы
	 */
	direct?: boolean;

	/**
	 * Минимальная длительность поездки (для RT билетов)
	 */
	minTripDuration?: number;

	/**
	 * Максимальная длительность поездки (для RT билетов)
	 */
	maxTripDuration?: number;
}

/**
 * Получить календарь цен с API и рассчитать статистику
 *
 * @param aviasalesProvider - Инстанс Aviasales provider
 * @param options - Опции для запроса календаря
 * @returns Данные календаря со статистикой или null при ошибке
 *
 * @example
 * ```typescript
 * const calendar = await fetchCalendarWithStats(aviasalesProvider, {
 *   origin: 'MOW',
 *   destination: 'LED',
 *   departureAt: '2026-03',
 *   locale: 'ru',
 *   currency: 'RUB',
 *   direct: false
 * });
 *
 * if (calendar) {
 *   console.log('Min price:', calendar.stats.minPrice);
 *   console.log('Days with prices:', calendar.stats.daysWithPrices);
 * }
 * ```
 */
export async function fetchCalendarWithStats(
	aviasalesProvider: AviasalesProvider,
	options: FetchCalendarOptions,
): Promise<CalendarData | null> {
	const {
		origin,
		destination,
		departureAt,
		locale,
		currency,
		direct,
		minTripDuration,
		maxTripDuration,
	} = options;

	const calendarResult = await aviasalesProvider.getGroupedPrices({
		origin,
		destination,
		departure_at: departureAt,
		group_by: 'departure_at',
		currency,
		market: locale,
		direct,
		min_trip_duration: minTripDuration,
		max_trip_duration: maxTripDuration,
	});

	if (!calendarResult.success || !calendarResult.data) {
		console.warn(
			`[page-calendar-fetch] Calendar API error for ${origin} → ${destination}:`,
			calendarResult.error,
		);
		return null;
	}

	const prices = calendarResult.data;
	const stats = calculateCalendarStats(prices);

	return {
		data: prices,
		stats,
	};
}

/**
 * Агрегировать несколько календарей в один (для countries с multiple destinations)
 *
 * Объединяет данные из нескольких календарей, выбирая минимальную цену
 * для каждой уникальной даты
 *
 * @param calendars - Массив результатов календарей (может содержать null)
 * @returns Агрегированный календарь со статистикой
 *
 * @example
 * ```typescript
 * const calendarResults = await Promise.all([
 *   aviasalesProvider.getGroupedPrices({origin: 'MOW', destination: 'LED', ...}),
 *   aviasalesProvider.getGroupedPrices({origin: 'MOW', destination: 'SVO', ...}),
 * ]);
 *
 * const aggregated = aggregateCalendars(calendarResults);
 * ```
 */
export function aggregateCalendars(
	calendars: Array<{ success: boolean; data?: NormalizedCalendarPrice[] }>,
): CalendarData {
	// Объединить все успешные результаты
	const allPrices: NormalizedCalendarPrice[] = [];

	for (const result of calendars) {
		if (result.success && result.data) {
			allPrices.push(...result.data);
		}
	}

	if (allPrices.length === 0) {
		return {
			data: [],
			stats: calculateCalendarStats([]),
		};
	}

	// Группировка по дате, выбираем минимальную цену для каждой даты
	const dateMap = new Map<string, NormalizedCalendarPrice>();

	for (const price of allPrices) {
		const existing = dateMap.get(price.date);

		if (!existing || price.price < existing.price) {
			dateMap.set(price.date, price);
		}
	}

	// Преобразовать обратно в массив и отсортировать по дате
	const aggregatedPrices = Array.from(dateMap.values()).sort((a, b) =>
		a.date.localeCompare(b.date),
	);

	const stats = calculateCalendarStats(aggregatedPrices);

	return {
		data: aggregatedPrices,
		stats,
	};
}

/**
 * Создать пустой календарь (для случаев когда данные недоступны)
 *
 * @returns Пустой объект CalendarData
 */
export function createEmptyCalendar(): CalendarData {
	return {
		data: [],
		stats: {
			minPrice: null,
			maxPrice: null,
			avgPrice: null,
			minDuration: null,
			avgDuration: null,
			maxDuration: null,
			daysWithPrices: 0,
		},
	};
}
