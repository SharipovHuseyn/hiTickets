# Travelpayouts Integration — Legacy Plan

> ⚠️ **УСТАРЕВШИЙ ДОКУМЕНТ**
>
> Этот документ был заменён модульной структурой документации.
> 
> **Актуальная документация:** [`docs/travelpayouts/README.md`](docs/travelpayouts/README.md)

---

## 📁 Новая структура

Документация разбита на отдельные файлы:

| Файл | Описание |
|------|----------|
| [docs/travelpayouts/README.md](docs/travelpayouts/README.md) | Индекс и обзор |
| [docs/travelpayouts/01-CORE-INFRASTRUCTURE.md](docs/travelpayouts/01-CORE-INFRASTRUCTURE.md) | Базовая инфраструктура (10 задач) |
| [docs/travelpayouts/02-AVIASALES-FLIGHTS.md](docs/travelpayouts/02-AVIASALES-FLIGHTS.md) | Авиабилеты (11 задач) |
| [docs/travelpayouts/03-TUTU-RAILWAYS.md](docs/travelpayouts/03-TUTU-RAILWAYS.md) | ЖД билеты (11 задач) |
| [docs/travelpayouts/archive/HOTELLOOK_INTEGRATION.md](docs/travelpayouts/archive/HOTELLOOK_INTEGRATION.md) | Отели (отложено) |

---

## Краткий обзор (справочно)

**Версия архитектуры:** A1  
**Всего задач:** 32 (CORE: 10, AVIA: 11, RAIL: 11)  
**Оценка времени:** 13-16 дней

### Модули

- ✈️ **Aviasales** — авиабилеты, цены, направления
- 🚂 **Tutu/ЖД** — железнодорожные билеты, расписание
- 🏨 **Hotellook** — *отложено*

### Архитектура

| Компонент | Технология |
|------------|----------|
| Кеширование | Обязательно — лимиты API Travelpayouts |
| Отказоустойчивость | Fallback на кешированные данные при недоступности API |
| Масштабируемость | Модульная архитектура для добавления новых провайдеров |
| Типизация | TypeScript для всех модулей |

---

## 2. Архитектура модуля (A1)

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Frontend (SvelteKit)                         │
│  /flights  /hotels  /railways                                        │
└──────────────────────────┬──────────────────────────────────────────┘
                           │ REST/GraphQL
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      CMS/Backend (Payload CMS)                       │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │              Travelpayouts Integration Module                │    │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │    │
│  │  │   Aviasales  │  │   Hotellook  │  │   Railways   │       │    │
│  │  │   Provider   │  │   Provider   │  │   Provider   │       │    │
│  │  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘       │    │
│  │         └─────────────────┼─────────────────┘               │    │
│  │                           ▼                                  │    │
│  │              ┌─────────────────────────┐                    │    │
│  │              │    Provider Registry    │                    │    │
│  │              │   (абстракция API)      │                    │    │
│  │              └────────────┬────────────┘                    │    │
│  │                           ▼                                  │    │
│  │              ┌─────────────────────────┐                    │    │
│  │              │     Cache Manager       │                    │    │
│  │              │  (Redis / MongoDB TTL)  │                    │    │
│  │              └────────────┬────────────┘                    │    │
│  │                           ▼                                  │    │
│  │              ┌─────────────────────────┐                    │    │
│  │              │    HTTP Client Layer    │                    │    │
│  │              │  (axios/fetch + retry)  │                    │    │
│  │              └─────────────────────────┘                    │    │
│  └─────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      External APIs                                   │
│  api.travelpayouts.com  |  engine.hotellook.com  |  api.tutu.ru     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 3. Структура файлов

```
cms/src/
├── integrations/
│   └── travelpayouts/
│       ├── index.ts                    # Главный экспорт модуля
│       ├── types.ts                    # Общие типы
│       ├── config.ts                   # Конфигурация API ключей и эндпоинтов
│       │
│       ├── core/
│       │   ├── http-client.ts          # HTTP клиент с retry логикой
│       │   ├── cache-manager.ts        # Менеджер кеширования
│       │   ├── rate-limiter.ts         # Контроль лимитов запросов
│       │   └── provider-registry.ts    # Реестр провайдеров
│       │
│       ├── providers/
│       │   ├── base-provider.ts        # Абстрактный базовый провайдер
│       │   ├── aviasales/
│       │   │   ├── index.ts
│       │   │   ├── types.ts
│       │   │   ├── endpoints.ts        # Определения эндпоинтов
│       │   │   └── transformers.ts     # Преобразование ответов API
│       │   ├── hotellook/
│       │   │   ├── index.ts
│       │   │   ├── types.ts
│       │   │   ├── endpoints.ts
│       │   │   └── transformers.ts
│       │   └── railways/
│       │       ├── index.ts
│       │       ├── types.ts
│       │       ├── endpoints.ts
│       │       └── transformers.ts
│       │
│       ├── cache/
│       │   ├── strategies/
│       │   │   ├── redis-strategy.ts   # Redis кеширование
│       │   │   └── mongodb-strategy.ts # MongoDB TTL кеширование
│       │   └── keys.ts                 # Генерация ключей кеша
│       │
│       └── utils/
│           ├── logger.ts               # Логирование запросов
│           └── error-handler.ts        # Обработка ошибок API
│
├── collections/
│   └── TravelpayoutsCache/             # Payload коллекция для кеша (опционально)
│       └── config.ts
│
└── app/
    └── api/
        └── travelpayouts/
            ├── flights/
            │   └── route.ts            # GET /api/travelpayouts/flights
            ├── hotels/
            │   └── route.ts            # GET /api/travelpayouts/hotels
            └── railways/
                └── route.ts            # GET /api/travelpayouts/railways
```

---

## 4. Стратегия кеширования

### 4.1 Уровни кеша

