/**
 * Модуль для расчета бейджей (тегов) билетов
 * Используется для обогащения данных на backend перед отправкой на frontend
 * 
 * Бейджи:
 * - cheapest: Самый дешевый билет
 * - fastest: Самый быстрый билет (минимальная длительность)
 * - long_layover: Долгая пересадка (максимум пересадок + общее время)
 */

export type TicketBadge = 'cheapest' | 'fastest' | 'long_layover';

/**
 * Интерфейс для билета с возможными бейджами
 * Требует минимальные поля для расчета бейджей
 */
export interface BadgeableTicket {
	price: number;
	duration?: number; // Длительность полета в минутах
	transfers: number; // Количество пересадок
	badges?: TicketBadge[]; // Поле для бейджей (будет заполнено)
}

/**
 * Результат расчета бейджей
 */
export interface TicketWithBadges<T extends BadgeableTicket> extends BadgeableTicket {
	badges: TicketBadge[];
	_original: T;
}

/**
 * Статистика для расчета бейджей
 */
interface BadgeStats {
	minPrice: number;
	minDuration: number;
	maxTransfers: number;
	maxTransferDuration: number; // transfers * avgDuration для приблизительной оценки
}

/**
 * Рассчитывает статистику для определения бейджей
 */
function calculateStats<T extends BadgeableTicket>(tickets: T[]): BadgeStats {
	if (tickets.length === 0) {
		return {
			minPrice: Infinity,
			minDuration: Infinity,
			maxTransfers: 0,
			maxTransferDuration: 0
		};
	}

	let minPrice = Infinity;
	let minDuration = Infinity;
	let maxTransfers = 0;
	let maxTransferDuration = 0;

	for (const ticket of tickets) {
		// Минимальная цена
		if (ticket.price < minPrice) {
			minPrice = ticket.price;
		}

		// Минимальная длительность
		if (ticket.duration && ticket.duration < minDuration) {
			minDuration = ticket.duration;
		}

		// Максимум пересадок
		if (ticket.transfers > maxTransfers) {
			maxTransfers = ticket.transfers;
		}

		// Максимальное "время пересадок" (приблизительно: transfers * duration)
		// Чем больше пересадок и дольше общее время - тем хуже
		if (ticket.duration && ticket.transfers > 0) {
			const transferScore = ticket.transfers * ticket.duration;
			if (transferScore > maxTransferDuration) {
				maxTransferDuration = transferScore;
			}
		}
	}

	return { minPrice, minDuration, maxTransfers, maxTransferDuration };
}

/**
 * Определяет бейджи для одного билета на основе статистики
 */
function assignBadges<T extends BadgeableTicket>(
	ticket: T,
	stats: BadgeStats
): TicketBadge[] {
	const badges: TicketBadge[] = [];

	// Самый дешевый
	if (ticket.price === stats.minPrice) {
		badges.push('cheapest');
	}

	// Самый быстрый (только если есть длительность)
	if (ticket.duration && ticket.duration === stats.minDuration) {
		badges.push('fastest');
	}

	// Долгая пересадка
	// Критерии:
	// 1. Максимальное количество пересадок в выборке
	// 2. И максимальная "стоимость" пересадок (transfers * duration)
	if (ticket.transfers > 0 && ticket.duration) {
		const transferScore = ticket.transfers * ticket.duration;
		const hasMaxTransfers = ticket.transfers === stats.maxTransfers;
		const hasMaxTransferDuration = transferScore === stats.maxTransferDuration;

		if (hasMaxTransfers && hasMaxTransferDuration) {
			badges.push('long_layover');
		}
	}

	return badges;
}

/**
 * ОСНОВНАЯ ФУНКЦИЯ: Обогащает массив билетов бейджами
 * 
 * @param tickets Массив билетов для обработки
 * @returns Массив билетов с добавленными бейджами
 * 
 * @example
 * const enriched = enrichWithBadges(flights);
 * enriched.forEach(flight => {
 *   if (flight.badges.includes('cheapest')) {
 *     console.log('Это самый дешевый билет!');
 *   }
 * });
 */
export function enrichWithBadges<T extends BadgeableTicket>(
	tickets: T[]
): T[] {
	// Пустой массив или 1 билет - бейджи не имеют смысла
	if (tickets.length <= 1) {
		return tickets.map(ticket => ({
			...ticket,
			badges: []
		} as T));
	}

	// Рассчитываем статистику
	const stats = calculateStats(tickets);

	// Обогащаем каждый билет бейджами
	return tickets.map(ticket => ({
		...ticket,
		badges: assignBadges(ticket, stats)
	} as T));
}

/**
 * Вспомогательная функция: Проверяет наличие конкретного бейджа
 */
export function hasBadge(
	ticket: { badges?: TicketBadge[] },
	badge: TicketBadge
): boolean {
	return ticket.badges?.includes(badge) ?? false;
}

/**
 * Вспомогательная функция: Фильтрует билеты по бейджу
 */
export function filterByBadge<T extends { badges?: TicketBadge[] }>(
	tickets: T[],
	badge: TicketBadge
): T[] {
	return tickets.filter(ticket => hasBadge(ticket, badge));
}

/**
 * Вспомогательная функция: Группирует билеты по бейджам
 */
export function groupByBadges<T extends { badges?: TicketBadge[] }>(
	tickets: T[]
): Record<TicketBadge | 'regular', T[]> {
	const result: Record<string, T[]> = {
		cheapest: [],
		fastest: [],
		long_layover: [],
		regular: [] // Без бейджей
	};

	for (const ticket of tickets) {
		if (!ticket.badges || ticket.badges.length === 0) {
			result.regular.push(ticket);
			continue;
		}

		for (const badge of ticket.badges) {
			result[badge].push(ticket);
		}
	}

	return result as Record<TicketBadge | 'regular', T[]>;
}
