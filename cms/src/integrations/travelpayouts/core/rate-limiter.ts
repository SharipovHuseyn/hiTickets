// cms/src/integrations/travelpayouts/core/rate-limiter.ts

import type { RateLimitStatus } from '../types';

export interface RateLimiterConfig {
  maxTokens: number;      // Максимум запросов в окне
  windowMs: number;       // Размер окна (мс)
}

interface Bucket {
  tokens: number;
  lastRefill: number;
}

export class RateLimiter {
  private buckets: Map<string, Bucket> = new Map();
  private configs: Map<string, RateLimiterConfig> = new Map();

  /**
   * Зарегистрировать лимит для провайдера
   */
  register(name: string, config: RateLimiterConfig): void {
    this.configs.set(name, config);
    this.buckets.set(name, {
      tokens: config.maxTokens,
      lastRefill: Date.now(),
    });
  }

  /**
   * Попытаться получить токен
   * @returns true если токен получен, false если превышен лимит
   */
  acquire(name: string): boolean {
    const config = this.configs.get(name);
    if (!config) {
      console.warn(`[RateLimiter] Unknown provider: ${name}`);
      return true; // Разрешаем, если провайдер не зарегистрирован
    }

    const bucket = this.buckets.get(name)!;
    this.refill(name);

    if (bucket.tokens > 0) {
      bucket.tokens--;
      return true;
    }

    return false;
  }

  /**
   * Получить статус лимита для провайдера
   */
  getStatus(name: string): RateLimitStatus | null {
    const config = this.configs.get(name);
    const bucket = this.buckets.get(name);

    if (!config || !bucket) {
      return null;
    }

    this.refill(name);

    const resetAt = new Date(bucket.lastRefill + config.windowMs);

    return {
      remaining: bucket.tokens,
      total: config.maxTokens,
      resetAt,
      isLimited: bucket.tokens === 0,
    };
  }

  /**
   * Получить время ожидания до следующего доступного токена (мс)
   */
  getWaitTime(name: string): number {
    const config = this.configs.get(name);
    const bucket = this.buckets.get(name);

    if (!config || !bucket || bucket.tokens > 0) {
      return 0;
    }

    const timeSinceRefill = Date.now() - bucket.lastRefill;
    const timeUntilRefill = config.windowMs - timeSinceRefill;

    return Math.max(0, timeUntilRefill);
  }

  /**
   * Пополнить токены согласно прошедшему времени
   */
  private refill(name: string): void {
    const config = this.configs.get(name);
    const bucket = this.buckets.get(name);

    if (!config || !bucket) {
      return;
    }

    const now = Date.now();
    const elapsed = now - bucket.lastRefill;

    // Если прошло достаточно времени — сбросить bucket
    if (elapsed >= config.windowMs) {
      bucket.tokens = config.maxTokens;
      bucket.lastRefill = now;
    }
  }
}

// Синглтон
export const rateLimiter = new RateLimiter();

// Предустановленные лимиты (актуальные с 14.06.2024)
// Источник: https://support.travelpayouts.com/hc/ru/articles/4402565416594

// Aviasales: разные эндпоинты имеют разные лимиты (60-600/мин)
// Берём консервативное значение 300/мин для общего лимитера
// Для критичных эндпоинтов можно создать отдельные лимитеры
rateLimiter.register('aviasales', {
  maxTokens: 300,         // 300 запросов (консервативно)
  windowMs: 60 * 1000,    // в минуту
});

// Для высоколимитных эндпоинтов (city-directions, v3/*)
rateLimiter.register('aviasales-high', {
  maxTokens: 600,         // 600 запросов
  windowMs: 60 * 1000,    // в минуту
});

// Для низколимитных эндпоинтов (monthly, graphql)
rateLimiter.register('aviasales-low', {
  maxTokens: 60,          // 60 запросов
  windowMs: 60 * 1000,    // в минуту
});

// Tutu/Railways — лимиты уточнить в документации Tutu
rateLimiter.register('tutu', {
  maxTokens: 60,          // 60 запросов (консервативно)
  windowMs: 60 * 1000,    // в минуту
});