| Уровень | Хранилище | TTL | Назначение |
|---------|-----------|-----|------------|
| L1 | In-memory (Map) | 5 мин | Горячие данные, частые запросы |
| L2 | Redis | 1-24 ч | Основной кеш, распределенный |
| L3 | MongoDB TTL | 24-72 ч | Fallback при недоступности Redis |

### 4.2 Политики TTL по типу данных

```typescript
const CACHE_TTL = {
  // Aviasales
  'flights.prices': 60 * 60,           // 1 час — цены меняются часто
  'flights.calendar': 60 * 60 * 6,     // 6 часов — календарь цен
  'flights.directions': 60 * 60 * 24,  // 24 часа — популярные направления
  
  // Hotellook  
  'hotels.search': 60 * 30,            // 30 мин — результаты поиска
  'hotels.prices': 60 * 60,            // 1 час — цены
  'hotels.details': 60 * 60 * 12,      // 12 часов — информация об отеле
  
  // Railways
  'railways.search': 60 * 15,          // 15 мин — актуальное расписание
  'railways.prices': 60 * 30,          // 30 мин — цены
} as const;
```

### 4.3 Алгоритм получения данных

```
┌─────────────┐
│   Request   │
└──────┬──────┘
       ▼
┌──────────────────┐    hit     ┌─────────────┐
│  Check L1 Cache  │ ─────────► │   Return    │
└────────┬─────────┘            └─────────────┘
         │ miss
         ▼
┌──────────────────┐    hit     ┌─────────────┐
│  Check L2 Redis  │ ─────────► │ Update L1,  │
└────────┬─────────┘            │   Return    │
         │ miss                 └─────────────┘
         ▼
┌──────────────────┐    hit     ┌─────────────┐
│  Check L3 Mongo  │ ─────────► │ Update L1+L2│
└────────┬─────────┘            │   Return    │
         │ miss                 └─────────────┘
         ▼
┌──────────────────┐  success   ┌─────────────┐
│ Fetch from API   │ ─────────► │ Update All, │
│ (rate limited)   │            │   Return    │
└────────┬─────────┘            └─────────────┘
         │ error
         ▼
┌──────────────────┐
│  Return Stale    │ (если есть устаревшие данные)
│  or Error        │
└──────────────────┘
```

---

## 5. API Endpoints (Travelpayouts)

### 5.1 Aviasales API

| Endpoint | Метод | Описание | Rate Limit |
|----------|-------|----------|------------|
| `/v2/prices/latest` | GET | Актуальные цены | 200/мин |
| `/v2/prices/month-matrix` | GET | Календарь цен | 200/мин |
| `/v1/prices/cheap` | GET | Самые дешевые билеты | 200/мин |
| `/v1/prices/direct` | GET | Прямые рейсы | 200/мин |
| `/v1/city-directions` | GET | Популярные направления | 200/мин |

### 5.2 Hotellook API

| Endpoint | Метод | Описание | Rate Limit |
|----------|-------|----------|------------|
| `/search/start` | GET | Начать поиск | 100/мин |
| `/search/results` | GET | Результаты поиска | 100/мин |
| `/lookup` | GET | Поиск отеля по названию | 100/мин |
| `/static/hotels` | GET | Статика отелей | 50/мин |

### 5.3 Railways API (Tutu)

| Endpoint | Метод | Описание | Rate Limit |
|----------|-------|----------|------------|
| `/search` | GET | Поиск маршрутов | 60/мин |
| `/schedule` | GET | Расписание | 60/мин |

---

## 6. Пошаговый план разработки (для AI-агентов)

> Каждая задача — это отдельный промпт для AI-агента. Выполнять последовательно.

---

### ФАЗА 1: Инфраструктура

#### Задача 1.1: Создать структуру папок и базовые типы

**🔗 Зависимости:** Нет

**📁 Создать файлы:**
```
cms/src/integrations/travelpayouts/
├── index.ts
├── types.ts
└── config.ts
```

**📋 Требования:**

1. Создать директорию `cms/src/integrations/travelpayouts/`
2. Файл `types.ts` должен содержать:

```typescript
// cms/src/integrations/travelpayouts/types.ts

/**
 * Конфигурация провайдера
 */
export interface ProviderConfig {
  name: string;
  baseUrl: string;
  token: string;
  marker?: string;
  timeout?: number;
  retries?: number;
}

/**
 * Опции запроса к кешу
 */
export interface CacheOptions {
  key: string;
  ttl: number; // секунды
  staleWhileRevalidate?: boolean;
}

/**
 * Результат запроса с метаданными
 */
export interface CachedResponse<T> {
  data: T;
  fromCache: boolean;
  cachedAt?: Date;
  expiresAt?: Date;
}

/**
 * Статус rate limiter
 */
export interface RateLimitStatus {
  remaining: number;
  resetAt: Date;
  isLimited: boolean;
}

/**
 * Базовый ответ API
 */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
  meta?: {
    requestId: string;
    duration: number;
    fromCache: boolean;
  };
}

/**
 * Конфигурация TTL для разных типов данных
 */
export const CACHE_TTL = {
  // Aviasales
  'flights.prices': 60 * 60,           // 1 час
  'flights.calendar': 60 * 60 * 6,     // 6 часов
  'flights.directions': 60 * 60 * 24,  // 24 часа
  
  // Hotellook  
  'hotels.search': 60 * 30,            // 30 мин
  'hotels.prices': 60 * 60,            // 1 час
  'hotels.details': 60 * 60 * 12,      // 12 часов
  
  // Railways
  'railways.search': 60 * 15,          // 15 мин
  'railways.prices': 60 * 30,          // 30 мин
} as const;

export type CacheTTLKey = keyof typeof CACHE_TTL;
```

3. Файл `config.ts` должен содержать:

