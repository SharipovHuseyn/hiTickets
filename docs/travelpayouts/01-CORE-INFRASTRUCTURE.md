# Travelpayouts Core Infrastructure

**Версия архитектуры:** A2  
**Модуль:** Core (ядро)  
**Дата:** 2026-01-24  
**Статус:** ✅ COMPLETED

---

## ⚠️ ВАЖНО: Этот документ является архивной документацией

**Все компоненты полностью реализованы и работают в продакшене.**

Этот документ сохранён для исторической справки и документации архитектурных решений.

### Актуальная реализация

Смотрите код в:
- `cms/src/integrations/travelpayouts/core/` — все компоненты
- `cms/src/integrations/travelpayouts/types.ts` — типы и CACHE_TTL
- `cms/src/integrations/travelpayouts/config.ts` — конфигурация
- `cms/src/integrations/travelpayouts/enrichment.ts` — обогащение данных
- `cms/src/integrations/travelpayouts/utils/geo.ts` — геолокация

### Реализованные компоненты

| Компонент | Файл | Статус |
|-----------|------|--------|
| Types & Config | `types.ts`, `config.ts` | ✅ |
| HTTP Client | `core/http-client.ts` | ✅ |
| Rate Limiter | `core/rate-limiter.ts` | ✅ |
| Cache Manager | `core/cache-manager.ts` | ✅ |
| Base Provider | `providers/base-provider.ts` | ✅ |
| Provider Registry | `core/provider-registry.ts` | ✅ |
| Geo Utilities | `utils/geo.ts` | ✅ |
| Data Enrichment | `enrichment.ts` | ✅ |

---

## 0. Инструкции для AI-агентов

> **ВАЖНО:** Этот документ предназначен для выполнения AI-агентами под супервизией.

### Правила выполнения

1. **Одна задача = один коммит** — атомарные изменения
2. **Следовать конвенциям проекта** — читать `.github/copilot-instructions.md`
3. **TypeScript strict mode** — все типы явно определены
4. **Тесты обязательны** — unit-тесты для каждого модуля
5. **После выполнения** — `cd cms && pnpm run lint && pnpm test`

### Контекст проекта

```
Monorepo: frontend/ (SvelteKit) + cms/ (Payload CMS + Next.js)
Package manager: pnpm v10
База данных: MongoDB
Кеш: Redis (опционально) + MongoDB TTL
```

---

## 1. Обзор модуля

Core — базовая инфраструктура для всех интеграций с внешними API:

| Компонент | Назначение |
|-----------|------------|
| `http-client` | HTTP запросы с retry, timeout, logging |
| `cache-manager` | Многоуровневое кеширование (L1 memory + L2 MongoDB) |
| `rate-limiter` | Контроль лимитов API (token bucket) |
| `base-provider` | Абстрактный класс для провайдеров |
| `provider-registry` | Реестр провайдеров |

---

## 2. Архитектура

```
┌─────────────────────────────────────────────────────────────┐
│                    Provider (Aviasales, Tutu, ...)          │
│                              │                               │
│                              ▼                               │
│                    ┌─────────────────┐                      │
│                    │  BaseProvider   │                      │
│                    │  (абстракция)   │                      │
│                    └────────┬────────┘                      │
│                              │                               │
│         ┌────────────────────┼────────────────────┐         │
│         ▼                    ▼                    ▼         │
│  ┌─────────────┐    ┌──────────────┐    ┌──────────────┐   │
│  │ RateLimiter │    │ CacheManager │    │  HttpClient  │   │
│  │ (контроль)  │    │ (L1+L2 кеш)  │    │ (fetch+retry)│   │
│  └─────────────┘    └──────────────┘    └──────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Структура файлов

```
cms/src/integrations/travelpayouts/
├── index.ts                    # Главный экспорт
├── types.ts                    # Общие типы + CACHE_TTL
├── config.ts                   # Конфигурация провайдеров
├── enrichment.ts               # Обогащение данных из Payload collections
│
├── core/
│   ├── http-client.ts          # HTTP клиент с retry
│   ├── cache-manager.ts        # L1 (memory) + L2 (MongoDB)
│   ├── rate-limiter.ts         # Token bucket алгоритм
│   └── provider-registry.ts    # Реестр провайдеров
│
├── providers/
│   ├── base-provider.ts        # Абстрактный базовый класс
│   └── aviasales/              # Aviasales Provider (полностью реализован)
│       ├── index.ts            # AviasalesProvider class
│       ├── types.ts            # v1/v2/v3 API types
│       ├── endpoints.ts        # Endpoint configurations
│       └── transformers.ts     # Response transformers
│
└── utils/
    └── geo.ts                  # parseGeoHeaders, getCityFromGeo, getCountryFromGeo
