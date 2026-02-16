// cms/src/integrations/travelpayouts/core/cache-manager.ts

import type { Payload } from 'payload';
import type { CacheOptions, CachedResponse } from '../types';
import { cacheConfig } from '../config';
import { redisCache } from './redis-client';
import { createHash } from 'crypto';

interface L1Entry<T> {
  data: T;
  cachedAt: Date;
  expiresAt: Date;
}

/**
 * Трёхуровневый кеш:
 * - L1: Redis (распределённый, быстрый) с fallback на in-memory Map
 * - L2: MongoDB (persistent storage через TravelpayoutsCache collection)
 *
 * При наличии REDIS_URL используется Redis, иначе in-memory Map.
 * 
 * Примечание: L2 (MongoDB) используется только для Travelpayouts API данных.
 * Page endpoints (api/v1/[endpoint]/page) используют только L1 (Redis) через опцию disableL2.
 */
export class CacheManager {
  private memoryCache: Map<string, L1Entry<unknown>> = new Map();
  private payload: Payload | null = null;
  private initialized = false;
  private redisAvailable = false;

  /**
   * Инициализировать менеджер кеша с Payload
   */
  async init(payload: Payload): Promise<void> {
    this.payload = payload;
    this.initialized = true;

    // Попробовать подключиться к Redis
    this.redisAvailable = await redisCache.connect();

    if (this.redisAvailable) {
      console.log('[CacheManager] Initialized with Payload + Redis');
    } else {
      console.log('[CacheManager] Initialized with Payload + in-memory fallback');
    }
  }