```typescript
// cms/src/integrations/travelpayouts/config.ts

import type { ProviderConfig } from './types';

/**
 * Получить конфигурацию из переменных окружения
 */
function getEnvVar(name: string, required = true): string {
  const value = process.env[name];
  if (required && !value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value || '';
}

/**
 * Конфигурация Aviasales API
 */
export const aviasalesConfig: ProviderConfig = {
  name: 'aviasales',
  baseUrl: getEnvVar('TRAVELPAYOUTS_BASE_URL', false) || 'https://api.travelpayouts.com',
  token: getEnvVar('TRAVELPAYOUTS_TOKEN'),
  marker: getEnvVar('TRAVELPAYOUTS_MARKER', false),
  timeout: 10000,
  retries: 3,
};

/**
 * Конфигурация Hotellook API
 */
export const hotellookConfig: ProviderConfig = {
  name: 'hotellook',
  baseUrl: getEnvVar('HOTELLOOK_BASE_URL', false) || 'https://engine.hotellook.com/api/v2',
  token: getEnvVar('HOTELLOOK_TOKEN', false) || getEnvVar('TRAVELPAYOUTS_TOKEN'),
  timeout: 15000,
  retries: 3,
};

/**
 * Конфигурация Railways API
 */
export const railwaysConfig: ProviderConfig = {
  name: 'railways',
  baseUrl: getEnvVar('RAILWAYS_BASE_URL', false) || '',
  token: getEnvVar('RAILWAYS_API_KEY', false) || '',
  timeout: 10000,
  retries: 2,
};

/**
 * Конфигурация кеша
 */
export const cacheConfig = {
  redisUrl: getEnvVar('REDIS_URL', false),
  enabled: getEnvVar('CACHE_ENABLED', false) !== 'false',
  defaultTtl: parseInt(getEnvVar('CACHE_DEFAULT_TTL', false) || '3600', 10),
};
```

4. Файл `index.ts` — пустой экспорт (заполнится позже):

```typescript
// cms/src/integrations/travelpayouts/index.ts

export * from './types';
export * from './config';
```

**✅ Критерии завершения:**
- [ ] Все файлы созданы
- [ ] `cd cms && pnpm run lint` проходит без ошибок
- [ ] TypeScript компилируется без ошибок

---

#### Задача 1.2: Реализовать HTTP клиент с retry логикой

**🔗 Зависимости:** Задача 1.1

**📁 Создать файл:** `cms/src/integrations/travelpayouts/core/http-client.ts`

**📋 Требования:**

1. Создать HTTP клиент на основе `fetch` (встроенный в Node.js 18+)
2. Реализовать:
   - Exponential backoff retry (3 попытки, 1s → 2s → 4s)
   - Timeout handling
   - Request/response logging (через console, позже заменим на logger)
   - Автоматическое добавление токена в headers
3. НЕ использовать axios — использовать нативный fetch

```typescript
// cms/src/integrations/travelpayouts/core/http-client.ts

import type { ProviderConfig } from '../types';

export interface HttpRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  headers?: Record<string, string>;
  body?: unknown;
  timeout?: number;
  retries?: number;
}

export interface HttpResponse<T> {
  ok: boolean;
  status: number;
  data: T;
  headers: Headers;
  duration: number;
}

export class HttpClient {
  private config: ProviderConfig;
  
  constructor(config: ProviderConfig) {
    this.config = config;
  }
  
  async request<T>(
    endpoint: string,
    options: HttpRequestOptions = {}
  ): Promise<HttpResponse<T>> {
    // Реализовать:
    // 1. Построить полный URL
    // 2. Добавить токен в query params или headers
    // 3. Создать AbortController для timeout
    // 4. Выполнить fetch с retry логикой
    // 5. Логировать request/response
    // 6. Вернуть типизированный ответ
  }
  
  private async fetchWithRetry<T>(
    url: string,
    options: RequestInit,
    retriesLeft: number,
    delay: number
  ): Promise<Response> {
    // Реализовать exponential backoff
  }
  
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
```

**✅ Критерии завершения:**
- [ ] Класс `HttpClient` экспортируется
- [ ] Retry работает с exponential backoff
- [ ] Timeout прерывает запрос
- [ ] `pnpm run lint` проходит

---

#### Задача 1.3: Реализовать Rate Limiter

**🔗 Зависимости:** Задача 1.1

**📁 Создать файл:** `cms/src/integrations/travelpayouts/core/rate-limiter.ts`

**📋 Требования:**

1. Реализовать Token Bucket алгоритм
2. Хранить состояние в памяти (Map)
3. Поддержка разных лимитов для разных провайдеров

```typescript
// cms/src/integrations/travelpayouts/core/rate-limiter.ts

export interface RateLimiterConfig {
  maxTokens: number;      // Максимум запросов
  refillRate: number;     // Токенов в секунду
  refillInterval: number; // Интервал пополнения (мс)
}

export class RateLimiter {
  private buckets: Map<string, { tokens: number; lastRefill: number }> = new Map();
  private configs: Map<string, RateLimiterConfig> = new Map();
  
  /**
   * Зарегистрировать лимит для провайдера
   */
  register(providerName: string, config: RateLimiterConfig): void {
    // Реализовать
  }
  
  /**
   * Проверить можно ли выполнить запрос
   * Возвращает true если можно, false если нужно подождать
   */
  async acquire(providerName: string): Promise<boolean> {
    // Реализовать:
    // 1. Получить bucket для провайдера
    // 2. Пополнить токены если прошло время
    // 3. Если токены есть — забрать один и вернуть true
    // 4. Если нет — вернуть false
  }
  
  /**
   * Получить время до следующего доступного токена (мс)
   */
  getWaitTime(providerName: string): number {
    // Реализовать
  }
  
  /**
   * Получить текущий статус
   */
  getStatus(providerName: string): RateLimitStatus {
    // Реализовать
  }
}

// Синглтон для глобального использования
export const rateLimiter = new RateLimiter();

// Предустановленные лимиты Travelpayouts
rateLimiter.register('aviasales', {
  maxTokens: 200,
  refillRate: 200 / 60, // 200 запросов в минуту
  refillInterval: 1000,
});

rateLimiter.register('hotellook', {
  maxTokens: 100,
  refillRate: 100 / 60,
  refillInterval: 1000,
});

rateLimiter.register('railways', {
  maxTokens: 60,
  refillRate: 1, // 60 запросов в минуту
  refillInterval: 1000,
});
```