```

---

## 4. Задачи

### Задача CORE-1: Создать структуру и базовые типы

**🔗 Зависимости:** Нет

**📁 Создать файлы:**
```
cms/src/integrations/travelpayouts/index.ts
cms/src/integrations/travelpayouts/types.ts
cms/src/integrations/travelpayouts/config.ts
```

**📋 Требования:**

**Файл `types.ts`:**

```typescript
// cms/src/integrations/travelpayouts/types.ts

/**
 * Конфигурация провайдера API
 */
export interface ProviderConfig {
  name: string;
  baseUrl: string;
  token: string;
  marker?: string;
  timeout?: number;   // мс, default 10000
  retries?: number;   // default 3
}

/**
 * Опции кеширования запроса
 */
export interface CacheOptions {
  key: string;
  ttl: number;                    // секунды
  staleWhileRevalidate?: boolean; // использовать устаревшие данные при ошибке
}

/**
 * Обёртка ответа с метаданными кеша
 */
export interface CachedResponse<T> {
  data: T;
  fromCache: boolean;
  cachedAt?: Date;
  expiresAt?: Date;
  isStale?: boolean;
}

/**
 * Статус rate limiter
 */
export interface RateLimitStatus {
  remaining: number;
  total: number;
  resetAt: Date;
  isLimited: boolean;
}

/**
 * Унифицированный API ответ
 */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
  meta?: ResponseMeta;
}

export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}

export interface ResponseMeta {
  requestId: string;
  duration: number;      // мс
  fromCache: boolean;
  provider: string;
}

/**
 * TTL конфигурация по типам данных
 */
export const CACHE_TTL = {
  // Aviasales
  'flights.prices.latest': 60 * 60,           // 1 час
  'flights.prices.calendar': 60 * 60 * 6,     // 6 часов
  'flights.prices.cheap': 60 * 60 * 2,        // 2 часа
  'flights.directions.popular': 60 * 60 * 12, // 12 часов
  'flights.directions.city': 60 * 60 * 24,    // 24 часа
  
  // Railways (Tutu)
  'railways.directions.popular': 60 * 60 * 12, // 12 часов
  'railways.schedule': 60 * 30,                // 30 мин
  'railways.prices': 60 * 60,                  // 1 час
} as const;

export type CacheTTLKey = keyof typeof CACHE_TTL;

/**
 * Информация о геолокации посетителя
 */
export interface VisitorGeo {
  ip: string;
  country?: string;      // ISO код (RU, KZ, BY)
  city?: string;         // IATA код ближайшего аэропорта
  region?: string;
  timezone?: string;
}
```

**Файл `config.ts`:**

```typescript
// cms/src/integrations/travelpayouts/config.ts

import type { ProviderConfig } from './types';

function getEnv(name: string, required = true): string {
  const value = process.env[name];
  if (required && !value) {
    throw new Error(`Missing required env: ${name}`);
  }
  return value || '';
}

/**
 * Aviasales / Travelpayouts Data API
 */
export const aviasalesConfig: ProviderConfig = {
  name: 'aviasales',
  baseUrl: getEnv('TRAVELPAYOUTS_BASE_URL', false) || 'https://api.travelpayouts.com',
  token: getEnv('TRAVELPAYOUTS_TOKEN'),
  marker: getEnv('TRAVELPAYOUTS_MARKER', false),
  timeout: 10000,
  retries: 3,
};

/**
 * Tutu.ru Railways API
 */
export const tutuConfig: ProviderConfig = {
  name: 'tutu',
  baseUrl: getEnv('TUTU_BASE_URL', false) || 'https://suggest.travelpayouts.com',
  token: getEnv('TRAVELPAYOUTS_TOKEN'), // Используем общий токен
  timeout: 10000,
  retries: 2,
};

/**
 * Общие настройки кеша
 */
export const cacheConfig = {
  enabled: getEnv('CACHE_ENABLED', false) !== 'false',
  redisUrl: getEnv('REDIS_URL', false),
  defaultTtl: parseInt(getEnv('CACHE_DEFAULT_TTL', false) || '3600', 10),
  maxL1Size: 1000, // Максимум записей в memory cache
};

/**
 * Настройки геолокации
 */
export const geoConfig = {
  enabled: getEnv('GEO_DETECTION_ENABLED', false) !== 'false',
  defaultCity: 'MOW',    // Москва по умолчанию
  defaultCountry: 'RU',
};
```

**Файл `index.ts`:**

```typescript
// cms/src/integrations/travelpayouts/index.ts

export * from './types';
export * from './config';

