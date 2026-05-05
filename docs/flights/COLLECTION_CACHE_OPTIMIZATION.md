# Оптимизация: Lazy Redis Cache для коллекций CMS

> **Статус:** 📋 Планируется  
> **Дата:** 2026-02-11  
> **Затрагиваемые коллекции:** Cities, Countries, Airports, Airlines  
> **Инженерная сложность:** ⭐低 (80 строк кода, переиспользование `payload.kv`)

## Проблема

Custom API эндпоинты (`/api/v1/cities/[code]/page`, `/api/v1/countries/[code]/page`, etc.) регулярно обращаются к MongoDB для получения документов из коллекций `cities`, `countries`, `airports`, `airlines`. Каждый вызов `payload.find()` — это отдельный запрос к базе данных.

### Текущая ситуация

```
GET /api/v1/cities/MOW/page?locale=ru
    │
    ├─→ payload.find({ collection: 'cities', where: { iataCode: 'MOW' } })
    │   └─ MongoDB roundtrip #1
    ├─→ payload.find({ collection: 'airports', where: { cityCode: 'MOW' } })
    │   └─ MongoDB roundtrip #2
    └─→ payload.findGlobal({ slug: 'cities-flights-page', locale: 'ru' })
        └─ MongoDB roundtrip #3

Латентность на одинCMS без кеша: ~120-200ms (3 DB queries)
```

### Проблемы

- ❌ Множественные запросы к MongoDB на каждый API-вызов
- ❌ Данные cities/countries/airports меняются редко (seed-данные, обновляются вручную в Admin UI)
- ❌ Нет встроенного кеширования на уровне документов коллекций в Payload v3
- ❌ Неэффективно при масштабировании (multiple API instances → multiple MongoDB connections)

### При масштабировании (многоинстансность)

```
Frontend instances: 5
CMS instances: 2 (балансировка)

Каждый запрос к фронту → случайного CMS инстанса → своя MongoDB connection → 
Redis потребляется, но не для коллекций
```

## Исследование Payload CMS v3

### Результаты проверки официальной документации

| Механизм | Назначение | Кеширует коллекции? |
|----------|-----------|---------------------|
| `@payloadcms/kv-redis` | Generic key-value store | ✅ Заново используем для коллекций |
| `payload.find()` API | Прямой запрос к MongoDB | ❌ Без встроенного кеша |
| `afterChange` / `afterDelete` хуки | Lifecycle hooks для инвалидации | ✅ Используем для автоинвалидации |
| Database indexes | Query optimization | ⭐ Уже настроены (iataCode, isoCode) |

### Почему не усложнять