**✅ Критерии завершения:**
- [ ] Token bucket работает корректно
- [ ] Лимиты для всех провайдеров зарегистрированы
- [ ] `pnpm run lint` проходит

---

#### Задача 1.4: Реализовать Cache Manager с MongoDB

**🔗 Зависимости:** Задача 1.1

**📁 Создать файлы:**
```
cms/src/integrations/travelpayouts/core/cache-manager.ts
cms/src/collections/TravelpayoutsCache/config.ts
```

**📋 Требования:**

1. Использовать MongoDB TTL индекс для автоматического удаления
2. Создать Payload коллекцию `travelpayouts-cache`
3. Реализовать get/set/invalidate методы
4. In-memory L1 кеш через Map с ограничением размера

**Payload коллекция:**

```typescript
// cms/src/collections/TravelpayoutsCache/config.ts

import type { CollectionConfig } from 'payload';

export const TravelpayoutsCache: CollectionConfig = {
  slug: 'travelpayouts-cache',
  admin: {
    hidden: true, // Скрыть из админки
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
      // MongoDB TTL index будет создан отдельно
    },
  ],
  timestamps: true,
};
```

**Cache Manager:**

```typescript
// cms/src/integrations/travelpayouts/core/cache-manager.ts

import type { Payload } from 'payload';
import type { CacheOptions, CachedResponse } from '../types';

interface CacheEntry<T> {
  data: T;
  expiresAt: Date;
  cachedAt: Date;
}

export class CacheManager {
  private l1Cache: Map<string, CacheEntry<unknown>> = new Map();
  private readonly maxL1Size = 1000;
  private payload: Payload | null = null;
  
  /**
   * Инициализировать с Payload instance
   */
  init(payload: Payload): void {
    this.payload = payload;
  }
  
  /**
   * Получить значение из кеша
   */
  async get<T>(key: string): Promise<CachedResponse<T> | null> {
    // 1. Проверить L1 (memory)
    // 2. Если miss — проверить L2 (MongoDB)
    // 3. Если найдено в L2 — записать в L1
    // 4. Вернуть данные или null
  }
  
  /**
   * Записать значение в кеш
   */
  async set<T>(
    key: string,
    value: T,
    options: CacheOptions
  ): Promise<void> {
    // 1. Записать в L1 (с проверкой размера)
    // 2. Записать в L2 (MongoDB)
  }
  
  /**
   * Инвалидировать ключ или паттерн
   */
  async invalidate(pattern: string): Promise<number> {
    // Удалить из L1 и L2 по паттерну
  }
  
  /**
   * Генерировать ключ кеша
   */
  generateKey(provider: string, endpoint: string, params: Record<string, unknown>): string {
    const sortedParams = Object.keys(params)
      .sort()
      .map(k => `${k}=${JSON.stringify(params[k])}`)
      .join('&');
    return `${provider}:${endpoint}:${sortedParams}`;
  }
  
  private evictL1IfNeeded(): void {
    // LRU eviction если превышен maxL1Size
  }
}

export const cacheManager = new CacheManager();
```

**✅ Критерии завершения:**
- [ ] Коллекция `TravelpayoutsCache` создана и добавлена в `payload.config.ts`
- [ ] CacheManager работает с L1 + L2
- [ ] `pnpm generate:types` выполняется успешно
- [ ] `pnpm run lint` проходит

---

#### Задача 1.5: Добавить переменные окружения

**🔗 Зависимости:** Нет

**📁 Изменить файл:** `cms/.env.example` (создать если нет)

**📋 Требования:**

Добавить следующие переменные:

```env
# Travelpayouts Integration
TRAVELPAYOUTS_TOKEN=
TRAVELPAYOUTS_MARKER=
TRAVELPAYOUTS_BASE_URL=https://api.travelpayouts.com

HOTELLOOK_TOKEN=
HOTELLOOK_BASE_URL=https://engine.hotellook.com/api/v2

RAILWAYS_API_KEY=
RAILWAYS_BASE_URL=

# Cache Configuration
REDIS_URL=
CACHE_ENABLED=true
CACHE_DEFAULT_TTL=3600
```

**✅ Критерии завершения:**
- [ ] `.env.example` содержит все переменные
- [ ] Документация обновлена

---

### ФАЗА 2: Core модули

#### Задача 2.1: Создать базовый провайдер (абстрактный класс)

**🔗 Зависимости:** Задачи 1.1-1.4

**📁 Создать файл:** `cms/src/integrations/travelpayouts/providers/base-provider.ts`

**📋 Требования:**

