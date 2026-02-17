// cms/src/app/api/v1/page-facts-l2.ts

import type { Payload } from 'payload';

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
	source: 'mongo' | 'api' | 'none';

	/**
	 * Flights данные из API (если source === 'api'), для повторного использования
	 */
	apiFlights?: unknown[];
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
	 * Название коллекции для L2 (cities, countries)
	 */
	collection: string;

	/**
	 * Where clause для Payload find запроса
	 */
	where: unknown;

	/**
	 * Функция для извлечения statistics из документа MongoDB
	 */
	getStatistics: (doc: Record<string, unknown>) => TFacts;

	/**
	 * Проверка свежести statistics в документе
	 */
	isStatisticsFresh: (doc: Record<string, unknown>) => boolean;

	/**
	 * Функция для получения данных из API
	 * Возвращает { success: boolean; flights?: unknown[]; error?: unknown }
	 */
	fetchFromAPI: () => Promise<{ success: boolean; flights?: unknown[]; error?: unknown }>;

	/**
	 * Функция для расчета facts из flights
	 */
	calculateFacts: (flights: unknown[]) => TFacts;

	/**
	 * Функция для обновления statistics в MongoDB
	 */
	updateStatistics: (doc: Record<string, unknown>, facts: TFacts) => Promise<void>;

	/**
	 * Label для логирования
	 */
	logLabel: string;
}

/**
 * Получить facts данные с L2 fallback на MongoDB
 *
 * Pipeline:
 * 1. Проверить MongoDB statistics
 * 2. Если statistics свежие → вернуть из MongoDB
 * 3. Если устаревшие/отсутствуют → получить из API
 * 4. Рассчитать facts и обновить MongoDB
 *
 * @template TFacts - Тип facts данных (CityFacts, CountryFacts, etc)
 * @param options - Опции для получения facts
 * @returns Результат с данными и источником
 *
 * @example
 * ```typescript
 * const factsResult = await getFactsWithL2<CityFacts>({
 *   payload,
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
 * const source = factsResult.source; // 'mongo', 'api', 'none'
 * const apiFlights = factsResult.apiFlights; // Для переиспользования если source === 'api'
 * ```
 */
export async function getFactsWithL2<TFacts>(
	options: GetFactsWithL2Options<TFacts>,
): Promise<FactsL2Result<TFacts>> {
	const {
		payload,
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
	// 1. Проверить MongoDB statistics
	// ============================================
	const result = await payload.find({
		collection: collection as never,
		where: where as never,
		limit: 1,
	});

	if (result.docs.length === 0) {
		console.log(`[${logLabel}] Entity not found in collection ${collection}`);
		return {
			data: null,
			source: 'none',
		};
	}

	const doc = result.docs[0] as Record<string, unknown>;

	// Проверить свежесть statistics
	const isFresh = isStatisticsFresh(doc);

	// ============================================
	// 2. Если свежие → вернуть из MongoDB
	// ============================================
	if (isFresh) {
		console.log(`[${logLabel}] Facts hit from MongoDB statistics`);
		const facts = getStatistics(doc);

		return {
			data: facts,
			source: 'mongo',
		};
	}

	// ============================================
	// 3. Если устаревшие/отсутствуют → получить из API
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
	// 4. Рассчитать facts и обновить MongoDB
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

	return {
		data: facts,
		source: 'api',
		apiFlights: flights, // Для переиспользования
	};
}
