// cms/src/integrations/travelpayouts/core/redis-client.ts

import { createClient, type RedisClientType } from 'redis';
import { cacheConfig } from '../config';

/**
 * Redis клиент для L1 кеша.
 * Используется как быстрый распределённый кеш между инстансами.
 *
 * Преимущества перед in-memory Map:
 * - Персистентность между рестартами
 * - Shared между инстансами (horizontal scaling)
 * - Автоматический TTL через EXPIRE
 */

interface CacheEntry<T> {
  data: T;
  cachedAt: string; // ISO date
  expiresAt: string; // ISO date
}

class RedisCache {
  private client: RedisClientType | null = null;
  private connecting = false;
  private connected = false;

  /**
   * Подключиться к Redis (lazy initialization)
   */
  async connect(): Promise<boolean> {
    if (this.connected && this.client) {
      return true;
    }

    if (this.connecting) {
      // Ждём завершения текущего подключения
      await new Promise((resolve) => setTimeout(resolve, 100));
      return this.connected;
    }

    const redisUrl = cacheConfig.redisUrl;
    if (!redisUrl) {
      console.log('[RedisCache] REDIS_URL not configured, Redis cache disabled');
      return false;
    }

    this.connecting = true;

    try {
      this.client = createClient({ url: redisUrl });

      this.client.on('error', (err) => {
        console.error('[RedisCache] Connection error:', err.message);
        this.connected = false;
      });

      this.client.on('connect', () => {
        console.log('[RedisCache] Connected successfully');
      });

      this.client.on('reconnecting', () => {
        console.log('[RedisCache] Reconnecting...');
      });

      await this.client.connect();
      this.connected = true;
      this.connecting = false;
      return true;
    } catch (error) {
      console.error('[RedisCache] Failed to connect:', error);
      this.connecting = false;
      this.connected = false;
      return false;
    }
  }

  /**
   * Проверить доступность Redis
   */
  isAvailable(): boolean {
    return this.connected && this.client !== null;
  }

  /**
   * Получить данные из Redis
   */
  async get<T>(key: string): Promise<CacheEntry<T> | null> {
    if (!this.isAvailable()) {
      const connected = await this.connect();
      if (!connected) return null;
    }

    try {
      const raw = await this.client!.get(this.prefixKey(key));
      if (!raw) return null;

      const entry = JSON.parse(raw) as CacheEntry<T>;

      // Проверить expiration (на случай race condition)
      if (new Date(entry.expiresAt) < new Date()) {
        await this.delete(key);
        return null;
      }

      return entry;
    } catch (error) {
      console.error('[RedisCache] Get error:', error);
      return null;
    }
  }

  /**
   * Сохранить данные в Redis с TTL
   */
  async set<T>(key: string, data: T, ttlSeconds: number): Promise<boolean> {
    if (!this.isAvailable()) {
      const connected = await this.connect();
      if (!connected) return false;
    }

    try {
      const now = new Date();
      const entry: CacheEntry<T> = {
        data,
        cachedAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + ttlSeconds * 1000).toISOString(),
      };

      await this.client!.setEx(
        this.prefixKey(key),
        ttlSeconds,
        JSON.stringify(entry),
      );

      return true;
    } catch (error) {
      console.error('[RedisCache] Set error:', error);
      return false;
    }
  }

  /**
   * Удалить ключ из Redis
   */
  async delete(key: string): Promise<boolean> {
    if (!this.isAvailable()) return false;

    try {
      await this.client!.del(this.prefixKey(key));
      return true;
    } catch (error) {
      console.error('[RedisCache] Delete error:', error);
      return false;
    }
  }

  /**
   * Удалить все ключи по паттерну (для invalidateProvider)
   */
  async deleteByPattern(pattern: string): Promise<number> {
    if (!this.isAvailable()) return 0;

    try {
      const keys = await this.client!.keys(this.prefixKey(pattern));
      if (keys.length === 0) return 0;

      const deleted = await this.client!.del(keys);
      return deleted;
    } catch (error) {
      console.error('[RedisCache] DeleteByPattern error:', error);
      return 0;
    }
  }

  /**
   * Проверить соединение (health check)
   */
  async ping(): Promise<boolean> {
    if (!this.isAvailable()) return false;

    try {
      const result = await this.client!.ping();
      return result === 'PONG';
    } catch {
      return false;
    }
  }

  /**
   * Закрыть соединение
   */
  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.quit();
      this.client = null;
      this.connected = false;
    }
  }

  /**
	 * Bulk GET using Redis pipeline (one network roundtrip)
	 * Значительно эффективнее чем N отдельных GET запросов
	 * 
	 * @param keys - Массив ключей для получения
	 * @returns Массив результатов (null если ключ не найден)
	 */
	async bulkGetPipeline<T>(keys: string[]): Promise<Array<CacheEntry<T> | null>> {
		if (!this.isAvailable()) {
			const connected = await this.connect();
			if (!connected) return keys.map(() => null);
		}

		if (keys.length === 0) return [];

		try {
			// Создать pipeline (batch) с префиксами
			const prefixedKeys = keys.map(k => this.prefixKey(k));
			
			// Использовать mGet для batch операции
			const results = await this.client!.mGet(prefixedKeys);
			
			// Parse results
			return results.map((raw) => {
				if (!raw) return null;
				
				try {
					const entry = JSON.parse(raw) as CacheEntry<T>;
					
					// Check expiration
					if (new Date(entry.expiresAt) < new Date()) {
						return null;
					}
					
					return entry;
				} catch {
					return null;
				}
			});
		} catch (error) {
			console.error('[RedisCache] BulkGetPipeline error:', error);
			return keys.map(() => null);
		}
	}

	/**
	 * Bulk SET using Redis pipeline (one network roundtrip)
	 * Эффективнее чем N отдельных SET запросов
	 * 
	 * @param items - Массив {key, data, ttl} для сохранения
	 */
	async bulkSetPipeline<T>(
		items: Array<{ key: string; data: T; ttl: number }>
	): Promise<void> {
		if (!this.isAvailable()) {
			const connected = await this.connect();
			if (!connected) return;
		}

		if (items.length === 0) return;

		try {
			// Использовать multi() для batch операций
			const multi = this.client!.multi();
			
			for (const { key, data, ttl } of items) {
				const now = new Date();
				const expiresAt = new Date(now.getTime() + ttl * 1000);
				
				const entry: CacheEntry<T> = {
					data,
					cachedAt: now.toISOString(),
					expiresAt: expiresAt.toISOString(),
				};
				
				const prefixedKey = this.prefixKey(key);
				
				// Добавить SET + EXPIRE в pipeline
				multi.set(prefixedKey, JSON.stringify(entry));
				multi.expire(prefixedKey, ttl);
			}
			
			// Выполнить все операции одним roundtrip
			await multi.exec();
		} catch (error) {
			console.error('[RedisCache] BulkSetPipeline error:', error);
		}
	}

	/**
	 * Добавить префикс к ключу для namespace isolation
	 */
	private prefixKey(key: string): string {
		return `travelpayouts:${key}`;
	}
}

/**
 * Singleton instance для использования в приложении
 */
export const redisCache = new RedisCache();