```typescript
// cms/src/integrations/travelpayouts/providers/base-provider.ts

import { HttpClient } from '../core/http-client';
import { cacheManager } from '../core/cache-manager';
import { rateLimiter } from '../core/rate-limiter';
import type { ProviderConfig, CacheOptions, ApiResponse, CacheTTLKey, CACHE_TTL } from '../types';

export abstract class BaseProvider {
  protected http: HttpClient;
  protected config: ProviderConfig;
  
  constructor(config: ProviderConfig) {
    this.config = config;
    this.http = new HttpClient(config);
  }
  
  /**
   * Имя провайдера для rate limiter и кеша
   */
  abstract get name(): string;
  
  /**
   * Выполнить запрос с кешированием и rate limiting
   */
  protected async cachedRequest<T>(
    endpoint: string,
    params: Record<string, unknown>,
    cacheKey: CacheTTLKey
  ): Promise<ApiResponse<T>> {
    const key = cacheManager.generateKey(this.name, endpoint, params);
    const ttl = CACHE_TTL[cacheKey];
    
    // 1. Попробовать получить из кеша
    const cached = await cacheManager.get<T>(key);
    if (cached) {
      return {
        success: true,
        data: cached.data,
        meta: {
          requestId: `cache-${Date.now()}`,
          duration: 0,
          fromCache: true,
        },
      };
    }
    
    // 2. Проверить rate limit
    const canProceed = await rateLimiter.acquire(this.name);
    if (!canProceed) {
      const waitTime = rateLimiter.getWaitTime(this.name);
      // Вернуть ошибку или подождать
      return {
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message: `Rate limit exceeded. Retry after ${waitTime}ms`,
        },
      };
    }
    
    // 3. Выполнить запрос
    try {
      const response = await this.http.request<T>(endpoint, {
        method: 'GET',
        // params добавляются в URL
      });
      
      // 4. Закешировать результат
      await cacheManager.set(key, response.data, { key, ttl });
      
      return {
        success: true,
        data: response.data,
        meta: {
          requestId: `req-${Date.now()}`,
          duration: response.duration,
          fromCache: false,
        },
      };
    } catch (error) {
      // 5. Попробовать вернуть stale данные
      const stale = await cacheManager.get<T>(key);
      if (stale) {
        return {
          success: true,
          data: stale.data,
          meta: {
            requestId: `stale-${Date.now()}`,
            duration: 0,
            fromCache: true,
          },
        };
      }
      
      return {
        success: false,
        error: {
          code: 'REQUEST_FAILED',
          message: error instanceof Error ? error.message : 'Unknown error',
        },
      };
    }
  }
}
```

**✅ Критерии завершения:**
- [ ] `BaseProvider` абстрактный класс создан
- [ ] Логика кеширования и rate limiting работает
- [ ] `pnpm run lint` проходит

---

#### Задача 2.2: Создать Provider Registry

**🔗 Зависимости:** Задача 2.1

**📁 Создать файл:** `cms/src/integrations/travelpayouts/core/provider-registry.ts`

**📋 Требования:**

```typescript
// cms/src/integrations/travelpayouts/core/provider-registry.ts

import type { BaseProvider } from '../providers/base-provider';

class ProviderRegistry {
  private providers: Map<string, BaseProvider> = new Map();
  
  register(provider: BaseProvider): void {
    this.providers.set(provider.name, provider);
  }
  
  get<T extends BaseProvider>(name: string): T {
    const provider = this.providers.get(name);
    if (!provider) {
      throw new Error(`Provider "${name}" not registered`);
    }
    return provider as T;
  }
  
  has(name: string): boolean {
    return this.providers.has(name);
  }
  
  list(): string[] {
    return Array.from(this.providers.keys());
  }
}

export const providerRegistry = new ProviderRegistry();
```

**✅ Критерии завершения:**
- [ ] Registry работает
- [ ] `pnpm run lint` проходит

---

### ФАЗА 3: Aviasales Provider

#### Задача 3.1: Определить типы Aviasales API

**🔗 Зависимости:** Фаза 2

**📁 Создать файл:** `cms/src/integrations/travelpayouts/providers/aviasales/types.ts`

**📋 Требования:**

Определить TypeScript интерфейсы для всех ответов API:

```typescript
// cms/src/integrations/travelpayouts/providers/aviasales/types.ts

/**
 * Ответ /v2/prices/latest
 */
export interface AviasalesLatestPricesResponse {
  success: boolean;
  data: AviasalesTicket[];
  currency: string;
}

export interface AviasalesTicket {
  origin: string;
  destination: string;
  origin_airport: string;
  destination_airport: string;
  price: number;
  airline: string;
  flight_number: number;
  departure_at: string;
  return_at: string | null;
  transfers: number;
  return_transfers: number;
  duration: number;
  duration_to: number;
  duration_back: number;
  link: string;
  found_at: string;
}

/**
 * Ответ /v2/prices/month-matrix
 */
export interface AviasalesCalendarResponse {
  success: boolean;
  data: Record<string, AviasalesCalendarDay>;
  currency: string;
}

export interface AviasalesCalendarDay {
  price: number;
  origin: string;
  destination: string;
  departure_date: string;
  return_date: string | null;
  number_of_changes: number;
  value: number;
  gate: string;
  found_at: string;
}

/**
 * Ответ /v1/city-directions
 */
export interface AviasalesDirectionsResponse {
  success: boolean;
  data: Record<string, AviasalesDirection>;
  currency: string;
}

export interface AviasalesDirection {
  origin: string;
  destination: string;
  price: number;
  transfers: number;
  airline: string;
  flight_number: number;
  departure_at: string;
  return_at: string | null;
  expires_at: string;
}

/**
 * Параметры поиска
 */
export interface AviasalesSearchParams {
  origin: string;           // IATA код города вылета
  destination?: string;     // IATA код города прибытия
  departDate?: string;      // YYYY-MM-DD
  returnDate?: string;      // YYYY-MM-DD
  currency?: string;        // RUB, USD, EUR
  directOnly?: boolean;     // Только прямые рейсы
  oneWay?: boolean;         // В одну сторону
  limit?: number;           // Лимит результатов
}

/**
 * Нормализованный билет для frontend
 */
export interface NormalizedFlightPrice {
  id: string;
  origin: string;
  destination: string;
  originAirport: string;
  destinationAirport: string;
  departDate: string;
  returnDate: string | null;
  price: number;
  currency: string;
  airline: string;
  flightNumber: string;
  transfers: number;
  duration: number;
  durationTo: number;
  durationBack: number;
  bookingUrl: string;
  fetchedAt: Date;
}
```

**✅ Критерии завершения:**
- [ ] Все типы определены
- [ ] `pnpm run lint` проходит

---

#### Задача 3.2: Реализовать Aviasales Provider