// Core exports (будут добавлены в следующих задачах)
// export { cacheManager } from './core/cache-manager';
// export { rateLimiter } from './core/rate-limiter';
// export { HttpClient } from './core/http-client';
// export { providerRegistry } from './core/provider-registry';
```

**✅ Критерии завершения:**
- [ ] Все файлы созданы в `cms/src/integrations/travelpayouts/`
- [ ] `cd cms && pnpm run lint` — без ошибок
- [ ] TypeScript компилируется

---

### Задача CORE-2: HTTP Client с retry логикой

**🔗 Зависимости:** CORE-1

**📁 Создать файл:** `cms/src/integrations/travelpayouts/core/http-client.ts`

**📋 Требования:**

1. Использовать **нативный `fetch`** (Node.js 18+)
2. Exponential backoff: 1s → 2s → 4s
3. Timeout через AbortController
4. Логирование запросов (console.log, заменим позже)
5. Автоматическое добавление token в query params
6. **GZIP сжатие:** Всегда отправлять `Accept-Encoding: gzip, deflate`
7. Аутентификация через заголовок `X-Access-Token`

```typescript
// cms/src/integrations/travelpayouts/core/http-client.ts

import type { ProviderConfig } from '../types';

export interface RequestOptions {
  method?: 'GET' | 'POST';
  params?: Record<string, string | number | boolean | undefined>;
  headers?: Record<string, string>;
  body?: unknown;
  timeout?: number;
  retries?: number;
}

export interface HttpResponse<T> {
  ok: boolean;
  status: number;
  statusText: string;
  data: T;
  headers: Headers;
  duration: number;
  rateLimitInfo?: {
    limit: number;
    remaining: number;
    resetIn: number;
  };
}

export class HttpClient {
  private config: ProviderConfig;

  constructor(config: ProviderConfig) {
    this.config = config;
  }