  /**
   * Получить данные из кеша (L1: Redis/Memory → L2: MongoDB)
   */
  async get<T>(options: CacheOptions): Promise<CachedResponse<T> | null> {
    if (!cacheConfig.enabled) {
      return null;
    }

    // Проверить L1 (Redis или Memory)
    const l1Result = await this.getFromL1<T>(options.key, options.staleWhileRevalidate);
    if (l1Result) {
      return l1Result;
    }

    // Проверить L2 (MongoDB) - пропустить если disableL2=true
    if (this.initialized && this.payload && !options.disableL2) {
      try {
        const result = await this.payload.find({
          collection: 'travelpayouts-cache',
          where: {
            key: { equals: options.key },
            expiresAt: { greater_than: new Date().toISOString() },
          },
          limit: 1,
        });

        if (result.docs.length > 0) {
          const doc = result.docs[0];
          
          // Обратная совместимость: старые данные сохранены как JSON-строка (двойная сериализация)
          // Новые данные сохраняются напрямую (Payload автоматически сериализует JSON поля)
          let cachedData: T;
          if (typeof doc.data === 'string') {
            // Старый формат - десериализуем
            try {
              cachedData = JSON.parse(doc.data) as T;
              console.log(`[CacheManager] L2 hit (legacy format): ${options.key}`);
            } catch (error) {
              console.error(`[CacheManager] L2 parse error for key ${options.key}:`, error);
              return null;
            }
          } else {
            // Новый формат - уже объект
            cachedData = doc.data as T;
            console.log(`[CacheManager] L2 hit: ${options.key}`);
          }
          
          const cachedAt = new Date(doc.createdAt);
          const expiresAt = new Date(doc.expiresAt);

          // Восстановить в L1
          const remainingTtl = Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000));
          await this.setToL1(options.key, cachedData, remainingTtl);

          return {
            data: cachedData,
            fromCache: true,
            cachedAt,
            expiresAt,
            isStale: false,
          };
        }
      } catch (error) {
        console.error('[CacheManager] L2 error:', error);
      }
    }

    console.log(`[CacheManager] Miss: ${options.key}`);
    return null;
  }

  /**
   * Сохранить данные в кеш (L1 + L2)
   */
  async set<T>(options: CacheOptions, data: T): Promise<void> {
    if (!cacheConfig.enabled) {
      return;
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + options.ttl * 1000);

    // Сохранить в L1 (Redis или Memory)
    await this.setToL1(options.key, data, options.ttl);

    // Сохранить в L2 (MongoDB) - пропустить если disableL2=true
    if (this.initialized && this.payload && !options.disableL2) {
      try {
        const payloadData = data as unknown as
          | { [k: string]: unknown }
          | unknown[]
          | string
          | number
          | boolean
          | null;

        // Попытаться обновить существующую запись
        const existing = await this.payload.find({
          collection: 'travelpayouts-cache',
          where: { key: { equals: options.key } },
          limit: 1,
        });

        const provider = this.extractProvider(options.key);

        if (existing.docs.length > 0) {
          await this.payload.update({
            collection: 'travelpayouts-cache',
            id: existing.docs[0].id,
            data: {
              data: payloadData, // Payload автоматически сериализует JSON-поля
              expiresAt: expiresAt.toISOString(),
              provider,
            },
          });
        } else {
          await this.payload.create({
            collection: 'travelpayouts-cache',
            data: {
              key: options.key,
              provider,
              data: payloadData, // Payload автоматически сериализует JSON-поля
              expiresAt: expiresAt.toISOString(),
            },
          });
        }

        console.log(`[CacheManager] Saved to L1+L2: ${options.key}`);
      } catch (error) {
        console.error('[CacheManager] L2 save error:', error);
      }
    } else if (options.disableL2) {
      console.log(`[CacheManager] Saved to L1 only (L2 disabled): ${options.key}`);
    }
  }

  /**
   * Инвалидировать кеш по ключу
   */
  async invalidate(key: string): Promise<void> {
    // Удалить из L1
    await this.deleteFromL1(key);

    // Удалить из L2
    if (this.initialized && this.payload) {
      try {
        const existing = await this.payload.find({
          collection: 'travelpayouts-cache',
          where: { key: { equals: key } },
          limit: 1,
        });

        if (existing.docs.length > 0) {
          await this.payload.delete({
            collection: 'travelpayouts-cache',
            id: existing.docs[0].id,
          });
        }

        console.log(`[CacheManager] Invalidated: ${key}`);
      } catch (error) {
        console.error('[CacheManager] L2 invalidate error:', error);
      }
    }
  }

  /**
   * Инвалидировать все записи провайдера
   */
  async invalidateProvider(provider: string): Promise<void> {
    // Удалить из L1 (Redis или Memory)
    if (this.redisAvailable) {
      const deleted = await redisCache.deleteByPattern(`${provider}:*`);
      console.log(`[CacheManager] Redis: deleted ${deleted} keys for provider ${provider}`);
    } else {
      for (const [key] of this.memoryCache) {
        if (key.startsWith(`${provider}:`)) {
          this.memoryCache.delete(key);
        }
      }
    }

    // Удалить из L2
    if (this.initialized && this.payload) {
      try {
        const docs = await this.payload.find({
          collection: 'travelpayouts-cache',
          where: { provider: { equals: provider } },
          limit: 1000,
        });

        for (const doc of docs.docs) {
          await this.payload.delete({
            collection: 'travelpayouts-cache',
            id: doc.id,
          });
        }

        console.log(`[CacheManager] Invalidated provider: ${provider}`);
      } catch (error) {
        console.error('[CacheManager] Provider invalidate error:', error);
      }
    }
  }

  /**
   * Генерация детерминированного ключа кеша с хешированием параметров
   *
   * Формат: provider:endpoint:<hash>
   * Где hash — SHA256 от отсортированных параметров (первые 16 символов)
   */
  generateKey(provider: string, endpoint: string, params?: Record<string, unknown>): string {
    if (!params || Object.keys(params).length === 0) {
      return `${provider}:${endpoint}`;
    }

    // Фильтруем undefined/null и сортируем ключи для детерминированности
    const filteredParams: Record<string, unknown> = {};
    for (const key of Object.keys(params).sort()) {
      const value = params[key];
      if (value !== undefined && value !== null && value !== '') {
        filteredParams[key] = value;
      }
    }

    if (Object.keys(filteredParams).length === 0) {
      return `${provider}:${endpoint}`;
    }

    // Создаём стабильную строку для хеширования
    const paramsString = JSON.stringify(filteredParams);

    // SHA256 hash, первые 16 символов для компактности
    const hash = createHash('sha256').update(paramsString).digest('hex').slice(0, 16);

    return `${provider}:${endpoint}:${hash}`;
  }

  /**
   * Получить данные с фоновым обновлением (stale-while-revalidate pattern)
   *
   * Возвращает кешированные данные немедленно (даже если устаревшие),
   * и запускает фоновое обновление через callback.
   *
   * @param options - опции кеша
   * @param refreshFn - async функция для получения свежих данных
   * @returns кешированные данные или null, плюс промис обновления
   */
  async getWithBackgroundRefresh<T>(
    options: CacheOptions,
    refreshFn: () => Promise<T>,
  ): Promise<{ data: T | null; isStale: boolean; refreshPromise: Promise<void> | null }> {
    // Попробовать получить из кеша (включая stale данные)
    const cached = await this.get<T>({ ...options, staleWhileRevalidate: true });

    if (cached) {
      if (cached.isStale) {
        // Данные устарели — запускаем фоновое обновление
        const refreshPromise = this.backgroundRefresh(options, refreshFn);
        return { data: cached.data, isStale: true, refreshPromise };
      }
      // Данные свежие
      return { data: cached.data, isStale: false, refreshPromise: null };
    }

    // Кеш пуст — нужно получить данные синхронно
    return { data: null, isStale: false, refreshPromise: null };
  }

  /**
   * Запустить фоновое обновление кеша
   */
  private async backgroundRefresh<T>(
    options: CacheOptions,
    refreshFn: () => Promise<T>,
  ): Promise<void> {
    // Используем setImmediate для non-blocking выполнения
    return new Promise(resolve => {
      setImmediate(async () => {
        try {
          console.log(`[CacheManager] Background refresh: ${options.key}`);
          const freshData = await refreshFn();
          await this.set(options, freshData);
          console.log(`[CacheManager] Background refresh complete: ${options.key}`);
        } catch (error) {
          console.error(`[CacheManager] Background refresh failed: ${options.key}`, error);
        }
        resolve();
      });
    });
  }

  /**
   * Сохранить в L1 с контролем размера
   */
  private async setToL1<T>(key: string, data: T, ttlSeconds: number): Promise<void> {
    // Попробовать Redis
    if (this.redisAvailable) {
      const success = await redisCache.set(key, data, ttlSeconds);
      if (success) return;
      // Redis недоступен, переключаемся на memory
      this.redisAvailable = false;
    }

    // Fallback на memory cache
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000);

    // Если превышен лимит — удалить самую старую запись (FIFO)
    if (this.memoryCache.size >= cacheConfig.maxL1Size) {
      const oldestKey = this.memoryCache.keys().next().value;
      if (oldestKey) {
        this.memoryCache.delete(oldestKey);
      }
    }

    this.memoryCache.set(key, {
      data,
      cachedAt: new Date(),
      expiresAt,
    });
  }

  /**
   * Получить из L1 (Redis или Memory)
   */
  private async getFromL1<T>(
    key: string,
    staleWhileRevalidate?: boolean,
  ): Promise<CachedResponse<T> | null> {
    // Попробовать Redis
    if (this.redisAvailable) {
      const entry = await redisCache.get<T>(key);
      if (entry) {
        const now = new Date();
        const expiresAt = new Date(entry.expiresAt);
        const cachedAt = new Date(entry.cachedAt);
        const isExpired = now > expiresAt;

        if (!isExpired) {
          console.log(`[CacheManager] Redis hit: ${key}`);
          return {
            data: entry.data,
            fromCache: true,
            cachedAt,
            expiresAt,
            isStale: false,
          };
        }

        if (staleWhileRevalidate) {
          console.log(`[CacheManager] Redis stale: ${key}`);
          return {
            data: entry.data,
            fromCache: true,
            cachedAt,
            expiresAt,
            isStale: true,
          };
        }
      }
    }

    // Fallback на memory cache
    const memEntry = this.memoryCache.get(key) as L1Entry<T> | undefined;
    if (memEntry) {
      const now = new Date();
      const isExpired = now > memEntry.expiresAt;

      if (!isExpired) {
        console.log(`[CacheManager] Memory hit: ${key}`);
        return {
          data: memEntry.data,
          fromCache: true,
          cachedAt: memEntry.cachedAt,
          expiresAt: memEntry.expiresAt,
          isStale: false,
        };
      }

      if (staleWhileRevalidate) {
        console.log(`[CacheManager] Memory stale: ${key}`);
        return {
          data: memEntry.data,
          fromCache: true,
          cachedAt: memEntry.cachedAt,
          expiresAt: memEntry.expiresAt,
          isStale: true,
        };
      }

      // Удалить устаревшую запись
      this.memoryCache.delete(key);
    }

    return null;
  }

  /**
   * Удалить из L1 (Redis и Memory)
   */
  private async deleteFromL1(key: string): Promise<void> {
    if (this.redisAvailable) {
      await redisCache.delete(key);
    }
    this.memoryCache.delete(key);
  }

  /**
   * Получить несколько ключей параллельно (bulk GET)
   * Использует Redis Pipeline для минимизации network roundtrips
   * 
   * @param requests - Массив запросов с ключами и опциями
   * @returns Массив результатов в том же порядке
   */
  async bulkGet<T = any>(
    requests: Array<{ key: string; ttl: number; staleWhileRevalidate?: boolean }>
  ): Promise<Array<CachedResponse<T> | null>> {
    if (!cacheConfig.enabled) {
      return requests.map(() => null);
    }

    console.log(`[CacheManager] Bulk GET: ${requests.length} keys`);
    
    // Use Redis Pipeline if available (one network roundtrip)
    if (this.redisAvailable) {
      const keys = requests.map(r => r.key);
      const entries = await redisCache.bulkGetPipeline<T>(keys);
      
      const results: Array<CachedResponse<T> | null> = [];
      const now = new Date();
      
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const req = requests[i];
        
        if (!entry) {
          // Cache miss - check memory fallback
          const memResult = this.memoryCache.get(req.key);
          if (memResult && new Date() < memResult.expiresAt) {
            results.push({
              data: memResult.data as T,
              fromCache: true,
              cachedAt: memResult.cachedAt,
              expiresAt: memResult.expiresAt,
              isStale: false,
            });
          } else {
            results.push(null);
          }
          continue;
        }
        
        const cachedAt = new Date(entry.cachedAt);
        const expiresAt = new Date(entry.expiresAt);
        const isExpired = now > expiresAt;
        
        if (!isExpired) {
          results.push({
            data: entry.data,
            fromCache: true,
            cachedAt,
            expiresAt,
            isStale: false,
          });
        } else if (req.staleWhileRevalidate) {
          results.push({
            data: entry.data,
            fromCache: true,
            cachedAt,
            expiresAt,
            isStale: true,
          });
        } else {
          results.push(null);
        }
      }
      
      console.log(`[CacheManager] Pipeline GET: ${results.filter(r => r !== null).length}/${requests.length} hits`);
      return results;
    }
    
    // Fallback: parallel requests without pipeline
    const results = await Promise.all(
      requests.map((req) =>
        this.get<T>({
          key: req.key,
          ttl: req.ttl,
          staleWhileRevalidate: req.staleWhileRevalidate,
        })
      )
    );

    return results;
  }

  /**
   * Сохранить несколько ключей параллельно (bulk SET)
   * Использует Redis Pipeline для минимизации network roundtrips
   * 
   * @param requests - Массив запросов с ключами, данными и TTL
   */
  async bulkSet<T = any>(
    requests: Array<{ key: string; data: T; ttl: number }>
  ): Promise<void> {
    if (!cacheConfig.enabled) {
      return;
    }

    console.log(`[CacheManager] Bulk SET: ${requests.length} keys`);
    
    // Use Redis Pipeline if available (one network roundtrip)
    if (this.redisAvailable) {
      await redisCache.bulkSetPipeline(requests);
      console.log(`[CacheManager] Pipeline SET: ${requests.length} keys saved`);
      return;
    }
    
    // Fallback: parallel requests without pipeline
    await Promise.all(
      requests.map((req) =>
        this.set<T>(
          {
            key: req.key,
            ttl: req.ttl,
          },
          req.data
        )
      )
    );
  }

  /**
   * Извлечь имя провайдера из ключа (provider:endpoint:params)
   */
  private extractProvider(key: string): string {
    return key.split(':')[0] || 'unknown';
  }
}

// Синглтон
export const cacheManager = new CacheManager();
