/**
 * Универсальный менеджер кеширования для client-side данных
 *
 * Использование:
 * ```ts
 * const flightsCache = createCache<FlightData>();
 *
 * // Получить с автоматической загрузкой
 * const data = await flightsCache.get('key', async () => {
 *   return await fetchData();
 * });
 *
 * // Проверить наличие
 * if (flightsCache.has('key')) {
 *   const cached = flightsCache.get('key');
 * }
 *
 * // Очистить
 * flightsCache.clear();
 * flightsCache.delete('key');
 * ```
 */

import { SvelteMap } from 'svelte/reactivity';

export interface CacheEntry<T> {
	data: T;
	timestamp: number;
}

export interface CacheOptions {
	/** Время жизни кеша в миллисекундах (по умолчанию: 5 минут) */
	ttl?: number;
	/** Максимальное количество записей (по умолчанию: 100) */
	maxSize?: number;
}

/**
 * Создает экземпляр кеша с типизацией и request coalescing
 */
export function createCache<T>(options: CacheOptions = {}) {
	const { ttl = 5 * 60 * 1000, maxSize = 100 } = options;

	// Используем SvelteMap для автоматической реактивности
	const cache = new SvelteMap<string, CacheEntry<T>>();

	// Map для отслеживания pending requests (coalescing)
	const pending = new SvelteMap<string, Promise<T>>();
	/**
	 * Проверяет валидность записи по TTL
	 */
	function isValid(entry: CacheEntry<T>): boolean {
		return Date.now() - entry.timestamp < ttl;
	}

	/**
	 * Очищает устаревшие записи
	 */
	function cleanup() {
		for (const [key, entry] of cache.entries()) {
			if (!isValid(entry)) {
				cache.delete(key);
			}
		}
	}

	/**
	 * Управляет размером кеша (удаляет старые записи при переполнении)
	 */
	function enforceMaxSize() {
		if (cache.size > maxSize) {
			// Удаляем самые старые записи
			const entries = Array.from(cache.entries()).sort((a, b) => a[1].timestamp - b[1].timestamp);
			const toDelete = entries.slice(0, cache.size - maxSize);
			toDelete.forEach(([key]) => cache.delete(key));
		}
	}

	return {
		/**
		 * Получает данные из кеша или загружает через fetcher с request coalescing
		 * @param key Ключ кеша
		 * @param fetcher Функция загрузки данных (вызывается только при отсутствии/устаревании кеша)
		 */
		async get(key: string, fetcher?: () => Promise<T>): Promise<T | undefined> {
			cleanup();

			const entry = cache.get(key);

			// Если есть валидный кеш - возвращаем
			if (entry && isValid(entry)) {
				return entry.data;
			}

			// Если нет fetcher и нет кеша - undefined
			if (!fetcher) {
				return undefined;
			}

			// Request coalescing: проверяем, есть ли уже pending запрос
			const inflightRequest = pending.get(key);
			if (inflightRequest) {
				// Ждём существующий Promise вместо создания нового запроса
				return inflightRequest;
			}

			// Создаём новый запрос и сохраняем в pending
			const promise = fetcher()
				.then((data) => {
					this.set(key, data);
					return data;
				})
				.finally(() => {
					// Удаляем из pending после завершения (успех или ошибка)
					pending.delete(key);
				});

			pending.set(key, promise);
			return promise;
		},

		/**
		 * Синхронное получение из кеша (без автозагрузки)
		 */
		getSync(key: string): T | undefined {
			cleanup();
			const entry = cache.get(key);
			return entry && isValid(entry) ? entry.data : undefined;
		},

		/**
		 * Сохраняет данные в кеш
		 */
		set(key: string, data: T): void {
			cache.set(key, { data, timestamp: Date.now() });
			enforceMaxSize();
		},

		/**
		 * Проверяет наличие валидной записи
		 */
		has(key: string): boolean {
			cleanup();
			const entry = cache.get(key);
			return entry ? isValid(entry) : false;
		},

		/**
		 * Удаляет конкретную запись
		 */
		delete(key: string): boolean {
			return cache.delete(key);
		},

		/**
		 * Очищает весь кеш
		 */
		clear(): void {
			cache.clear();
		},

		/**
		 * Возвращает размер кеша
		 */
		get size(): number {
			cleanup();
			return cache.size;
		},

		/**
		 * Возвращает все ключи
		 */
		keys(): string[] {
			cleanup();
			return Array.from(cache.keys());
		}
	};
}

/**
 * Тип возвращаемого значения createCache
 */
export type Cache<T> = ReturnType<typeof createCache<T>>;