  /**
   * Выполнить HTTP запрос с retry и timeout
   */
  async request<T>(endpoint: string, options: RequestOptions = {}): Promise<HttpResponse<T>> {
    const startTime = Date.now();
    const timeout = options.timeout ?? this.config.timeout ?? 10000;
    const retries = options.retries ?? this.config.retries ?? 3;

    // Построить URL с query params
    const url = this.buildUrl(endpoint, options.params);
    
    // Логирование
    console.log(`[${this.config.name}] → ${options.method || 'GET'} ${url}`);

    // Выполнить с retry
    const response = await this.fetchWithRetry(url, {
      method: options.method || 'GET',
      headers: {
        // ВАЖНО: GZIP сжатие для экономии трафика
        'Accept-Encoding': 'gzip, deflate',
        'Accept': 'application/json',
        // Аутентификация через заголовок (рекомендуется)
        'X-Access-Token': this.config.token,
        ...options.headers,
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    }, retries, 1000, timeout);

    const duration = Date.now() - startTime;
    const data = await response.json() as T;

    // Извлечь информацию о rate limits
    const rateLimitInfo = this.extractRateLimitInfo(response.headers);

    console.log(`[${this.config.name}] ← ${response.status} (${duration}ms)${rateLimitInfo ? ` [remaining: ${rateLimitInfo.remaining}/${rateLimitInfo.limit}]` : ''}`);

    return {
      ok: response.ok,
      status: response.status,
      statusText: response.statusText,
      data,
      headers: response.headers,
      duration,
      rateLimitInfo,
    };
  }

  /**
   * Извлечь информацию о rate limits из заголовков ответа
   */
  private extractRateLimitInfo(headers: Headers): HttpResponse<unknown>['rateLimitInfo'] {
    const limit = headers.get('X-Rate-Limit');
    const remaining = headers.get('X-Rate-Limit-Remaining');
    const resetIn = headers.get('X-Rate-Limit-Reset');

    if (limit && remaining && resetIn) {
      return {
        limit: parseInt(limit, 10),
        remaining: parseInt(remaining, 10),
        resetIn: parseInt(resetIn, 10),
      };
    }
    return undefined;
  }

  private buildUrl(endpoint: string, params?: Record<string, string | number | boolean | undefined>): string {
    const url = new URL(endpoint, this.config.baseUrl);
    
    // Token можно передать и в query (как fallback)
    // url.searchParams.set('token', this.config.token);
    
    // Добавить marker если есть
    if (this.config.marker) {
      url.searchParams.set('marker', this.config.marker);
    }

    // Добавить остальные params
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) {
          url.searchParams.set(key, String(value));
        }
      }
    }

    return url.toString();
  }

  private async fetchWithRetry(
    url: string,
    init: RequestInit,
    retriesLeft: number,
    delay: number,
    timeout: number
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Retry на 5xx ошибки
      if (response.status >= 500 && retriesLeft > 0) {
        console.log(`[${this.config.name}] Retry in ${delay}ms (${retriesLeft} left)`);
        await this.sleep(delay);
        return this.fetchWithRetry(url, init, retriesLeft - 1, delay * 2, timeout);
      }

      return response;
    } catch (error) {
      clearTimeout(timeoutId);

      if (retriesLeft > 0 && !(error instanceof DOMException && error.name === 'AbortError')) {
        console.log(`[${this.config.name}] Error, retry in ${delay}ms (${retriesLeft} left)`);
        await this.sleep(delay);
        return this.fetchWithRetry(url, init, retriesLeft - 1, delay * 2, timeout);
      }

      throw error;
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
```

**✅ Критерии завершения:**
- [ ] `HttpClient` класс экспортируется
- [ ] Retry работает с exponential backoff (1s, 2s, 4s)
- [ ] Timeout прерывает запрос через AbortController
- [ ] Добавить экспорт в `index.ts`
- [ ] `pnpm run lint` — без ошибок

---

### Задача CORE-3: Rate Limiter (Token Bucket)

**🔗 Зависимости:** CORE-1

**📁 Создать файл:** `cms/src/integrations/travelpayouts/core/rate-limiter.ts`

**📋 Требования:**

```typescript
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
   * @returns true если токен получен, false если лимит превышен
   */
  acquire(name: string): boolean {
    const config = this.configs.get(name);
    const bucket = this.buckets.get(name);
    
    if (!config || !bucket) {
      // Провайдер не зарегистрирован — пропускаем
      return true;
    }

    this.refill(name);

    if (bucket.tokens > 0) {
      bucket.tokens -= 1;
      return true;
    }

    return false;
  }

  /**
   * Получить время ожидания до следующего токена (мс)
   */
  getWaitTime(name: string): number {
    const config = this.configs.get(name);
    const bucket = this.buckets.get(name);

    if (!config || !bucket || bucket.tokens > 0) {
      return 0;
    }

    const elapsed = Date.now() - bucket.lastRefill;
    const tokensToAdd = Math.floor(elapsed / config.windowMs * config.maxTokens);
    
    if (tokensToAdd > 0) {
      return 0;
    }

    // Время до следующего токена
    const msPerToken = config.windowMs / config.maxTokens;
    return Math.ceil(msPerToken - (elapsed % msPerToken));
  }

  /**
   * Получить статус лимита
   */
  getStatus(name: string): RateLimitStatus {
    const config = this.configs.get(name);
    const bucket = this.buckets.get(name);

    if (!config || !bucket) {
      return {
        remaining: Infinity,
        total: Infinity,
        resetAt: new Date(),
        isLimited: false,
      };
    }

    this.refill(name);

    return {
      remaining: bucket.tokens,
      total: config.maxTokens,
      resetAt: new Date(bucket.lastRefill + config.windowMs),
      isLimited: bucket.tokens === 0,
    };
  }

  private refill(name: string): void {
    const config = this.configs.get(name);
    const bucket = this.buckets.get(name);

    if (!config || !bucket) return;

    const now = Date.now();
    const elapsed = now - bucket.lastRefill;
    const tokensToAdd = Math.floor(elapsed / config.windowMs * config.maxTokens);

    if (tokensToAdd > 0) {
      bucket.tokens = Math.min(config.maxTokens, bucket.tokens + tokensToAdd);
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
```

**✅ Критерии завершения:**
- [ ] Token bucket алгоритм реализован
- [ ] Лимиты для `aviasales` и `tutu` зарегистрированы
- [ ] `getWaitTime()` возвращает корректное время
- [ ] Добавить экспорт в `index.ts`
- [ ] `pnpm run lint` — без ошибок

---

### Задача CORE-4: Cache Manager (L1 Memory + L2 MongoDB)

**🔗 Зависимости:** CORE-1

**📁 Создать файлы:**
```
cms/src/integrations/travelpayouts/core/cache-manager.ts
cms/src/collections/TravelpayoutsCache/config.ts
```

**📋 Требования:**

**Payload коллекция для L2:**

```typescript
// cms/src/collections/TravelpayoutsCache/config.ts

import type { CollectionConfig } from 'payload';

export const TravelpayoutsCache: CollectionConfig = {
  slug: 'travelpayouts-cache',
  admin: {
    hidden: true, // Скрыть из админ-панели
    group: 'System',
  },
  access: {
    read: () => false,
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    {
      name: 'key',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'value',
      type: 'json',
      required: true,
    },
    {
      name: 'provider',
      type: 'text',
      required: true,
      index: true,
    },
    {
      name: 'expiresAt',
      type: 'date',
      required: true,
      index: true,
    },
  ],
  timestamps: true,
};

export default TravelpayoutsCache;
```

**Cache Manager:**

```typescript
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

  /**
   * Инициализировать с Payload instance
   * Вызывать при старте приложения
   */
  init(payload: Payload): void {
    this.payload = payload;
  }

  /**
   * Получить из кеша
   */
  async get<T>(key: string): Promise<CachedResponse<T> | null> {
    if (!cacheConfig.enabled) return null;

    // L1: Memory
    const l1Entry = this.l1.get(key) as L1Entry<T> | undefined;
    if (l1Entry) {
      const isExpired = l1Entry.expiresAt < new Date();
      if (!isExpired) {
        return {
          data: l1Entry.data,
          fromCache: true,
          cachedAt: l1Entry.cachedAt,
          expiresAt: l1Entry.expiresAt,
          isStale: false,
        };
      }
      // Удалить просроченную запись
      this.l1.delete(key);
    }

    // L2: MongoDB
    if (this.payload) {
      try {
        const result = await this.payload.find({
          collection: 'travelpayouts-cache',
          where: {
            key: { equals: key },
            expiresAt: { greater_than: new Date().toISOString() },
          },
          limit: 1,
        });

        if (result.docs.length > 0) {
          const doc = result.docs[0];
          const data = doc.value as T;
          const cachedAt = new Date(doc.createdAt);
          const expiresAt = new Date(doc.expiresAt);

          // Записать в L1
          this.setL1(key, data, expiresAt);

          return {
            data,
            fromCache: true,
            cachedAt,
            expiresAt,
            isStale: false,
          };
        }
      } catch (error) {
        console.error('[CacheManager] L2 get error:', error);
      }
    }

    return null;
  }

  /**
   * Получить stale данные (для fallback при ошибках)
   */
  async getStale<T>(key: string): Promise<CachedResponse<T> | null> {
    if (!this.payload) return null;

    try {
      const result = await this.payload.find({
        collection: 'travelpayouts-cache',
        where: { key: { equals: key } },
        limit: 1,
        sort: '-createdAt',
      });

      if (result.docs.length > 0) {
        const doc = result.docs[0];
        return {
          data: doc.value as T,
          fromCache: true,
          cachedAt: new Date(doc.createdAt),
          expiresAt: new Date(doc.expiresAt),
          isStale: true,
        };
      }
    } catch (error) {
      console.error('[CacheManager] getStale error:', error);
    }

    return null;
  }

  /**
   * Записать в кеш
   */
  async set<T>(key: string, value: T, options: CacheOptions): Promise<void> {
    if (!cacheConfig.enabled) return;

    const now = new Date();
    const expiresAt = new Date(now.getTime() + options.ttl * 1000);

    // L1: Memory
    this.setL1(key, value, expiresAt);

    // L2: MongoDB
    if (this.payload) {
      try {
        // Upsert
        const existing = await this.payload.find({
          collection: 'travelpayouts-cache',
          where: { key: { equals: key } },
          limit: 1,
        });

        if (existing.docs.length > 0) {
          await this.payload.update({
            collection: 'travelpayouts-cache',
            id: existing.docs[0].id,
            data: {
              value,
              expiresAt: expiresAt.toISOString(),
            },
          });
        } else {
          await this.payload.create({
            collection: 'travelpayouts-cache',
            data: {
              key,
              value,
              provider: key.split(':')[0], // Извлечь провайдер из ключа
              expiresAt: expiresAt.toISOString(),
            },
          });
        }
      } catch (error) {
        console.error('[CacheManager] L2 set error:', error);
      }
    }
  }

  /**
   * Инвалидировать кеш по паттерну
   */
  async invalidate(pattern: string): Promise<number> {
    let count = 0;

    // L1
    for (const key of this.l1.keys()) {
      if (key.includes(pattern)) {
        this.l1.delete(key);
        count++;
      }
    }

    // L2
    if (this.payload) {
      try {
        const result = await this.payload.delete({
          collection: 'travelpayouts-cache',
          where: {
            key: { contains: pattern },
          },
        });
        count += result.docs?.length || 0;
      } catch (error) {
        console.error('[CacheManager] invalidate error:', error);
      }
    }

    return count;
  }

  /**
   * Генерировать ключ кеша
   */
  generateKey(provider: string, endpoint: string, params: Record<string, unknown>): string {
    const sortedParams = Object.keys(params)
      .filter(k => params[k] !== undefined)
      .sort()
      .map(k => `${k}=${JSON.stringify(params[k])}`)
      .join('&');
    
    return `${provider}:${endpoint}:${sortedParams}`;
  }

  private setL1<T>(key: string, data: T, expiresAt: Date): void {
    // LRU eviction если превышен лимит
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
   * Очистить весь L1 кеш
   */
  clearL1(): void {
    this.l1.clear();
  }

  /**
   * Статистика кеша
   */
  getStats(): { l1Size: number; maxL1Size: number } {
    return {
      l1Size: this.l1.size,
      maxL1Size: cacheConfig.maxL1Size,
    };
  }
}

// Синглтон
export const cacheManager = new CacheManager();
```

**✅ Критерии завершения:**
- [ ] Коллекция `TravelpayoutsCache` создана
- [ ] Добавить коллекцию в `cms/src/payload.config.ts` → `collections`
- [ ] L1 + L2 кеширование работает
- [ ] `generateKey()` создаёт детерминированные ключи
- [ ] Выполнить `pnpm generate:types`
- [ ] Добавить экспорт в `index.ts`
- [ ] `pnpm run lint` — без ошибок

---

### Задача CORE-5: Base Provider (абстрактный класс)

**🔗 Зависимости:** CORE-2, CORE-3, CORE-4

**📁 Создать файл:** `cms/src/integrations/travelpayouts/providers/base-provider.ts`

**📋 Требования:**

```typescript
// cms/src/integrations/travelpayouts/providers/base-provider.ts

import { HttpClient } from '../core/http-client';
import { cacheManager } from '../core/cache-manager';
import { rateLimiter } from '../core/rate-limiter';
import type { 
  ProviderConfig, 
  ApiResponse, 
  CacheTTLKey, 
  CACHE_TTL,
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
   * Имя провайдера (для кеша и rate limiter)
   */
  abstract get name(): string;

  /**
   * Выполнить запрос с кешированием и rate limiting
   */
  protected async cachedRequest<TRaw, TResult>(
    endpoint: string,
    params: Record<string, unknown>,
    cacheKey: CacheTTLKey,
    transform: (raw: TRaw) => TResult
  ): Promise<ApiResponse<TResult>> {
    const requestId = `${this.name}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const startTime = Date.now();

    // Генерируем ключ кеша
    const key = cacheManager.generateKey(this.name, endpoint, params);
    const ttl = CACHE_TTL[cacheKey];

    // 1. Проверяем кеш
    const cached = await cacheManager.get<TResult>(key);
    if (cached) {
      return {
        success: true,
        data: cached.data,
        meta: {
          requestId,
          duration: Date.now() - startTime,
          fromCache: true,
          provider: this.name,
        },
      };
    }

    // 2. Проверяем rate limit
    if (!rateLimiter.acquire(this.name)) {
      const waitTime = rateLimiter.getWaitTime(this.name);
      
      // Пробуем вернуть stale данные
      const stale = await cacheManager.getStale<TResult>(key);
      if (stale) {
        return {
          success: true,
          data: stale.data,
          meta: {
            requestId,
            duration: Date.now() - startTime,
            fromCache: true,
            provider: this.name,
          },
        };
      }

      return {
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message: `Rate limit exceeded. Retry after ${waitTime}ms`,
        },
        meta: {
          requestId,
          duration: Date.now() - startTime,
          fromCache: false,
          provider: this.name,
        },
      };
    }

    // 3. Выполняем запрос к API
    try {
      const response = await this.http.request<TRaw>(endpoint, {
        params: params as Record<string, string | number | boolean | undefined>,
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status} ${response.statusText}`);
      }

      // 4. Трансформируем данные
      const data = transform(response.data);

      // 5. Сохраняем в кеш
      await cacheManager.set(key, data, { key, ttl });

      return {
        success: true,
        data,
        meta: {
          requestId,
          duration: Date.now() - startTime,
          fromCache: false,
          provider: this.name,
        },
      };
    } catch (error) {
      // Fallback на stale данные
      const stale = await cacheManager.getStale<TResult>(key);
      if (stale) {
        console.warn(`[${this.name}] Using stale data for ${key}`);
        return {
          success: true,
          data: stale.data,
          meta: {
            requestId,
            duration: Date.now() - startTime,
            fromCache: true,
            provider: this.name,
          },
        };
      }

      return {
        success: false,
        error: {
          code: 'REQUEST_FAILED',
          message: error instanceof Error ? error.message : 'Unknown error',
        },
        meta: {
          requestId,
          duration: Date.now() - startTime,
          fromCache: false,
          provider: this.name,
        },
      };
    }
  }

  /**
   * Получить геолокацию посетителя из заголовков запроса
   */
  protected getVisitorGeo(headers: Headers): VisitorGeo {
    return {
      ip: headers.get('x-forwarded-for')?.split(',')[0] || 
          headers.get('x-real-ip') || 
          'unknown',
      country: headers.get('cf-ipcountry') || undefined,
      city: headers.get('cf-ipcity') || undefined,
    };
  }
}
```

**✅ Критерии завершения:**
- [ ] `BaseProvider` абстрактный класс реализован
- [ ] `cachedRequest` объединяет кеш + rate limit + http
- [ ] `getVisitorGeo` извлекает гео из заголовков
- [ ] Добавить экспорт в `index.ts`
- [ ] `pnpm run lint` — без ошибок

---

### Задача CORE-6: Provider Registry

**🔗 Зависимости:** CORE-5

**📁 Создать файл:** `cms/src/integrations/travelpayouts/core/provider-registry.ts`

**📋 Требования:**

```typescript
// cms/src/integrations/travelpayouts/core/provider-registry.ts

