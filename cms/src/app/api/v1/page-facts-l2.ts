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
}

/**
 * Опции для получения facts с L2 fallback
 */
export interface GetFactsWithL2Options<TFacts> {
	/**
	 * Payload instance
	 */
	payload: Payload;

	/**
	 * CacheManager instance
	 */
	cacheManager: CacheManager;

	/**
	 * Ключ для Redis L1 кеша
	 */
	factsCacheKey: string;

	/**
	 * TTL для facts в секундах (обычно 30 дней)
	 */
	factsTTL: number;

	/**
	 * Название коллекции для L2 (cities, countries)
	 */
	collection: string;

	/**
	 * Код сущности (IATA код города, ISO код страны)
	 */
	entityCode: string;

	/**
	 * Функция для построения where clause для поиска в MongoDB
	 */
	buildWhereClause: (entityCode: string) => any;

	/**
	 * Функция для восстановления facts из statistics документа
	 */
	restoreFromStats: (stats: any) => TFacts;

	/**
	 * Функция для построения facts из API (при miss или stale)
	 */
	buildFromAPI: () => Promise<TFacts | null>;

	/**
	 * Функция для обновления MongoDB документа с новыми facts
	 */
	updateMongoDB: (docId: string | number, facts: TFacts) => Promise<void>;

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
 * 3. Если в MongoDB свежие данные → восстановить в Redis
 * 4. Если устаревшие/отсутствуют → построить из API
 * 5. Обновить MongoDB и закешировать в Redis
 *
 * @template TFacts - Тип facts данных (CityFacts, CountryFacts, etc)
 * @param options - Опции для получения facts
 * @returns Результат с данными и источником
 *
 * @example
 * ```typescript
 * const factsResult = await getFactsWithL2<CityFacts>({
 *   payload,
 *   cacheManager,
 *   factsCacheKey: `city-facts:${cityCode}`,
 *   factsTTL: CACHE_TTL.FACTS,
 *   collection: 'cities',
 *   entityCode: cityCode,
 *   buildWhereClause: (code) => ({ iataCode: { equals: code } }),
 *   restoreFromStats: (stats) => ({
 *     directFlightsToCity: stats.directFlightsToCity || 0,
 *     citiesToCity: stats.citiesToCity || 0,
 *     airportsCount: stats.airportsCount || 0,
 *     lastUpdated: stats.factsLastUpdated
 *   }),
 *   buildFromAPI: async () => {
 *     const flights = await aviasalesProvider.getPricesForDates({...});
 *     return aggregateFacts(flights);
 *   },
 *   updateMongoDB: async (docId, facts) => {
 *     await payload.update({
 *       collection: 'cities',
 *       id: docId,
 *       data: { statistics: { ...facts, factsLastUpdated: facts.lastUpdated } }
 *     });
 *   },
 *   logLabel: 'city-page'
 * });
 *
 * const facts = factsResult.data;
 * const source = factsResult.source; // 'redis', 'mongo', 'api', 'none'
 * ```
 */
export async function getFactsWithL2<TFacts extends { lastUpdated: string }>(
	options: GetFactsWithL2Options<TFacts>,
): Promise<FactsL2Result<TFacts>> {
	const {
		payload,
		cacheManager,
		factsCacheKey,
		factsTTL,
		collection,
		entityCode,
		buildWhereClause,
		restoreFromStats,
		buildFromAPI,
		updateMongoDB,
		logLabel,
	} = options;

	// ============================================
	// 1. Проверить Redis L1
	// ============================================
	const factsCached = await cacheManager.get<TFacts>({
		key: factsCacheKey,
		ttl: factsTTL,
	});

	if (factsCached?.data) {
		console.log(`[${logLabel}] Facts L1 (Redis) hit: ${factsCacheKey}`);
		return {
			data: factsCached.data,
			source: 'redis',
		};
	}

	console.log(`[${logLabel}] Facts L1 (Redis) miss, checking MongoDB L2`);

	// ============================================
	// 2. Проверить MongoDB L2
	// ============================================
	const whereClause = buildWhereClause(entityCode);
	const result = await payload.find({
		collection,
		where: whereClause,
		limit: 1,
	});

	if (result.docs.length === 0) {
		console.log(
			`[${logLabel}] Entity ${entityCode} not found in collection ${collection}`,
		);
		return {
			data: null,
			source: 'none',
		};
	}

	const doc = result.docs[0];
	const stats = doc.statistics;

	// Проверить свежесть данных
	const isFactsFresh =
		stats?.factsLastUpdated &&
		new Date(stats.factsLastUpdated).getTime() > Date.now() - factsTTL * 1000;

	// ============================================
	// 3. Если свежие → восстановить в Redis
	// ============================================
	if (isFactsFresh && stats) {
		console.log(`[${logLabel}] Facts L2 (MongoDB) hit: restoring to Redis`);
		const facts = restoreFromStats(stats);

		// Восстановить в Redis
		await cacheManager.set({ key: factsCacheKey, ttl: factsTTL }, facts);

		return {
			data: facts,
			source: 'mongo',
		};
	}

	// ============================================
	// 4. Если устаревшие/отсутствуют → построить из API
	// ============================================
	console.log(`[${logLabel}] Facts stale/missing, fetching from API`);

	const facts = await buildFromAPI();

	if (!facts) {
		console.error(`[${logLabel}] Failed to build facts from API`);
		return {
			data: null,
			source: 'none',
		};
	}

	console.log(`[${logLabel}] Facts built from API successfully`);

	// ============================================
	// 5. Обновить MongoDB и закешировать в Redis
	// ============================================
	try {
		await updateMongoDB(doc.id, facts);
		console.log(`[${logLabel}] MongoDB L2 updated with fresh facts`);
	} catch (error) {
		console.error(`[${logLabel}] Failed to update MongoDB L2:`, error);
		// Продолжаем даже если MongoDB update failed
	}

	// Кешировать в Redis
	await cacheManager.set({ key: factsCacheKey, ttl: factsTTL }, facts);
	console.log(`[${logLabel}] Facts cached in Redis L1`);

	return {
		data: facts,
		source: 'api',
	};
}
