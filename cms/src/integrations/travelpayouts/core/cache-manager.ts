// cms/src/integrations/travelpayouts/core/cache-manager.ts

import type { Payload } from 'payload';
import type { CacheOptions, CachedResponse } from '../types';
import { cacheConfig } from '../config';

interface L1Entry<T> {
  data: T;
  cachedAt: Date;
  expiresAt: Date;
}

export class CacheManager {
  private l1: Map<string, L1Entry<unknown>> = new Map();
  private payload: Payload | null = null;
  private initialized = false;

  /**
   * Инициализировать менеджер кеша с Payload
   */
  async init(payload: Payload): Promise<void> {
    this.payload = payload;
    this.initialized = true;
    console.log('[CacheManager] Initialized with Payload');
  }

  /**
   * Получить данные из кеша (L1 → L2)
   */
  async get<T>(options: CacheOptions): Promise<CachedResponse<T> | null> {
    if (!cacheConfig.enabled) {
      return null;
    }

    // Проверить L1 (memory)
    const l1Entry = this.l1.get(options.key) as L1Entry<T> | undefined;
    if (l1Entry) {
      const now = new Date();
      const isExpired = now > l1Entry.expiresAt;
      
      if (!isExpired) {
        console.log(`[CacheManager] L1 hit: ${options.key}`);
        return {
          data: l1Entry.data,
          fromCache: true,
          cachedAt: l1Entry.cachedAt,
          expiresAt: l1Entry.expiresAt,
          isStale: false,
        };
      }

      // Если staleWhileRevalidate — вернуть устаревшие данные
      if (options.staleWhileRevalidate) {
        console.log(`[CacheManager] L1 stale: ${options.key}`);
        return {
          data: l1Entry.data,
          fromCache: true,
          cachedAt: l1Entry.cachedAt,
          expiresAt: l1Entry.expiresAt,
          isStale: true,
        };
      }

      // Удалить устаревшую запись
      this.l1.delete(options.key);
    }

    // Проверить L2 (MongoDB)
    if (this.initialized && this.payload) {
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
          const cachedData = doc.data as T;
          const cachedAt = new Date(doc.createdAt);
          const expiresAt = new Date(doc.expiresAt);

          // Восстановить в L1
          this.setL1(options.key, cachedData, expiresAt);

          console.log(`[CacheManager] L2 hit: ${options.key}`);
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

    // Сохранить в L1
    this.setL1(options.key, data, expiresAt);

    // Сохранить в L2 (MongoDB)
    if (this.initialized && this.payload) {
      try {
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
              data: JSON.stringify(data),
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
              data: JSON.stringify(data),
              expiresAt: expiresAt.toISOString(),
            },
          });
        }

        console.log(`[CacheManager] Saved to L1+L2: ${options.key}`);
      } catch (error) {
        console.error('[CacheManager] L2 save error:', error);
      }
    }
  }

  /**
   * Инвалидировать кеш по ключу
   */
  async invalidate(key: string): Promise<void> {
    // Удалить из L1
    this.l1.delete(key);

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
    // Удалить из L1
    for (const [key, _entry] of this.l1) {
      if (key.startsWith(`${provider}:`)) {
        this.l1.delete(key);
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
   * Генерация детерминированного ключа кеша
   */
  generateKey(provider: string, endpoint: string, params?: Record<string, unknown>): string {
    const sortedParams = params
      ? Object.keys(params)
          .sort()
          .map(key => `${key}=${JSON.stringify(params[key])}`)
          .join('&')
      : '';

    return `${provider}:${endpoint}${sortedParams ? ':' + sortedParams : ''}`;
  }

  /**
   * Сохранить в L1 с контролем размера
   */
  private setL1<T>(key: string, data: T, expiresAt: Date): void {
    // Если превышен лимит — удалить самую старую запись
    if (this.l1.size >= cacheConfig.maxL1Size) {
      const oldestKey = this.l1.keys().next().value;
      if (oldestKey) {
        this.l1.delete(oldestKey);
      }
    }

    this.l1.set(key, {
      data,
      cachedAt: new Date(),
      expiresAt,
    });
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