import type { BaseProvider } from '../providers/base-provider';

class ProviderRegistry {
  private providers: Map<string, BaseProvider> = new Map();

  /**
   * Зарегистрировать провайдер
   */
  register(provider: BaseProvider): void {
    if (this.providers.has(provider.name)) {
      console.warn(`[ProviderRegistry] Provider "${provider.name}" already registered, overwriting`);
    }
    this.providers.set(provider.name, provider);
    console.log(`[ProviderRegistry] Registered provider: ${provider.name}`);
  }

  /**
   * Получить провайдер по имени
   */
  get<T extends BaseProvider>(name: string): T {
    const provider = this.providers.get(name);
    if (!provider) {
      throw new Error(`Provider "${name}" not registered`);
    }
    return provider as T;
  }

  /**
   * Проверить существование провайдера
   */
  has(name: string): boolean {
    return this.providers.has(name);
  }

  /**
   * Список зарегистрированных провайдеров
   */
  list(): string[] {
    return Array.from(this.providers.keys());
  }

  /**
   * Удалить провайдер
   */
  unregister(name: string): boolean {
    return this.providers.delete(name);
  }
}

export const providerRegistry = new ProviderRegistry();
```

**✅ Критерии завершения:**
- [ ] Registry работает
- [ ] Добавить экспорт в `index.ts`
- [ ] `pnpm run lint` — без ошибок

---

### Задача CORE-7: Geo утилита

**🔗 Зависимости:** CORE-1

**📁 Создать файл:** `cms/src/integrations/travelpayouts/utils/geo.ts`

**📋 Требования:**

```typescript
// cms/src/integrations/travelpayouts/utils/geo.ts

