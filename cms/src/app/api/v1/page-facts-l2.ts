// cms/src/app/api/v1/page-facts-l2.ts

import type { Payload } from 'payload';
import type { CacheManager } from '@/integrations/travelpayouts/core/cache-manager';

/**
 * Результат получения facts с указанием источника
 */
export interface FactsL2Result<TFacts> {
	/**
	 * Facts данные или null если не удалось получить
	 */
	data: TFacts | null;

	/**
	 * Источник данных
	 */
	source: 'redis' | 'mongo' | 'api' | 'none';

	/**
	 * Flights данные из API (если source === 'api'), для повторного использования
	 */
	apiFlights?: any[];
}

/**
 * Опции для получения facts с L2 fallback
 */
export interface GetFactsWithL2Options<TFacts> {
	/**
	 * CacheManager instance
	 */
	cacheManager: CacheManager;

	/**
	 * Payload instance
	 */
	payload: Payload;

	/**
	 * Ключ для Redis L1 кеша
	 */
	cacheKey: string;

	/**
	 * TTL для facts в секундах (обычно 30 дней)
	 */
	ttl: number;

	/**
	 * Название коллекции для L2 (cities, countries)
	 */
	collection: string;

	/**
	 * Where clause для Payload find запроса
	 */
	where: any;

	/**
	 * Функция для извлечения statistics из документа MongoDB
	 */
	getStatistics: (doc: any) => TFacts;

	/**
	 * Проверка свежести statistics в документе
	 */
	isStatisticsFresh: (doc: any) => boolean;

	/**
	 * Функция для получения данных из API
	 * Возвращает { success: boolean; flights?: any[]; error?: any }
	 */
	fetchFromAPI: () => Promise<{ success: boolean; flights?: any[]; error?: any }>;

	/**
	 * Функция для расчета facts из flights
	 */
	calculateFacts: (flights: any[]) => TFacts;

	/**
	 * Функция для обновления statistics в MongoDB
	 */
	updateStatistics: (doc: any, facts: TFacts) => Promise<void>;

	/**
	 * Label для логирования
	 */
	logLabel: string;
}

/**
 * Получить facts данные с L2 fallback на MongoDB
 *
 * Pipeline:
 * 1. Проверить Redis L1
 * 2. Если miss → проверить MongoDB L2
 * 3. Если в MongoDB свежие statistics → восстановить в Redis
 * 4. Если устаревшие/отсутствуют → получить из API
 * 5. Рассчитать facts, обновить MongoDB, закешировать в Redis
 *
 * @template TFacts - Тип facts данных (CityFacts, CountryFacts, etc)
 * @param options - Опции для получения facts
 * @returns Результат с данными и источником
 *
 * @example
 * ```typescript
 * const factsResult = await getFactsWithL2<CityFacts>({
 *   cacheManager,
 *   payload,
 *   cacheKey: `city-facts:${cityCode}`,
 *   ttl: PAGE_CACHE_TTL.FACTS,
 *   collection: 'cities',
 *   where: { iataCode: { equals: cityCode } },
 *   getStatistics: (doc) => ({
 *     directFlightsToCity: doc.statistics?.directFlightsToCity || 0,
 *     citiesToCity: doc.statistics?.citiesToCity || 0,
 *     airportsCount: doc.statistics?.airportsCount || 0,
 *     lastUpdated: doc.statistics?.factsLastUpdated || new Date().toISOString(),
 *   }),
 *   isStatisticsFresh: (doc) => {
 *     const lastUpdated = doc.statistics?.factsLastUpdated;
 *     return Boolean(lastUpdated && new Date(lastUpdated).getTime() > Date.now() - ttl * 1000);
 *   },
 *   fetchFromAPI: async () => {
 *     const result = await aviasalesProvider.getPricesForDates({...});
 *     if (!result.success || !result.data) {
 *       return { success: false, error: result.error };
 *     }
 *     return { success: true, flights: result.data };
 *   },
 *   calculateFacts: (flights) => aggregateFacts(flights),
 *   updateStatistics: async (doc, facts) => {
 *     await payload.update({
 *       collection: 'cities',
 *       id: doc.id,
 *       data: { statistics: { ...facts, factsLastUpdated: facts.lastUpdated } }
 *     });
 *   },
 *   logLabel: 'city-page'
 * });
 *
 * const facts = factsResult.data;
 * const source = factsResult.source; // 'redis', 'mongo', 'api', 'none'
 * const apiFlights = factsResult.apiFlights; // Для переиспользования если source === 'api'
 * ```
 */
export async function getFactsWithL2<TFacts>(
	options: GetFactsWithL2Options<TFacts>,
): Promise<FactsL2Result<TFacts>> {
	const {
		cacheManager,
		payload,
		cacheKey,
		ttl,
		collection,
		where,
		getStatistics,
		isStatisticsFresh,
		fetchFromAPI,
		calculateFacts,
		updateStatistics,
		logLabel,
	} = options;

	// ============================================
	// 1. Проверить Redis L1
	// ============================================
	const factsCached = await cacheManager.get<TFacts>({
		key: cacheKey,
		ttl,
	});

	if (factsCached?.data) {
		console.log(`[${logLabel}] Facts L1 (Redis) hit: ${cacheKey}`);
		return {
			data: factsCached.data,
			source: 'redis',
		};
	}

	console.log(`[${logLabel}] Facts L1 (Redis) miss, checking MongoDB L2`);

	// ============================================
	// 2. Проверить MongoDB L2
	// ============================================
	const result = await payload.find({
		collection: collection as any,
		where,
		limit: 1,
	});

	if (result.docs.length === 0) {
		console.log(`[${logLabel}] Entity not found in collection ${collection}`);
		return {
			data: null,
			source: 'none',
		};
	}

	const doc = result.docs[0];

	// Проверить свежесть statistics
	const isFresh = isStatisticsFresh(doc);

	// ============================================
	// 3. Если свежие → восстановить в Redis
	// ============================================
	if (isFresh) {
		console.log(`[${logLabel}] Facts L2 (MongoDB) hit: restoring to Redis`);
		const facts = getStatistics(doc);

		// Восстановить в Redis
		await cacheManager.set({ key: cacheKey, ttl }, facts);

		return {
			data: facts,
			source: 'mongo',
		};
	}

	// ============================================
	// 4. Если устаревшие/отсутствуют → получить из API
	// ============================================
	console.log(`[${logLabel}] Facts stale/missing, fetching from API`);

	const apiResult = await fetchFromAPI();

	if (!apiResult.success || !apiResult.flights) {
		console.error(`[${logLabel}] Failed to fetch from API:`, apiResult.error);
		return {
			data: null,
			source: 'none',
		};
	}

	const flights = apiResult.flights;

	// ============================================
	// 5. Рассчитать facts, обновить MongoDB, закешировать в Redis
	// ============================================
	const facts = calculateFacts(flights);
	console.log(`[${logLabel}] Facts calculated from API successfully`);

	// Обновить MongoDB
	try {
		await updateStatistics(doc, facts);
		console.log(`[${logLabel}] MongoDB L2 updated with fresh facts`);
	} catch (error) {
		console.error(`[${logLabel}] Failed to update MongoDB L2:`, error);
		// Продолжаем даже если MongoDB update failed
	}

	// Кешировать в Redis
	await cacheManager.set({ key: cacheKey, ttl }, facts);
	console.log(`[${logLabel}] Facts cached in Redis L1`);

	return {
		data: facts,
		source: 'api',
		apiFlights: flights, // Для переиспользования
	};
}
