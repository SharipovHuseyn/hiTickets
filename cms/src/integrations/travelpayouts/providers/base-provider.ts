// cms/src/integrations/travelpayouts/providers/base-provider.ts

import { HttpClient } from '../core/http-client';
import { cacheManager } from '../core/cache-manager';
import { rateLimiter } from '../core/rate-limiter';
import { CACHE_TTL } from '../types';
import type { 
  ProviderConfig, 
  ApiResponse, 
  CacheTTLKey,
  VisitorGeo 
} from '../types';

export abstract class BaseProvider {
  protected http: HttpClient;
  protected config: ProviderConfig;

  constructor(config: ProviderConfig) {
    this.config = config;
    this.http = new HttpClient(config);
  }

  /**
   * Абстрактный метод для получения имени провайдера (для rate limiter)
   */
  protected abstract getRateLimiterName(): string;

  /**
   * Выполнить запрос с кешированием и rate limiting
   */
  protected async cachedRequest<T>(
    endpoint: string,
    cacheKey: CacheTTLKey,
    params?: Record<string, string | number | boolean | undefined>,
    options?: { skipCache?: boolean; staleWhileRevalidate?: boolean }
  ): Promise<ApiResponse<T>> {
    const requestId = this.generateRequestId();
    const startTime = Date.now();

    // Генерировать ключ кеша
    const fullCacheKey = cacheManager.generateKey(this.config.name, endpoint, params);
    const ttl = CACHE_TTL[cacheKey];

    // Попытаться получить из кеша
    if (!options?.skipCache) {
      const cached = await cacheManager.get<T>({
        key: fullCacheKey,
        ttl,
        staleWhileRevalidate: options?.staleWhileRevalidate,
      });

      if (cached && !cached.isStale) {
        return {
          success: true,
          data: cached.data,
          meta: {
            requestId,
            duration: Date.now() - startTime,
            fromCache: true,
            provider: this.config.name,
          },
        };
      }
    }

    // Проверить rate limit
    const limiterName = this.getRateLimiterName();
    if (!rateLimiter.acquire(limiterName)) {
      const waitTime = rateLimiter.getWaitTime(limiterName);
      console.warn(`[${this.config.name}] Rate limited, wait ${waitTime}ms`);

      // Если есть устаревшие данные — вернуть их
      const staleCache = await cacheManager.get<T>({
        key: fullCacheKey,
        ttl,
        staleWhileRevalidate: true,
      });

      if (staleCache) {
        return {
          success: true,
          data: staleCache.data,
          meta: {
            requestId,
            duration: Date.now() - startTime,
            fromCache: true,
            provider: this.config.name,
          },
        };
      }

      return {
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message: `Rate limit exceeded, retry after ${waitTime}ms`,
          details: { waitTime },
        },
        meta: {
          requestId,
          duration: Date.now() - startTime,
          fromCache: false,
          provider: this.config.name,
        },
      };
    }

    // Выполнить HTTP запрос
    try {
      const response = await this.http.request<T>(endpoint, {
        method: 'GET',
        params,
      });

      if (!response.ok) {
        return {
          success: false,
          error: {
            code: `HTTP_${response.status}`,
            message: response.statusText,
            details: response.data,
          },
          meta: {
            requestId,
            duration: response.duration,
            fromCache: false,
            provider: this.config.name,
          },
        };
      }

      // Сохранить в кеш
      await cacheManager.set({ key: fullCacheKey, ttl }, response.data);

      return {
        success: true,
        data: response.data,
        meta: {
          requestId,
          duration: response.duration,
          fromCache: false,
          provider: this.config.name,
        },
      };
    } catch (error) {
      // Попытаться вернуть устаревшие данные при ошибке
      const fallbackCache = await cacheManager.get<T>({
        key: fullCacheKey,
        ttl,
        staleWhileRevalidate: true,
      });

      if (fallbackCache) {
        console.warn(`[${this.config.name}] API error, using stale cache`);
        return {
          success: true,
          data: fallbackCache.data,
          meta: {
            requestId,
            duration: Date.now() - startTime,
            fromCache: true,
            provider: this.config.name,
          },
        };
      }

      return {
        success: false,
        error: {
          code: 'REQUEST_FAILED',
          message: error instanceof Error ? error.message : 'Unknown error',
          details: error,
        },
        meta: {
          requestId,
          duration: Date.now() - startTime,
          fromCache: false,
          provider: this.config.name,
        },
      };
    }
  }

  /**
   * Получить геолокацию посетителя из заголовков
   */
  protected getVisitorGeo(headers?: Headers): VisitorGeo {
    if (!headers) {
      return {
        ip: 'unknown',
        country: 'RU',
        city: 'MOW',
      };
    }

    // Cloudflare заголовки
    const ip = headers.get('cf-connecting-ip') || headers.get('x-forwarded-for') || 'unknown';
    const country = headers.get('cf-ipcountry');
    const city = headers.get('cf-ipcity');

    return {
      ip,
      country: country || 'RU',
      city: city || 'MOW',
    };
  }

  /**
   * Генерировать уникальный ID запроса
   */
  private generateRequestId(): string {
    return `${this.config.name}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }
}