**🔗 Зависимости:** Задача 3.1

**📁 Создать файлы:**
```
cms/src/integrations/travelpayouts/providers/aviasales/index.ts
cms/src/integrations/travelpayouts/providers/aviasales/transformers.ts
```

**📋 Требования:**

```typescript
// cms/src/integrations/travelpayouts/providers/aviasales/index.ts

import { BaseProvider } from '../base-provider';
import { aviasalesConfig } from '../../config';
import { transformTicket, transformCalendar, transformDirections } from './transformers';
import type { 
  AviasalesSearchParams, 
  AviasalesLatestPricesResponse,
  AviasalesCalendarResponse,
  AviasalesDirectionsResponse,
  NormalizedFlightPrice 
} from './types';
import type { ApiResponse } from '../../types';

export class AviasalesProvider extends BaseProvider {
  constructor() {
    super(aviasalesConfig);
  }
  
  get name(): string {
    return 'aviasales';
  }
  
  /**
   * Получить актуальные цены на билеты
   * @see https://support.travelpayouts.com/hc/en-us/articles/203956163
   */
  async getLatestPrices(
    params: AviasalesSearchParams
  ): Promise<ApiResponse<NormalizedFlightPrice[]>> {
    const endpoint = '/v2/prices/latest';
    const queryParams = this.buildQueryParams(params);
    
    const response = await this.cachedRequest<AviasalesLatestPricesResponse>(
      endpoint,
      queryParams,
      'flights.prices'
    );
    
    if (!response.success || !response.data) {
      return response as ApiResponse<NormalizedFlightPrice[]>;
    }
    
    return {
      ...response,
      data: response.data.data.map(ticket => 
        transformTicket(ticket, response.data!.currency)
      ),
    };
  }
  
  /**
   * Получить календарь цен на месяц
   */
  async getCalendarPrices(
    params: AviasalesSearchParams
  ): Promise<ApiResponse<NormalizedFlightPrice[]>> {
    const endpoint = '/v2/prices/month-matrix';
    // Реализовать аналогично
  }
  
  /**
   * Получить популярные направления из города
   */
  async getCityDirections(
    origin: string
  ): Promise<ApiResponse<NormalizedFlightPrice[]>> {
    const endpoint = '/v1/city-directions';
    // Реализовать аналогично
  }
  
  private buildQueryParams(params: AviasalesSearchParams): Record<string, string> {
    const query: Record<string, string> = {
      token: this.config.token,
    };
    
    if (params.origin) query.origin = params.origin;
    if (params.destination) query.destination = params.destination;
    if (params.departDate) query.depart_date = params.departDate;
    if (params.returnDate) query.return_date = params.returnDate;
    if (params.currency) query.currency = params.currency;
    if (params.directOnly) query.direct = 'true';
    if (params.oneWay) query.one_way = 'true';
    if (params.limit) query.limit = String(params.limit);
    
    return query;
  }
}

// Экспорт singleton
export const aviasalesProvider = new AviasalesProvider();
```

**Transformers:**

```typescript
// cms/src/integrations/travelpayouts/providers/aviasales/transformers.ts

import type { AviasalesTicket, NormalizedFlightPrice } from './types';

export function transformTicket(
  ticket: AviasalesTicket,
  currency: string
): NormalizedFlightPrice {
  return {
    id: `${ticket.origin}-${ticket.destination}-${ticket.departure_at}-${ticket.flight_number}`,
    origin: ticket.origin,
    destination: ticket.destination,
    originAirport: ticket.origin_airport,
    destinationAirport: ticket.destination_airport,
    departDate: ticket.departure_at,
    returnDate: ticket.return_at,
    price: ticket.price,
    currency,
    airline: ticket.airline,
    flightNumber: String(ticket.flight_number),
    transfers: ticket.transfers,
    duration: ticket.duration,
    durationTo: ticket.duration_to,
    durationBack: ticket.duration_back,
    bookingUrl: `https://www.aviasales.ru${ticket.link}`,
    fetchedAt: new Date(),
  };
}

// Добавить transformCalendar и transformDirections аналогично
```

**✅ Критерии завершения:**
- [ ] AviasalesProvider полностью реализован
- [ ] Все методы возвращают нормализованные данные
- [ ] `pnpm run lint` проходит

---

#### Задача 3.3: Создать API Route для flights

**🔗 Зависимости:** Задача 3.2

**📁 Создать файл:** `cms/src/app/api/travelpayouts/flights/route.ts`

**📋 Требования:**

```typescript
// cms/src/app/api/travelpayouts/flights/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  
  const params = {
    origin: searchParams.get('origin') || '',
    destination: searchParams.get('destination') || undefined,
    departDate: searchParams.get('departDate') || undefined,
    returnDate: searchParams.get('returnDate') || undefined,
    currency: searchParams.get('currency') || 'RUB',
    directOnly: searchParams.get('direct') === 'true',
    limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : 30,
  };
  
  if (!params.origin) {
    return NextResponse.json(
      { success: false, error: { code: 'MISSING_ORIGIN', message: 'Origin is required' } },
      { status: 400 }
    );
  }
  
  const result = await aviasalesProvider.getLatestPrices(params);
  
  if (!result.success) {
    return NextResponse.json(result, { status: 500 });
  }
  
  return NextResponse.json(result);
}
```

**✅ Критерии завершения:**
- [ ] Endpoint `/api/travelpayouts/flights` работает
- [ ] Возвращает корректный JSON
- [ ] Обрабатывает ошибки

---

#### Задача 3.4: Написать тесты для Aviasales Provider

**🔗 Зависимости:** Задача 3.3

**📁 Создать файл:** `cms/tests/int/travelpayouts/aviasales.int.spec.ts`

**📋 Требования:**

```typescript
// cms/tests/int/travelpayouts/aviasales.int.spec.ts