import { geoConfig } from '../config';
import type { VisitorGeo } from '../types';

/**
 * Маппинг страна → главный город (IATA)
 */
const COUNTRY_TO_CITY: Record<string, string> = {
  RU: 'MOW', // Москва
  KZ: 'ALA', // Алматы
  BY: 'MSQ', // Минск
  UA: 'IEV', // Киев
  UZ: 'TAS', // Ташкент
  AZ: 'GYD', // Баку
  GE: 'TBS', // Тбилиси
  AM: 'EVN', // Ереван
  KG: 'FRU', // Бишкек
  TJ: 'DYU', // Душанбе
  MD: 'KIV', // Кишинёв
  TM: 'ASB', // Ашхабад
};

/**
 * Получить IATA код города по геолокации
 */
export function getCityFromGeo(geo: VisitorGeo): string {
  // Если город известен — возвращаем его
  if (geo.city) {
    return geo.city.toUpperCase();
  }

  // Иначе по стране
  if (geo.country && COUNTRY_TO_CITY[geo.country.toUpperCase()]) {
    return COUNTRY_TO_CITY[geo.country.toUpperCase()];
  }

  // Default
  return geoConfig.defaultCity;
}

/**
 * Получить код страны из геолокации
 */
export function getCountryFromGeo(geo: VisitorGeo): string {
  return geo.country?.toUpperCase() || geoConfig.defaultCountry;
}