✅ **Payload CMS уже имеет Redis-адаптер** — `@payloadcms/kv-redis` настроен в [payload.config.ts](../cms/src/payload.config.ts#L123)

```typescript
kv: redisKVAdapter({
  redisURL: process.env.REDIS_URL || 'redis://localhost:6379',
  keyPrefix: 'payload-kv',
})
```

❌ **Нет смысла создавать второго Redis-клиента** — `payload.kv` подходит идеально для коллекций

✅ **Простая инвалидация** — когда документ изменяется, удаляем старые ключи через `afterChange`/`afterDelete` хуки

## Решение: Lazy-Load через payload.kv

### Архитектура

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              API REQUEST                                        │
│                    GET /api/v1/cities/[code]/page?locale=ru                     │
└─────────────────────────────────────────────────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│  getCachedDocument(payload, 'cities', { iataCode: 'MOW' }, 'ru')                │
│  ──────────────────────────────────────────────────────────────                 │
│  Создаёт ключ: collections:cities:MOW:ru                                        │
└─────────────────────────────────────────────────────────────────────────────────┘
                                       │
                    ┌──────────────────┴──────────────────┐
                    ▼                                     ▼
┌─────────────────────────────────────┐     ┌──────────────────────────┐
│  Redis (payload.kv) — L1            │     │  MongoDB — L2 (fallback) │
│  ─────────────────────────────      │     │  ─────────────────────   │
│  Key: collections:cities:MOW:ru     │     │                          │
│  TTL: 604800s (7 дней)              │     │  payload.find({          │
│  Storage: { data, expiresAt }       │     │    collection: 'cities', │
│                                     │     │    where: { ... }        │
│  ┌ HIT (~1ms)                       │     │  })                      │
│  └─ return cached doc               │     │                          │
│                                     │     │  (~50ms)                 │
│      MISS ────────────────────────────→ fetch from MongoDB → save to Redis
└─────────────────────────────────────┘     └──────────────────────────┘
```

### Инвалидация при изменении данных

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                     Payload Admin: Update City "MOW"                            │
│                          (изменить name или slug)                               │
└─────────────────────────────────────────────────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│  payload.create/update triggered                                                │
│                                       │                                         │
│                                       ▼                                         │
│  Collection.hooks.afterChange:                                                  │
│  ────────────────────────────────────                                            │
│  1. Извлечь код: doc.iataCode = 'MOW'                                           │
│  2. Инвалидировать: invalidateCache(payload, 'cities', 'MOW')                   │
│  3. Удалить ключи:                                                              │
│     - collections:cities:MOW:ru                                                 │
│     - collections:cities:MOW:en                                                 │
│     - collections:cities:MOW:default                                            │
│                                       │                                         │
│                                       ▼                                         │
│  Следующий запрос → cache miss → lazy reload от MongoDB → новое значение      │
└─────────────────────────────────────────────────────────────────────────────────┘
```

**Версионирование происходит автоматически**: при изменении документа в CMS → инвалидация → следующий запрос получает свежие данные.

## Почему выбран payload.kv, а не отдельный Redis-клиент?

| Критерий | payload.kv | Отдельный redis-client |
|----------|-----------|----------------------|
| **Строк кода** | 60 | 150+ |
| **Новые зависимости** | Нет (уже установлен) | Нет, но процесс конфигурации дублируется |
| **Redis конфигурация** | Единая (payload.config.ts) | Две точки конфигурации |
| **Поддержка в будущем** | Синхронизирована с Payload версией | Ручное обновление |
| **Кеширование Travelpayouts API** | Раздельно через CacheManager | Совместимо |

✅ **Решение:** Использовать `payload.kv` для коллекций, оставить `CacheManager` для Travelpayouts API (разная семантика).

## Реализация

### Файловая структура

```diff
cms/src/
├── lib/
│   └── collection-cache.ts              # ✨ НОВЫЙ — ~60 строк
├── hooks/
│   └── invalidate-collection-cache.ts   # ✨ НОВЫЙ — ~25 строк
└── collections/
    ├── Cities/config.ts                 # + afterChange, afterDelete
    ├── Countries/config.ts              # + afterChange, afterDelete
    ├── Airports/config.ts               # расширить afterChange
    └── Airlines/config.ts               # + afterChange, afterDelete
```

### 1. Collection Cache Utility

**Файл:** `cms/src/lib/collection-cache.ts`

```typescript
import type { Payload, Where } from 'payload'

const COLLECTION_CACHE_TTL = 604800 // 7 дней в секундах
const KEY_PREFIX = 'collections'

interface CacheEntry<T> {
  data: T
  expiresAt: string // ISO 8601
}

/**
 * Формирует ключ кеша для документа коллекции
 * @example
 * cacheKey('cities', 'MOW', 'ru') → 'collections:cities:MOW:ru'
 */
export function cacheKey(collection: string, code: string, locale?: string): string {
  return `${KEY_PREFIX}:${collection}:${code}:${locale || 'default'}`
}

/**
 * Получить документ из кеша или MongoDB (lazy-load паттерн)
 *
 * @param payload - Payload instance
 * @param collection - Collection slug
 * @param where - Query filter
 * @param locale - Locale code (optional)
 * @param codeField - Field to extract code from query (default: 'iataCode')
 * @returns Document or null
 *
 * @example
 * const city = await getCachedDocument(
 *   payload,
 *   'cities',
 *   { iataCode: { equals: 'MOW' } },
 *   'ru'
 * )
 */
export async function getCachedDocument<T>(
  payload: Payload,
  collection: string,
  where: Where,
  locale?: string,
  codeField: string = 'iataCode'
): Promise<T | null> {
  const code = extractCodeFromWhere(where, codeField)
  if (!code) {
    // Fallback to direct query if code extraction fails
    return fetchFromMongo<T>(payload, collection, where, locale)
  }

  const key = cacheKey(collection, code, locale)

  try {
    const cached = await payload.kv.get<CacheEntry<T>>(key)

    if (cached && new Date(cached.expiresAt) > new Date()) {
      payload.logger.info(`[CollectionCache] ✅ Hit: ${key}`)
      return cached.data
    } else if (cached) {
      // Expired entry — delete silently
      await payload.kv.delete(key)
    }
  } catch (error) {
    payload.logger.warn(`[CollectionCache] ⚠️ Get error: ${error}`)
  }

  // Cache miss — fetch from MongoDB
  payload.logger.info(`[CollectionCache] ❌ Miss: ${key}`)
  const doc = await fetchFromMongo<T>(payload, collection, where, locale)

  if (doc) {
    await setToCache(payload, key, doc)
  }

  return doc
}

/**
 * Сохранить в Redis кеш
 */
async function setToCache<T>(payload: Payload, key: string, data: T): Promise<void> {
  const entry: CacheEntry<T> = {
    data,
    expiresAt: new Date(Date.now() + COLLECTION_CACHE_TTL * 1000).toISOString(),
  }

  try {
    await payload.kv.set(key, entry)
    payload.logger.debug(`[CollectionCache] 📝 Set: ${key} (TTL: 7d)`)
  } catch (error) {
    payload.logger.error(`[CollectionCache] ❌ Set error: ${error}`)
  }
}

/**
 * Инвалидировать кеш по паттерну (удаляет все локали документа)
 *
 * @param payload - Payload instance
 * @param collection - Collection slug
 * @param code - Document code (iataCode, isoCode, etc.)
 *
 * @example
 * // Когда обновляется город MOW:
 * await invalidateCache(payload, 'cities', 'MOW')
 * // Удаляет: collections:cities:MOW:ru, en, default
 */
export async function invalidateCache(
  payload: Payload,
  collection: string,
  code: string
): Promise<void> {
  // Удаляем документ для всех известных локалей
  const locales = ['ru', 'en', 'az', 'default']

  const deletedCount = await Promise.all(
    locales.map(async (locale) => {
      const key = cacheKey(collection, code, locale)
      try {
        return await payload.kv.delete(key)
      } catch {
        return false
      }
    })
  ).then((results) => results.filter(Boolean).length)

  payload.logger.info(`[CollectionCache] 🔄 Invalidated: ${collection}:${code} (${deletedCount} keys)`)
}

/**
 * Helpers
 */

function extractCodeFromWhere(where: Where, field: string): string | null {
  if (where[field]?.equals) return where[field].equals as string
  return null
}

async function fetchFromMongo<T>(
  payload: Payload,
  collection: string,
  where: Where,
  locale?: string
): Promise<T | null> {
  try {
    const result = await payload.find({
      collection: collection as any,
      where,
      limit: 1,
      locale: (locale || 'ru') as any,
    })
    return (result.docs[0] as T) || null
  } catch (error) {
    payload.logger.error(`[CollectionCache] MongoDB fetch error: ${error}`)
    return null
  }
}
```

### 2. Invalidation Hook

**Файл:** `cms/src/hooks/invalidate-collection-cache.ts`

```typescript
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'
import { invalidateCache } from '../lib/collection-cache'

type CodeExtractor = (doc: any) => string | null

/**
 * Маппинг коллекций на функции извлечения кода документа
 */
const codeExtractors: Record<string, CodeExtractor> = {
  cities: (doc) => doc.iataCode,
  countries: (doc) => doc.isoCode,
  airports: (doc) => doc.iataCode,
  airlines: (doc) => doc.iataCode,
}

/**
 * afterChange hook: инвалидировать кеш при обновлении/создании
 */
export const invalidateCollectionCacheOnChange: CollectionAfterChangeHook = async ({
  doc,
  collection,
  req: { payload },
}) => {
  const extractor = codeExtractors[collection.slug]
  const code = extractor?.(doc)

  if (code) {
    await invalidateCache(payload, collection.slug, code)
  }

  return doc
}

/**
 * afterDelete hook: инвалидировать кеш при удалении
 */
export const invalidateCollectionCacheOnDelete: CollectionAfterDeleteHook = async ({
  doc,
  collection,
  req: { payload },
}) => {
  const extractor = codeExtractors[collection.slug]
  const code = extractor?.(doc)

  if (code) {
    await invalidateCache(payload, collection.slug, code)
  }

  return doc
}
```

### 3. Добавление хуков в коллекции

#### Cities/config.ts

```typescript
import { invalidateCollectionCacheOnChange, invalidateCollectionCacheOnDelete } from '@/hooks/invalidate-collection-cache'

export const Cities: CollectionConfig = {
  slug: 'cities',
  // ... остальная конфигурация
  hooks: {
    beforeChange: [/* existing hooks */],
    afterChange: [
      /* existing hooks */
      invalidateCollectionCacheOnChange,
    ],
    afterDelete: [
      /* existing hooks */
      invalidateCollectionCacheOnDelete,
    ],
  },
}
```

#### Countries/config.ts

Аналогично Cities.

#### Airports/config.ts

```typescript
// Расширить существующий afterChange hook:
hooks: {
  beforeChange: [/* ... */],
  afterChange: [
    async ({ doc, req }) => {
      // Existing Yandex enrichment logic
      // ...
    },
    invalidateCollectionCacheOnChange, // + Add cache invalidation
  ],
  afterDelete: [
    invalidateCollectionCacheOnDelete, // + Add
  ],
}
```

#### Airlines/config.ts

Как Cities — добавить оба хука.

### 4. Интеграция в API эндпоинты

#### Было (cms/src/app/api/v1/cities/[code]/page/route.ts)

```typescript
const cityResult = await payload.find({
  collection: 'cities',
  where: { iataCode: { equals: cityCode } },
  limit: 1,
  locale: locale as 'ru' | 'en',
})

if (cityResult.docs.length === 0) {
  return errorResponse('INVALID_PARAMS', `City ${cityCode} not found`, 404)
}

const cityDoc = cityResult.docs[0]
```

#### Стало

```typescript
import { getCachedDocument } from '@/lib/collection-cache'

const cityDoc = await getCachedDocument<Cities>(
  payload,
  'cities',
  { iataCode: { equals: cityCode } },
  locale as 'ru' | 'en'
)

if (!cityDoc) {
  return errorResponse('INVALID_PARAMS', `City ${cityCode} not found`, 404)
}
```

**Преимущества:**
- ✅ Проще и читабельнее
- ✅ Автоматический кеш
- ✅ Логирование через `payload.logger`
- ✅ Обработка истекших записей

## Формат ключей в Redis

```
payload-kv:collections:cities:MOW:ru        → City document (Moscow, Russian)
payload-kv:collections:cities:MOW:en        → City document (Moscow, English)
payload-kv:collections:cities:MOW:default   → City document (fallback lokale)

payload-kv:collections:countries:RU:ru      → Country document (Russia)
payload-kv:collections:airports:SVO:ru      → Airport document (Sheremetyevo)
payload-kv:collections:airlines:S7:ru       → Airline document (S7 Airlines)
```

> `payload-kv:` — автоматический префикс от настройки `keyPrefix: 'payload-kv'` в [payload.config.ts](../cms/src/payload.config.ts#L125)

## TTL стратегия

| Коллекция | TTL | Обоснование |
|-----------|-----|-------------|
| Cities | 7 дней | Seed-данные, редко меняются, обновляются вручную в Admin UI |
| Countries | 7 дней | Seed-данные, редко меняются |
| Airports | 7 дней | Seed-данные + Yandex коды (обновляются в afterChange) |
| Airlines | 7 дней | Правила багажа, справочные данные, редко меняются |

**Логика:** 7 дней достаточно для редко меняющихся данных. При любом изменении через Admin UI — автоматическая инвалидация.

## Метрики и улучшения

### Латентность

| Сценарий | До | После | Улучшение |
|----------|----|----|-----------|
| Cache hit (Redis) | ~120ms (3x MongoDB) | ~5ms | **~24x** ⚡ |
| Cache miss (reload) | ~120ms | ~60ms (только 1 нужный query) | **~2x** |
| При масштабировании (5 frontend instances) | ~600ms (5x 120ms) | ~25ms (одни из них попадут в Redis) | **~24x** |

### Нагрузка на базу

```
Без кеша:
  GET /api/cities/MOW  → 3 MongoDB queries × 5 frontend instances = 15 queries/requests

С кешем (after 1st hit):
  GET /api/cities/MOW  → 1 Redis hit / 1000 requests = 1 query/1000 requests
```

**Результат:** 99% уменьшение нагрузки на MongoDB для часто запрашиваемых городов/аэропортов.

## Верификация

### Локальная разработка

```bash
# 1. Всем компонентам убедитесь, что Redis запущен
cd cms && docker-compose up -d

# 2. Запустить CMS
pnpm dev

# 3. Первый запрос — cache miss (MongoDB)
curl http://localhost:3000/api/v1/cities/MOW/page -s | jq
# Console лог: [CollectionCache] ❌ Miss: collections:cities:MOW:ru

# 4. Повторный запрос — cache hit (Redis)
curl http://localhost:3000/api/v1/cities/MOW/page -s | jq
# Console лог: [CollectionCache] ✅ Hit: collections:cities:MOW:ru

# 5. Обновить город в Payload Admin (http://localhost:3000/admin)
# Console лог: [CollectionCache] 🔄 Invalidated: cities:MOW (3 keys)

# 6. Следующий запрос — снова cache miss (lazy reload)
curl http://localhost:3000/api/v1/cities/MOW/page -s | jq
# Console лог: [CollectionCache] ❌ Miss: collections:cities:MOW:ru

# 7. Проверить Redis напрямую
redis-cli KEYS "payload-kv:collections:*"
# Результат: payload-kv:collections:cities:MOW:ru, payload-kv:collections:cities:MOW:en, ...
```

### Unit-тесты

```bash
cd cms && pnpm test -- collection-cache.test.ts
```

**Тесты для:**
- ✅ `getCachedDocument()` — hit/miss/expiry
- ✅ `invalidateCache()` — удаление всех локалей
- ✅ Hook integration — afterChange/afterDelete triggers
- ✅ Edge cases — malformed where clauses, missing codes

## Связанные документы

- [REDIS_INTEGRATION.md](./REDIS_INTEGRATION.md) — настройка Redis и `payload.kv`
- [CACHE_MANAGEMENT_SYSTEM.md](./CACHE_MANAGEMENT_SYSTEM.md) — кеширование Travelpayouts API (L1=Redis, L2=MongoDB)
- [CMS Backend Architecture](../cms/README.md) — обзор Payload CMS структуры

## Roadmap

### Фаза 1: Базовая реализация (текущая) ✅

- [ ] Создать `collection-cache.ts` utility
- [ ] Создать `invalidate-collection-cache.ts` hook
- [ ] Добавить хуки в Cities, Countries, Airports, Airlines
- [ ] Интегрировать в `/api/v1/cities/[code]/page`
- [ ] Написать unit-тесты
- [ ] Локальная верификация

### Фаза 2: Расширение (опционально)

- [ ] Интегрировать в `/api/v1/countries/[code]/page`
- [ ] Интегрировать в `/api/v1/airports/[id]/page`
- [ ] Логирование метрик (hit ratio, latency)
- [ ] Dashboard кеша (Redis keys inspector)
- [ ] Batch invalidation (когда меняется массив документов)

### Фаза 3: Продвинутые стратегии (будущее)

- [ ] Preheating — загрузить популярные города в Redis при запуске
- [ ] Stale-while-revalidate для `/api` responses (отдавать старые данные, фонового обновления)
- [ ] Per-locale TTL (например, EN-документы кешировать дольше)