import { describe, it, expect, beforeAll, vi } from 'vitest';
import { AviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';

describe('AviasalesProvider', () => {
  let provider: AviasalesProvider;
  
  beforeAll(() => {
    provider = new AviasalesProvider();
  });
  
  describe('getLatestPrices', () => {
    it('should return normalized flight prices', async () => {
      // Mock HTTP response
      // Test transformation
    });
    
    it('should use cache on second request', async () => {
      // Test caching
    });
    
    it('should handle rate limiting', async () => {
      // Test rate limiter
    });
    
    it('should handle API errors gracefully', async () => {
      // Test error handling
    });
  });
});
```

**✅ Критерии завершения:**
- [ ] Тесты написаны и проходят
- [ ] `pnpm test` проходит

---

### ФАЗА 4: Hotellook Provider

#### Задача 4.1: Определить типы Hotellook API

**🔗 Зависимости:** Фаза 2

**📁 Создать файл:** `cms/src/integrations/travelpayouts/providers/hotellook/types.ts`

**📋 Требования:**

Аналогично Задаче 3.1, определить типы для:
- Search response
- Hotel details
- Prices
- Normalized hotel format

---

#### Задача 4.2: Реализовать Hotellook Provider

**🔗 Зависимости:** Задача 4.1

**📁 Создать файлы:**
```
cms/src/integrations/travelpayouts/providers/hotellook/index.ts
cms/src/integrations/travelpayouts/providers/hotellook/transformers.ts
```

**📋 Требования:**

Аналогично Задаче 3.2, реализовать методы:
- `searchHotels(params)`
- `getHotelPrices(hotelId)`
- `lookupHotel(query)`

---

#### Задача 4.3: Создать API Route для hotels

**🔗 Зависимости:** Задача 4.2

**📁 Создать файл:** `cms/src/app/api/travelpayouts/hotels/route.ts`

---

#### Задача 4.4: Написать тесты для Hotellook Provider

**🔗 Зависимости:** Задача 4.3

**📁 Создать файл:** `cms/tests/int/travelpayouts/hotellook.int.spec.ts`

---

### ФАЗА 5: Railways Provider

#### Задача 5.1: Определить типы Railways API

**🔗 Зависимости:** Фаза 2

**📁 Создать файл:** `cms/src/integrations/travelpayouts/providers/railways/types.ts`

---

#### Задача 5.2: Реализовать Railways Provider

**🔗 Зависимости:** Задача 5.1

**📁 Создать файлы:**
```
cms/src/integrations/travelpayouts/providers/railways/index.ts
cms/src/integrations/travelpayouts/providers/railways/transformers.ts
```

---

#### Задача 5.3: Создать API Route для railways

**🔗 Зависимости:** Задача 5.2

**📁 Создать файл:** `cms/src/app/api/travelpayouts/railways/route.ts`

---

#### Задача 5.4: Написать тесты для Railways Provider

**🔗 Зависимости:** Задача 5.3

**📁 Создать файл:** `cms/tests/int/travelpayouts/railways.int.spec.ts`

---

### ФАЗА 6: Frontend интеграция

#### Задача 6.1: Создать SvelteKit API клиент

**🔗 Зависимости:** Фаза 3-5

**📁 Создать файл:** `frontend/src/lib/api/travelpayouts.ts`

**📋 Требования:**

```typescript
// frontend/src/lib/api/travelpayouts.ts

const API_BASE = import.meta.env.VITE_CMS_URL || 'http://localhost:3000';

export interface FlightSearchParams {
  origin: string;
  destination?: string;
  departDate?: string;
  returnDate?: string;
  currency?: string;
  direct?: boolean;
  limit?: number;
}

export async function searchFlights(params: FlightSearchParams) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined) {
      searchParams.set(key, String(value));
    }
  });
  
  const response = await fetch(
    `${API_BASE}/api/travelpayouts/flights?${searchParams}`
  );
  
  if (!response.ok) {
    throw new Error(`Failed to fetch flights: ${response.statusText}`);
  }
  
  return response.json();
}

// Аналогично для hotels и railways
```

**✅ Критерии завершения:**
- [ ] API клиент создан
- [ ] Типы экспортируются
- [ ] `pnpm run check` проходит

---

#### Задача 6.2: Интегрировать в страницу /flights

**🔗 Зависимости:** Задача 6.1

**📁 Изменить файл:** `frontend/src/routes/flights/+page.svelte`

**📋 Требования:**

1. Добавить вызов API при поиске
2. Отобразить результаты с ценами
3. Добавить loading state
4. Обработать ошибки

---

#### Задачи 6.3-6.4: Интегрировать в /hotels и /railways

Аналогично Задаче 6.2

---

### ФАЗА 7: Финализация

#### Задача 7.1: Обновить главный экспорт модуля

**🔗 Зависимости:** Все предыдущие

**📁 Изменить файл:** `cms/src/integrations/travelpayouts/index.ts`

```typescript
// cms/src/integrations/travelpayouts/index.ts

// Types
export * from './types';
export * from './config';

// Core
export { cacheManager } from './core/cache-manager';
export { rateLimiter } from './core/rate-limiter';
export { providerRegistry } from './core/provider-registry';
export { HttpClient } from './core/http-client';

// Providers
export { aviasalesProvider } from './providers/aviasales';
export { hotellookProvider } from './providers/hotellook';
export { railwaysProvider } from './providers/railways';

// Initialize providers
import { aviasalesProvider } from './providers/aviasales';
import { hotellookProvider } from './providers/hotellook';
import { railwaysProvider } from './providers/railways';
import { providerRegistry } from './core/provider-registry';