/**
 * Извлечь геоданные из HTTP заголовков (Cloudflare, nginx)
 */
export function parseGeoHeaders(headers: Headers): VisitorGeo {
  return {
    ip: headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
        headers.get('x-real-ip') ||
        'unknown',
    country: headers.get('cf-ipcountry') || 
             headers.get('x-geo-country') || 
             undefined,
    city: headers.get('cf-ipcity') || 
          headers.get('x-geo-city') || 
          undefined,
    region: headers.get('cf-region') || undefined,
    timezone: headers.get('cf-timezone') || undefined,
  };
}
```

**✅ Критерии завершения:**
- [ ] Маппинг стран на города заполнен
- [ ] `parseGeoHeaders` поддерживает Cloudflare заголовки
- [ ] Добавить экспорт в `index.ts`
- [ ] `pnpm run lint` — без ошибок

---

### Задача CORE-8: Обновить главный экспорт

**🔗 Зависимости:** CORE-1 — CORE-7

**📁 Изменить файл:** `cms/src/integrations/travelpayouts/index.ts`

**📋 Требования:**

```typescript
// cms/src/integrations/travelpayouts/index.ts

// Types
export * from './types';
export * from './config';

// Core
export { HttpClient } from './core/http-client';
export { cacheManager, CacheManager } from './core/cache-manager';
export { rateLimiter, RateLimiter } from './core/rate-limiter';
export { providerRegistry } from './core/provider-registry';

// Base
export { BaseProvider } from './providers/base-provider';

