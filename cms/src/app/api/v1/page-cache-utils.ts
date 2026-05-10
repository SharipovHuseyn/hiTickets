// cms/src/app/api/v1/page-cache-utils.ts

import type { CacheManager } from '@/integrations/travelpayouts/core/cache-manager';

/**
 * TTL константы для page endpoints (Redis L1 кеш)
 * 
 * Источник правды для всех page endpoints.
 * Документация: docs/ENDPOINT_ARCHITECTURE_RULES.md#L136-L148
 * 
 * Не использовать HTTP_CACHE_TTL из travelpayouts/utils - это для proxy endpoints.
 */
export const PAGE_CACHE_TTL = {
	/** Агрегированная статистика (facts) */
	FACTS: 2592000,           // 30 дней
	/** Производные от flights (directFlights, airports, airlines) */
	FLIGHT_DERIVATIVES: 172800, // 48 часов
	/** Персонализированные рейсы */
	FLIGHTS: 172800,          // 48 часов
	/** Календарь цен */
	CALENDAR: 172800,         // 48 часов
	/** Популярные направления */
	POPULAR_ROUTES: 172800,   // 48 часов
} as const;

/**
 * Опции для cache-aside паттерна
 */
export interface CacheAsideOptions<T> {
	/**
	 * Ключ кеша (lowercase)
	 */
	key: string;

	/**
	 * TTL в секундах
	 */
	ttl: number;

	/**
	 * Функция для построения данных при cache miss
	 */
	onMiss: () => Promise<T>;

	/**
	 * Опциональный label для логирования
	 */
	logLabel?: string;

	/**
	 * Нужно ли сохранять построенные данные в кеш
	 */
	shouldCache?: (data: T) => boolean;
}

/**
 * Результат cache-aside операции
 */
export interface CacheLayerResult<T> {
	/**
	 * Данные (из кеша или построенные)
	 */
	data: T;

	/**
	 * true если данные были в кеше, false если были построены
	 */
	hit: boolean;
}

/**
 * Cache-Aside Pattern: Попытка получить из кеша, при miss - построить и закешировать
 *
 * @template T - Тип кешируемых данных
 * @param cacheManager - Экземпляр CacheManager
 * @param options - Опции для кеширования
 * @returns Результат с данными и флагом cache hit
 *
 * @example
 * ```typescript
 * const calendarLayer = await getCachedOrBuild(cacheManager, {
 *   key: `route-calendar:${origin}:${destination}:${locale}:${currency}`,
 *   ttl: CACHE_TTL.CALENDAR,
 *   logLabel: 'route-page',
 *   onMiss: async () => {
 *     const result = await aviasalesProvider.getGroupedPrices({...});
 *     return result.data;
 *   }
 * });
 *
 * const calendar = calendarLayer.data;
 * const isCached = calendarLayer.hit;
 * ```
 */
export async function getCachedOrBuild<T>(
	cacheManager: CacheManager,
	options: CacheAsideOptions<T>,
): Promise<CacheLayerResult<T>> {
	const { key, ttl, onMiss, logLabel, shouldCache } = options;

	// Попытка получить из кеша (только L1 Redis для page endpoints)
	const cached = await cacheManager.get<T>({ key, ttl, disableL2: true });

	if (cached?.data) {
		if (logLabel) {
			console.log(`[${logLabel}] Cache hit: ${key}`);
		}
		return {
			data: cached.data,
			hit: true,
		};
	}

	// Cache miss - построить данные
	if (logLabel) {
		console.log(`[${logLabel}] Cache miss: ${key}, building...`);
	}

	const data = await onMiss();

	if (shouldCache?.(data) ?? true) {
		// Сохранить в кеш (только L1 Redis для page endpoints)
		await cacheManager.set({ key, ttl, disableL2: true }, data);

		if (logLabel) {
			console.log(`[${logLabel}] Data built and cached: ${key}`);
		}
	} else if (logLabel) {
		console.log(`[${logLabel}] Data built without caching: ${key}`);
	}

	return {
		data,
		hit: false,
	};
}