providerRegistry.register(aviasalesProvider);
providerRegistry.register(hotellookProvider);
providerRegistry.register(railwaysProvider);
```

---

#### Задача 7.2: Добавить коллекцию в Payload config

**🔗 Зависимости:** Задача 1.4

**📁 Изменить файл:** `cms/src/payload.config.ts`

Добавить `TravelpayoutsCache` в массив `collections`.

---

#### Задача 7.3: Документация

**🔗 Зависимости:** Все предыдущие

**📁 Создать файл:** `cms/src/integrations/travelpayouts/README.md`

Документировать:
- Как использовать каждый провайдер
- Доступные методы
- Примеры запросов
- Конфигурация кеша

---

## 7. Чеклист для супервизора

### Перед началом
- [ ] Получить API ключи Travelpayouts
- [ ] Настроить `.env` в cms/
- [ ] Убедиться что Redis доступен (или отключить)

### После каждой задачи
- [ ] Проверить что `pnpm run lint` проходит
- [ ] Проверить что тесты проходят (если есть)
- [ ] Code review изменений
- [ ] Одобрить переход к следующей задаче

### После завершения фазы
- [ ] Интеграционное тестирование
- [ ] Проверка на реальных API (sandbox)
- [ ] Документация актуальна

---

## 8. Модели данных

### 8.1 Нормализованный формат авиабилета

```typescript
interface FlightPrice {
  id: string;
  origin: string;          // IATA код
  destination: string;     // IATA код
  departDate: string;      // ISO date
  returnDate?: string;     // ISO date
  price: number;
  currency: string;
  airline: string;         // IATA код
  flightNumber: string;
  transfers: number;
  duration: number;        // минуты
  bookingUrl: string;
  fetchedAt: Date;
  expiresAt: Date;
}
```

### 8.2 Нормализованный формат отеля

```typescript
interface HotelPrice {
  id: string;
  hotelId: string;
  name: string;
  location: {
    city: string;
    country: string;
    lat: number;
    lng: number;
  };
  stars: number;
  rating: number;
  pricePerNight: number;
  currency: string;
  checkIn: string;
  checkOut: string;
  roomType: string;
  bookingUrl: string;
  photos: string[];
  fetchedAt: Date;
  expiresAt: Date;
}
```

### 8.3 Нормализованный формат ЖД билета

```typescript
interface RailwayTicket {
  id: string;
  trainNumber: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  duration: number;        // минуты
  price: number;
  currency: string;
  carriageType: string;    // плацкарт, купе, СВ
  seatsAvailable: number;
  bookingUrl: string;
  fetchedAt: Date;
  expiresAt: Date;
}
```

---

## 9. Переменные окружения

```env
# cms/.env

# Travelpayouts API
TRAVELPAYOUTS_TOKEN=your_token_here
TRAVELPAYOUTS_MARKER=your_marker_here
TRAVELPAYOUTS_BASE_URL=https://api.travelpayouts.com

# Hotellook API  
HOTELLOOK_TOKEN=your_token_here
HOTELLOOK_BASE_URL=https://engine.hotellook.com/api/v2

# Railways API (если есть)
RAILWAYS_API_KEY=your_key_here
RAILWAYS_BASE_URL=https://api.example.com

# Cache
REDIS_URL=redis://localhost:6379
CACHE_ENABLED=true
CACHE_DEFAULT_TTL=3600
```

---

## 10. Оценка сроков (для AI-агентов)

> **Примечание:** Оценки даны для выполнения AI-агентом с ревью супервизором.

| Фаза | Задачи | Сложность | Примерное время |
|------|--------|-----------|-----------------|
| Фаза 1 | Задачи 1.1-1.5 | Средняя | 1-2 сессии |
| Фаза 2 | Задачи 2.1-2.2 | Низкая | 1 сессия |
| Фаза 3 | Задачи 3.1-3.4 | Высокая | 2-3 сессии |
| Фаза 4 | Задачи 4.1-4.4 | Высокая | 2-3 сессии |
| Фаза 5 | Задачи 5.1-5.4 | Средняя | 1-2 сессии |
| Фаза 6 | Задачи 6.1-6.4 | Средняя | 1-2 сессии |
| Фаза 7 | Задачи 7.1-7.3 | Низкая | 1 сессия |
| **Итого** | **25 задач** | | **9-14 сессий** |

---

## 11. Риски и митигация

| Риск | Вероятность | Влияние | Митигация |
|------|-------------|---------|-----------|
| Превышение лимитов API | Высокая | Высокое | Агрессивное кеширование, rate limiter |
| Изменение API | Средняя | Среднее | Версионирование, абстракция провайдеров |
| Недоступность Redis | Низкая | Среднее | Fallback на MongoDB/in-memory |
| Устаревшие данные в кеше | Средняя | Низкое | Stale-while-revalidate стратегия |
| AI-агент сделает ошибку | Средняя | Низкое | Code review супервизором, тесты |

---

## 12. Открытые вопросы

1. **Redis:** Использовать существующий Redis из `devops/redis/` или поднять отдельный инстанс?
2. **Railways API:** Какой провайдер использовать — Tutu, РЖД напрямую, или через Travelpayouts?
3. **Авторизация:** Нужна ли авторизация пользователей для API endpoints?
4. **Webhooks:** Нужны ли уведомления об изменении цен?

---

## 13. Порядок выполнения задач

```
Задача 1.1 ──┬── Задача 1.2
             ├── Задача 1.3
             ├── Задача 1.4
             └── Задача 1.5

      ↓ (все задачи Фазы 1 завершены)

Задача 2.1 ─── Задача 2.2

      ↓ (Фаза 2 завершена)

Задача 3.1 ─── Задача 3.2 ─── Задача 3.3 ─── Задача 3.4

      ↓ (Фаза 3 завершена)

Задачи 4.x и 5.x можно выполнять параллельно

      ↓ (Фазы 4, 5 завершены)

Задача 6.1 ─── Задачи 6.2-6.4 (параллельно)

      ↓ (Фаза 6 завершена)

Задачи 7.1-7.3
```

---

**Следующий шаг:** Ожидаю ваших комментариев для корректировки плана.