// Utils
export { getCityFromGeo, getCountryFromGeo, parseGeoHeaders } from './utils/geo';
```

**✅ Критерии завершения:**
- [ ] Все модули экспортируются
- [ ] `pnpm run lint && pnpm run build` — без ошибок

---

### Задача CORE-9: Интегрировать с Payload

**🔗 Зависимости:** CORE-4, CORE-8

**📁 Изменить файлы:**
- `cms/src/payload.config.ts` — добавить коллекцию
- `cms/src/app/(payload)/layout.tsx` или entry point — инициализировать cacheManager

**📋 Требования:**

1. Добавить `TravelpayoutsCache` в коллекции Payload
2. Инициализировать `cacheManager.init(payload)` при старте

**Изменения в `payload.config.ts`:**

```typescript
// Добавить импорт
import { TravelpayoutsCache } from './collections/TravelpayoutsCache/config';

// Добавить в массив collections
collections: [
  // ... существующие коллекции
  TravelpayoutsCache,
],
```

**✅ Критерии завершения:**
- [ ] Коллекция добавлена в конфиг
- [ ] `pnpm generate:types` — успешно
- [ ] `pnpm dev` — сервер стартует без ошибок

---

### Задача CORE-10: Написать тесты для Core модулей

**🔗 Зависимости:** CORE-8

**📁 Создать файлы:**
```
cms/tests/unit/travelpayouts/http-client.spec.ts
cms/tests/unit/travelpayouts/rate-limiter.spec.ts
cms/tests/unit/travelpayouts/cache-manager.spec.ts
```

**📋 Требования:**

```typescript
// cms/tests/unit/travelpayouts/rate-limiter.spec.ts

import { describe, it, expect, beforeEach } from 'vitest';
import { RateLimiter } from '@/integrations/travelpayouts/core/rate-limiter';

describe('RateLimiter', () => {
  let limiter: RateLimiter;

  beforeEach(() => {
    limiter = new RateLimiter();
    limiter.register('test', { maxTokens: 3, windowMs: 1000 });
  });

  it('should allow requests within limit', () => {
    expect(limiter.acquire('test')).toBe(true);
    expect(limiter.acquire('test')).toBe(true);
    expect(limiter.acquire('test')).toBe(true);
  });

  it('should block requests over limit', () => {
    limiter.acquire('test');
    limiter.acquire('test');
    limiter.acquire('test');
    expect(limiter.acquire('test')).toBe(false);
  });

  it('should return correct status', () => {
    limiter.acquire('test');
    const status = limiter.getStatus('test');
    expect(status.remaining).toBe(2);
    expect(status.total).toBe(3);
    expect(status.isLimited).toBe(false);
  });

  it('should return wait time when limited', () => {
    limiter.acquire('test');
    limiter.acquire('test');
    limiter.acquire('test');
    expect(limiter.getWaitTime('test')).toBeGreaterThan(0);
  });
});
```

**✅ Критерии завершения:**
- [ ] Тесты для RateLimiter написаны и проходят
- [ ] Тесты для CacheManager (L1) написаны и проходят
- [ ] `pnpm test` — все тесты проходят

---

## 5. Переменные окружения

Добавить в `cms/.env.example`:

```env
# Travelpayouts Integration
TRAVELPAYOUTS_TOKEN=
TRAVELPAYOUTS_MARKER=
TRAVELPAYOUTS_BASE_URL=https://api.travelpayouts.com

# Tutu.ru (Railways)
TUTU_BASE_URL=https://suggest.travelpayouts.com

# Cache
CACHE_ENABLED=true
CACHE_DEFAULT_TTL=3600
REDIS_URL=

# Geo Detection
GEO_DETECTION_ENABLED=true
```

---

## 6. Порядок выполнения задач

```
CORE-1 (типы, конфиг)
    │
    ├── CORE-2 (HTTP client)
    ├── CORE-3 (Rate limiter)  
    └── CORE-4 (Cache manager + коллекция)
              │
              ▼
         CORE-5 (Base provider)
              │
              ▼
         CORE-6 (Registry)
              │
              ├── CORE-7 (Geo utils)
              │
              ▼
         CORE-8 (Экспорты)
              │
              ▼
         CORE-9 (Интеграция с Payload)
              │
              ▼
         CORE-10 (Тесты)
```

---

## 7. Чеклист для супервизора

### Перед началом
- [ ] Получить API токен Travelpayouts
- [ ] Настроить `.env` в cms/

### После каждой задачи
- [ ] `pnpm run lint` проходит
- [ ] Тесты проходят (если есть)
- [ ] Code review

### После завершения Core
- [ ] Все 10 задач выполнены
- [ ] Тесты покрывают основную логику
- [ ] Документация актуальна
- [ ] Готово к реализации провайдеров (Aviasales, Tutu)
