# Архитектурные правила для API Endpoints

Этот документ фиксирует принятые архитектурные решения для всех API endpoints в проекте ramis-travel.

> **Дата утверждения:** 2026-02-15  
> **Статус:** Утверждено  
> **Область применения:** Все публичные API endpoints (CMS Backend)

---

## 1. Структура Response Wrapper

### Правило: Meta на уровне Root

**✅ ОБЯЗАТЕЛЬНО:**

```typescript
{
  "success": boolean,
  "meta": ResponseMeta,
  "data": T
}
```

**❌ ЗАПРЕЩЕНО:**

```typescript
{
  "success": boolean,
  "data": {
    "meta": ResponseMeta,  // ❌ meta в data
    ...businessData
  }
}
```

### Обоснование

1. **Separation of Concerns** — четкое разделение метаданных от бизнес-данных
2. **Type Safety** — упрощение Generic типов в TypeScript
3. **Industry Standards** — соответствие Google JSON Style Guide, REST API best practices
4. **Maintainability** — упрощение middleware, interceptors, logging
5. **HTTP Consistency** — аналогия с HTTP headers (метаданные) и body (данные)

### Структура Meta (рекомендации)

`meta` должен содержать метаданные о запросе и обработке. Конкретная структура определяется в документации каждого endpoint.

**Рекомендуемые категории данных в meta:**

1. **Параметры исходного запроса** — отражение входных параметров для прозрачности
   - Entity identifiers (city code, country code, airline code и т.д.)
   - Локализация и валюта (locale, currency)
   - Опциональные параметры (origin, filters и т.д.)

2. **Статус обработки**
   - `cacheStatus` — информация о кешировании слоев данных
   - Другие технические статусы по необходимости

3. **Контекстная информация**
   - Геолокация пользователя (если применимо)
   - Параметры персонализации (если применимо)
   - Временные метки (если применимо)

**Принципы:**

- Meta не содержит бизнес-данные
- Все входные параметры должны быть отражены в meta
- Статусы и флаги должны быть информативными
- Структура должна быть плоской или минимально вложенной

### Примеры (общая структура)

**Успешный ответ:**

```json
{
  "success": true,
  "meta": {
    "locale": "ru",
    "currency": "RUB",
    "cacheStatus": "layer1:hit,layer2:miss"
    // + специфичные для endpoint поля
  },
  "data": {
    // бизнес-данные endpoint
  }
}
```

**Ответ с ошибкой:**

```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Resource not found",
    "statusCode": 404
  }
}
```

> **Примечание:** Детальная структура `meta` и `data` описывается в документации конкретного endpoint (например, [CITY_DATA_GET.md](./CITY_DATA_GET.md))

---

## 2. Многоуровневое кеширование

### Архитектура: L1 (Redis) + L2 (MongoDB) + HTTP Cache

**Принцип:** Cache-Aside Pattern с TTL-based invalidation

```
Client Request
    ↓
HTTP Cache (CDN/Browser) ← Cache-Control headers
    ↓ (miss)
L1: Redis (hot cache) ← Automatic TTL expiration
    ↓ (miss)
L2: MongoDB (persistent) ← Manual validation (lastUpdated)
    ↓ (miss)
Build from Source (Travelpayouts API, CMS collections)
    ↓
Store in L2 → Store in L1 → Return to client
```

### Уровни кеширования

| Слой | Технология | TTL | Use Case | Преимущества |
|------|-----------|-----|----------|--------------|
| **HTTP** | CDN/Browser | Variable | Публичные данные | Снижение нагрузки на сервер |
| **L1** | Redis | 48ч - 30д | Часто запрашиваемые данные | Высокая скорость, автоистечение |
| **L2** | MongoDB | Бессрочно | Facts, statistics | Persistence, fallback |

### Стратегии TTL по типу данных

| Тип данных | L1 Redis TTL | L2 MongoDB | HTTP Cache | Обоснование |
|-----------|--------------|------------|------------|-------------|
| **Static** (pageData, pageGlobalData) | 7 дней 🔒 | ❌ | s-maxage=604800 | CMS данные, ручная инвалидация |
| **Facts** (aggregated stats) | 30 дней 🔒 | ✅ lastUpdated check | s-maxage=2592000 | Расчетные данные, ручная инвалидация |
| **Flight Derivatives** (directFlightsToCity, airports) | 48 часов | ❌ | s-maxage=172800 | Производные от flights |
| **Flights** (персонализированные) | 48 часов | ❌ | private, max-age=172800 | Динамические, зависят от origin |
| **Calendar** (цены по дням) | 48 часов | ❌ | private, max-age=172800 | Зависят от фильтров |
| **Default** (не указано явно) | 48 часов | ❌ | s-maxage=172800 | Дефолтное значение |

> **Обозначения:**  
> 🔒 — фиксированное значение с механизмом ручной инвалидации при изменениях в CMS

### Механизм инвалидации кеша

**Применимость:** Static и Facts данные (TTL 7 и 30 дней)

**Проблема:** При изменении данных в CMS (города, страны, авиалинии, глобальные настройки страниц) кеш остается устаревшим до истечения TTL.

**Решение:** Автоматическая инвалидация через Payload CMS hooks

**Реализация:**

```typescript
// cms/src/collections/{Collection}/config.ts

import { CollectionConfig } from 'payload/types';
import { invalidateCache } from '@/integrations/cache/invalidation';

const Collection: CollectionConfig = {
  slug: 'cities',
  hooks: {
    afterChange: [
      async ({ doc, req, operation }) => {
        // После создания, обновления или удаления города
        if (operation === 'update' || operation === 'create') {
          // Инвалидировать все ключи связанные с этим городом
          await invalidateCache('city-page-static', doc.iataCode);
          await invalidateCache('city-facts', doc.iataCode);
          
          // Опционально: инвалидировать связанные сущности
          await invalidateCache('country-page-static', doc.country);
        }
      }
    ],
  },
};
```

**Утилита инвалидации:**

```typescript
// cms/src/integrations/cache/invalidation.ts

import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL);

/**
 * Удаляет все ключи по паттерну из Redis L1 кеша
 * @param layer - слой кеша (static, facts и т.д.)
 * @param entityCode - код сущности (IATA, ISO и т.д.)
 */
export async function invalidateCache(
  layer: 'city-page-static' | 'city-facts' | 'country-page-static' | 'airline-page-static',
  entityCode: string
): Promise<void> {
  const pattern = `${layer}:${entityCode.toLowerCase()}:*`;
  
  // Получить все ключи по паттерну
  const keys = await redis.keys(pattern);
  
  if (keys.length > 0) {
    // Удалить найденные ключи
    await redis.del(...keys);
    console.log(`[Cache Invalidation] Deleted ${keys.length} keys matching ${pattern}`);
  }
}

/**
 * Полная очистка кеша для типа данных (например, при bulk update)
 */
export async function invalidateCacheByType(
  type: 'static' | 'facts'
): Promise<void> {
  const pattern = `*-page-${type}:*`;
  
  const keys = await redis.keys(pattern);
  
  if (keys.length > 0) {
    await redis.del(...keys);
    console.log(`[Cache Invalidation] Cleared ${keys.length} ${type} cache entries`);
  }
}
```

**Порядок инвалидации при изменении данных:**

1. **Автоматическая** — через Payload hooks при создании/обновлении/удалении документов
2. **Ручная очистка** — через Redis CLI для troubleshooting:
   - `redis-cli DEL city-page-static:mow:*` — удаление по паттерну
   - `redis-cli KEYS "city-page-static:*" | xargs redis-cli DEL` — bulk очистка
   - `redis-cli FLUSHDB` — полная очистка (только для development/staging)

**Паттерны ключей для инвалидации:**

```bash
# Конкретный город, все локали
city-page-static:mow:*
city-facts:mow

# Все города
city-page-static:*

# Конкретная страна, все локали
country-page-static:ru:*

# Все static данные
*-page-static:*

# Все facts
*-facts:*
```

### Redis Key Naming Convention

**Формат:** `{entity}-{layer}:{param1}:{param2}:...`

**Правила:**

- **Только lowercase** — все символы в ключе должны быть в нижнем регистре
- **IATA коды в lowercase** — MOW → mow, LED → led, RUB → rub
- Разделитель параметров: `:`
- Разделитель типа и слоя: `-`
- Порядок параметров: от общего к частному

**Примеры:**

```
city-page-static:mow:ru
city-facts:mow
city-flight-derivatives:mow:ru:rub
city-flights:mow:led:ru:rub
city-calendar:mow:led:ru:rub:true:0:7

country-page-static:ru:ru
airline-page-static:su:en
```

**❌ Неправильно:**

```
city-page-static:MOW:ru      // ❌ IATA код в uppercase
City-Page-Static:mow:ru      // ❌ CamelCase
CITY-PAGE-STATIC:MOW:RU      // ❌ Все uppercase
```

**✅ Правильно:**

```
city-page-static:mow:ru      // ✅ все lowercase
```

### Cache Status Reporting

**Формат:** `layer1:status,layer2:status,...`

**Статусы:**

- `hit` — данные найдены в кеше
- `miss` — данные отсутствуют, построены из источника
- `skip` — слой пропущен (например, нет origin для flights)

**Пример:**

```
"cacheStatus": "static:hit,facts:hit,flight-derivatives:miss,flights:hit,calendar:skip"
```

### HTTP Cache-Control Headers

**Публичные данные:**

```
Cache-Control: public, s-maxage={ttl}, stale-while-revalidate={ttl*2}
X-Cache-Status: static:hit,facts:hit,flight-derivatives:miss
```

**Персонализированные данные:**

```
Cache-Control: private, max-age={ttl}
X-Cache-Status: flights:hit,calendar:miss
```

**Обоснование stale-while-revalidate:**

- CDN возвращает устаревшие данные клиенту мгновенно
- Параллельно обновляет кеш в фоне
- UX: нет задержек для пользователя
- Performance: снижение нагрузки на origin

---

## 3. Server-Side Enrichment

### Правило: Обогащение выполняется на сервере

**✅ Клиент получает готовые объекты:**

```typescript
{
  "origin": {
    "iataCode": "LED",
    "name": "Санкт-Петербург",
    "slug": "st-petersburg"
  },
  "airline": {
    "iataCode": "SU",
    "name": "Аэрофлот",
    "slug": "aeroflot"
  }
}
```

**❌ НЕ возвращаем простые коды:**

```typescript
{
  "origin": "LED",      // ❌
  "airline": "SU"       // ❌
}
```

### Сущности для обогащения

| Сущность | Поля | Источник |
|----------|------|----------|
| City | `iataCode`, `name`, `slug` | Cities collection |
| Airport | `iataCode`, `name`, `slug` | Airports collection |
| Airline | `iataCode`, `name`, `slug` | Airlines collection |
| Country | `isoCode`, `name`, `slug` | Countries collection |

### Оптимизация: Bulk Queries

**Принцип:** Собрать все уникальные коды → один запрос `WHERE IN`

```typescript
// ❌ Плохо: N запросов
for (const flight of flights) {
  const city = await payload.find({ collection: 'cities', where: { iataCode: { equals: flight.origin }}});
}

// ✅ Хорошо: 1 запрос
const uniqueCodes = [...new Set(flights.map(f => f.origin))];
const cities = await payload.find({ 
  collection: 'cities', 
  where: { iataCode: { in: uniqueCodes }},
  limit: uniqueCodes.length
});
```

### Timing: После формирования данных, перед возвратом

```
1. Fetch data from Travelpayouts API
2. Cache raw data in L1/L2
3. ✅ Enrich with CMS data (cities, airlines, airports)
4. Return enriched response to client
```

---

## 4. Локализация и валюта

### Правило: Явная передача locale и currency

**Query параметры (обязательные):**

- `locale` — язык интерфейса (валидация по `payload.config.localization`)
- `currency` — валюта цен (валидация через `app/api/v1/currencies.ts`)

**Поведение:**

- Все CMS запросы используют `locale` из параметра
- Все цены запрашиваются у Travelpayouts API в `currency` из параметра
- `meta.locale` и `meta.currency` отражают фактически использованные значения

**Кеширование:**

```
city-page-static:mow:ru       // разные ключи для разных locales
city-page-static:mow:en

city-flight-derivatives:mow:ru:rub     // разные ключи для locale + currency
city-flight-derivatives:mow:en:usd
```

### Валидация через page-request утилиту

**Утилита:** `cms/src/app/api/v1/page-request.ts`

Централизованная валидация всех параметров запроса страницы:

```typescript
import { parseAndValidatePageRequest } from '../../../page-request';
import { getPayload } from 'payload';
import config from '@/payload.config';

export async function GET(request: NextRequest, context: PageContext) {
  const { searchParams } = new URL(request.url);
  const payload = await getPayload({ config });
  
  // Валидация locale, currency, origin
  const parsedRequest = parseAndValidatePageRequest(searchParams, payload.config);
  
  if (parsedRequest.error) {
    return parsedRequest.error; // Возврат ошибки 400 с детальным сообщением
  }
  
  const { locale, currency, origin } = parsedRequest.params;
  
  // Использование валидированных параметров
  // ...
}
```

**Методы валидации:**

- `parseAndValidatePageRequest(searchParams, payloadConfig, options?)` — главная функция валидации
  - Валидирует `locale` против `payloadConfig.localization.locales`
  - Валидирует `currency` через `isValidCurrency()` из `currencies.ts`
  - Возвращает `{ params: { locale, currency, origin } }` или `{ error: NextResponse }`

- `getValidLocales(payloadConfig)` — получение списка поддерживаемых локалей
  - Источник: `payloadConfig.localization.locales`
  - Возвращает: `['ru', 'en']`

**Источники данных:**

| Параметр | Источник данных | Утилита валидации |
|----------|----------------|-------------------|
| `locale` | `cms/src/payload.config.ts` → `localization.locales` | `getValidLocales(payloadConfig)` |
| `currency` | `cms/src/app/api/v1/currencies.ts` → `currencyData` | `getValidCurrencies()`, `isValidCurrency(code)` |

**Поддерживаемые значения:**

- **Локали:** `ru` (default), `en`
- **Валюты:** `RUB` (default), `AMD`, `AZN`, `KGS`, `KZT`, `BYN`, `UAH`, `UZS`, `TRY`

> **Примечание:** Полный список валют с символами и названиями доступен через `getCurrencyByCode(code)` из `currencies.ts`

---

## 5. User Geolocation (для персонализированных данных)

### Рекомендация: Использовать userGeo для персонализации

**Применимость:** Endpoints с персонализированными данными (flights, routes и т.д.)

**Рекомендуемая структура:**

```typescript
interface UserGeo {
  success: boolean;      // true = geo определена, false = используется fallback
  iataCode: string;      // IATA код города (всегда присутствует)
  message: string;       // статус-сообщение
}
```

**Общая логика определения:**

```
1. Параметр в query (origin, location и т.д.)?
   ↓ ДА → success: true, detection источник: query param
   ↓ НЕТ
2. Определение по IP/headers?
   ↓ ДА → success: true, detection источник: geo service
   ↓ НЕТ
3. Fallback на default значение
   → success: false, использование системного значения
```

**Поведение при success: false:**

- Персонализированные блоки возвращают пустые данные или используют default
- `cacheStatus` может содержать `personalized-layer:skip`
- Статические данные возвращаются полностью

> **Примечание:** Конкретная реализация определяется в документации endpoint. Не все endpoints требуют geolocation.

---

## 6. Error Handling

### Правило: Унифицированная структура ошибок с пустым data

**Принцип:** При ошибке API возвращает полную структуру ответа, включая `data` с пустыми значениями. Это обеспечивает предсказуемую структуру для фронтенда и упрощает типизацию.

> **Важно:** Конкретная структура `data` для каждого endpoint описывается в его документации (например, [CITY_DATA_GET.md](./CITY_DATA_GET.md)). Здесь описаны только общие архитектурные правила.

**Успех:**

```json
{
  "success": true,
  "meta": {
    "locale": "ru",
    "currency": "RUB",
    "cacheStatus": "static:hit"
  },
  "data": {
    // Бизнес-данные endpoint
  }
}
```

**Ошибка (с пустым data):**

```json
{
  "success": false,
  "meta": {
    "locale": "ru",
    "currency": "RUB"
  },
  "error": {
    "code": "NOT_FOUND",
    "message": "Resource not found",
    "statusCode": 404
  },
  "data": {
    // Те же поля что в success, но с пустыми значениями
    // Объекты: null
    // Массивы: []
  }
}
```

### Обоснование подхода

**Преимущества возврата пустого data при ошибке:**

1. **Предсказуемая структура** — фронтенд всегда получает одинаковую форму ответа
2. **Упрощение типизации** — TypeScript типы не требуют conditional types или optional chaining
3. **Безопасность** — исключает runtime ошибки при деструктуризации
4. **Консистентность** — одна модель данных для success и error состояний
5. **Graceful degradation** — UI может отобразить layout с пустыми данными вместо полного краша

**Пример упрощения фронтенд кода:**

```typescript
// ✅ С пустым data в ошибке (безопасно)
const response = await fetch('/api/v1/cities/MOW/page');
const { success, data, error } = await response.json();

// Всегда можно обращаться к data без проверок
const flights = data.flights || [];  // Безопасно даже при ошибке

// ❌ Без data в ошибке (требует проверок)
const { success, data, error } = await response.json();

// Необходимы проверки перед каждым использованием
const flights = success ? data.flights : [];  // Требует conditional logic
```

### Правила формирования пустого data

**Типы пустых значений:**

- **Объекты** (pageData, facts и т.д.) → `null`
- **Массивы** (flights, airlines и т.д.) → `[]`
- **Примитивы** (строки, числа) → `null` или соответствующее дефолтное значение

**Принцип:** Структура `data` в error response должна точно повторять структуру success response, но с пустыми значениями.

> **Примечание:** Детальная структура пустого `data` для каждого endpoint указывается в его документации. Например, для City Page endpoint см. [CITY_DATA_GET.md](./CITY_DATA_GET.md), раздел "Error Handling".

### Стандартные коды ошибок

| HTTP Code | Error Code | Use Case |
|-----------|-----------|----------|
| 400 | `INVALID_PARAMETER` | Невалидные query параметры |
| 400 | `INVALID_LOCALE` | Неподдерживаемый locale |
| 400 | `INVALID_CURRENCY` | Неподдерживаемая валюта |
| 404 | `NOT_FOUND` | Сущность не найдена |
| 404 | `CITY_NOT_FOUND` | Город не найден |
| 404 | `COUNTRY_NOT_FOUND` | Страна не найдена |
| 404 | `AIRLINE_NOT_FOUND` | Авиакомпания не найдена |
| 500 | `INTERNAL_ERROR` | Внутренняя ошибка сервера |
| 502 | `UPSTREAM_ERROR` | Ошибка внешнего API (Travelpayouts) |
| 503 | `SERVICE_UNAVAILABLE` | Redis/MongoDB недоступны |

**Общий принцип:** Все поля в `data` заполняются пустыми значениями (null/[]). Исключение: при `502 UPSTREAM_ERROR` статические данные (pageData, pageGlobalData) могут быть заполнены если они были получены из CMS до ошибки внешнего API.

### HTTP Status Codes

**Правило:** HTTP статус = error.statusCode

```typescript
// Формирование ответа с ошибкой
return NextResponse.json(
  { 
    success: false, 
    meta: { locale, currency },
    error: { 
      code: 'NOT_FOUND', 
      message: 'Resource not found', 
      statusCode: 404 
    },
    data: emptyDataStructure  // Пустая структура согласно типу endpoint
  },
  { status: 404 }
);
```

### Реализация в утилитах

**Утилита для формирования error response:**

Расположение: `cms/src/app/api/v1/page-error-response.ts`

**Экспортируемые типы и функции:**

```typescript
// Типы кодов ошибок для page endpoints
export type PageErrorCode =
  | 'INVALID_PARAMETER'
  | 'INVALID_LOCALE'
  | 'INVALID_CURRENCY'
  | 'NOT_FOUND'
  | 'CITY_NOT_FOUND'
  | 'COUNTRY_NOT_FOUND'
  | 'AIRLINE_NOT_FOUND'
  | 'AIRPORT_NOT_FOUND'
  | 'INTERNAL_ERROR'
  | 'UPSTREAM_ERROR'
  | 'SERVICE_UNAVAILABLE';

// Опции для формирования error response
export interface PageErrorResponseOptions<T> {
  code: PageErrorCode;
  message: string;
  statusCode: number;
  meta: Record<string, any>;
  emptyDataStructure: T;  // Пустая структура data согласно типу endpoint
}

// Главная функция формирования error response
export function pageErrorResponse<T>(options: PageErrorResponseOptions<T>): NextResponse
```

**Пример использования:**

```typescript
import { pageErrorResponse } from '../../../page-error-response';

// Пример 1: Город не найден
if (!cityDoc) {
  return pageErrorResponse({
    code: 'CITY_NOT_FOUND',
    message: `City ${cityCode} not found`,
    statusCode: 404,
    meta: { locale, currency, cityCode },
    emptyDataStructure: {
      pageData: null,
      pageGlobalData: null,
      facts: null,
      directFlightsToCity: [],
      airports: [],
      flights: [],
      airlines: [],
      calendar: null,
    },
  });
}

// Пример 2: Использование helper-функции для создания пустой структуры
function createEmptyPageData(): CityPageData {
  return {
    pageData: null,
    pageGlobalData: null,
    facts: null,
    directFlightsToCity: [],
    airports: [],
    flights: [],
    airlines: [],
    calendar: null,
  };
}

if (!cityDoc) {
  return pageErrorResponse({
    code: 'CITY_NOT_FOUND',
    message: `City ${cityCode} not found`,
    statusCode: 404,
    meta: { locale, currency, cityCode },
    emptyDataStructure: createEmptyPageData(),
  });
}
```

> **Примечание:** Структура `emptyDataStructure` должна точно соответствовать типу `data` в success response. Детали см. в документации конкретного endpoint.

### TypeScript типизация

**Generic Error Response с data:**

```typescript
interface ApiErrorResponse<T> {
  success: false;
  meta: ResponseMeta;
  error: {
    code: PageErrorCode;  // Используем PageErrorCode из page-error-response.ts
    message: string;
    statusCode: number;
    details?: Record<string, any>;
  };
  data: T;  // Пустая структура того же типа что и в success
}

interface ApiSuccessResponse<T> {
  success: true;
  meta: ResponseMeta;
  data: T;
}

type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse<T>;
```

**Принцип типизации data:**

- Объекты в data должны быть `Type | null`
- Массивы в data должны быть `Type[]` (всегда массив, пустой при ошибке)
- Примитивы должны быть nullable: `string | null`, `number | null`

**Type Guards для работы с response:**

```typescript
function isSuccessResponse<T>(response: ApiResponse<T>): response is ApiSuccessResponse<T> {
  return response.success === true;
}

function isErrorResponse<T>(response: ApiResponse<T>): response is ApiErrorResponse<T> {
  return response.success === false;
}

// Использование
const response: ApiResponse<PageDataType> = await fetchPage();

if (isSuccessResponse(response)) {
  // TypeScript знает что data заполнена
  console.log(response.data.pageData.name);
} else {
  // TypeScript знает что это error, но data всё равно присутствует
  console.log(response.error.message);
  console.log(response.data.flights);  // Пустой массив []
}
```

> **Примечание:** Конкретные типы `PageDataType` для каждого endpoint определяются в его документации.

---

## 7. API Versioning

### Правило: Версия в URL Path

**Формат:** `/api/v{N}/{resource}`

**Текущая версия:** `v1`

**Примеры:**

```
/api/v1/cities/MOW/page
/api/v1/countries/RU/page
/api/v1/airlines/SU/page
```

### Стратегия версионирования

- **Breaking changes** → новая версия (v2, v3, ...)
- **Non-breaking changes** → текущая версия
- **Deprecation**: минимум 6 месяцев warning period

**Breaking changes:**

- Изменение структуры response (удаление полей, изменение типов)
- Изменение обязательных параметров
- Изменение поведения endpoint

**Non-breaking changes:**

- Добавление новых опциональных полей
- Добавление новых опциональных параметров
- Улучшение performance

---

## 8. Shared Utilities и Pipeline Architecture

### Принцип: Приоритет общих утилит перед специфичными

**Правило использования утилит:**

1. **Всегда используйте общие утилиты** из корня `/api/v1/` для стандартных задач
2. **Создавайте entity-specific утилиты** только для уникальной domain-логики конкретной сущности
3. **Не дублируйте код** — если функционал повторяется в нескольких entity-specific утилитах, выносите в общие

**Критерии для entity-specific утилит:**

- ✅ Уникальная бизнес-логика (например, `aggregateCityFacts` для cities)
- ✅ Специфичная трансформация данных (например, `classifyFlightsByRouteType`)
- ✅ Domain-specific вычисления (например, `aggregatePopularRoutes` для airlines)

**Примеры неправильного использования:**

- ❌ Создание `cities/utils/validate-locale.ts` — используйте `page-request.ts`
- ❌ Создание `airlines/utils/format-response.ts` — используйте `page-response.ts`
- ❌ Создание `countries/utils/build-cache-key.ts` — используйте `cache-status.ts`

---

### 8.1. Базовые утилиты (обязательны для всех endpoints)

Расположение: `cms/src/app/api/v1/`

#### page-request.ts (валидация параметров)

**Назначение:** Централизованная валидация всех параметров page-запросов

**Функции:**

```typescript
// Главная функция валидации (используется в каждом endpoint)
parseAndValidatePageRequest(
  searchParams: URLSearchParams, 
  payloadConfig: PayloadConfig, 
  options?: ParsePageRequestOptions
): ParsePageRequestResult

// Вспомогательная функция для получения списка локалей
getValidLocales(payloadConfig: PayloadConfig): string[]
```

**Интерфейсы:**

```typescript
interface PageRequestParams {
  locale: string;
  currency: string;
  origin?: string;  // опционально
}

interface ParsePageRequestResult {
  params?: PageRequestParams;
  error?: NextResponse;
}

interface ParsePageRequestOptions {
  disableCurrency?: boolean;    // не требовать currency (для статических endpoints)
  defaultCurrency?: string;     // дефолтная валюта если не указана
}
```

**Источники данных:**

- Локали: `payloadConfig.localization.locales` (ru, en)
- Валюты: `currencies.ts` → `currencyData` (RUB, AMD, AZN, KGS, KZT, BYN, UAH, UZS, TRY)

**Пример использования:**

```typescript
import { parseAndValidatePageRequest } from '../../../page-request';
import config from '@/payload.config';

const parsedRequest = parseAndValidatePageRequest(searchParams, config);

if (parsedRequest.error) {
  return parsedRequest.error;  // 400 Bad Request с деталями ошибки
}

const { locale, currency, origin } = parsedRequest.params;
```

---

#### page-response.ts (форматирование ответов)

**Назначение:** Формирование успешных ответов с Cache-Control заголовками

**Функции:**

```typescript
pageSuccessResponse<T>(
  data: T, 
  options: PageSuccessResponseOptions
): NextResponse
```

**Интерфейсы:**

```typescript
interface PageSuccessResponseOptions {
  ttlSeconds: number;       // TTL для HTTP Cache-Control
  cacheStatus: string;      // статус кеширования (например, "static:hit redis:miss")
  vary?: string[];          // заголовки для Vary (опционально)
}
```

**Формат ответа:**

```json
{
  "success": true,
  "meta": {
    "cacheStatus": "static:hit redis:hit",
    // + остальные поля meta из data
  },
  "data": { /* бизнес-данные */ }
}
```

**HTTP заголовки:**

- Public данные: `Cache-Control: public, s-maxage={ttl}, stale-while-revalidate={ttl*2}`
- Private данные: `Cache-Control: private, max-age={ttl}`
- `X-Cache-Status: {cacheStatus}`

**Пример использования:**

```typescript
import { pageSuccessResponse } from '../../../page-response';
import { HTTP_CACHE_TTL } from '../../../travelpayouts/utils';

return pageSuccessResponse(responseData, {
  ttlSeconds: HTTP_CACHE_TTL.STATIC,
  cacheStatus: buildCacheStatus([
    { key: 'static', value: 'hit' },
    { key: 'redis', value: 'hit' }
  ])
});
```

---

#### cache-status.ts (статус кеширования)

**Назначение:** Построение строки статуса кеширования для `meta.cacheStatus`

**Функции:**

```typescript
buildCacheStatus(
  parts: CacheStatusPart[], 
  options?: { separator?: string }
): string
```

**Интерфейсы:**

```typescript
interface CacheStatusPart {
  key: string;                    // название слоя (static, redis, facts и т.д.)
  value: 'hit' | 'miss' | 'n/a';  // статус
}

type CacheValue = 'hit' | 'miss' | 'n/a';
```

**Пример использования:**

```typescript
import { buildCacheStatus } from '../../../cache-status';

const status = buildCacheStatus([
  { key: 'static', value: staticCached ? 'hit' : 'miss' },
  { key: 'facts', value: factsCached ? 'hit' : 'miss' },
  { key: 'flights', value: origin ? (flightsCached ? 'hit' : 'miss') : 'n/a' }
]);

// Результат: "static:hit facts:hit flights:n/a"
```

---

#### page-static.ts (CMS запросы и L1 кеширование)

**Назначение:** Универсальные функции для работы со статическими данными из CMS

**Функции кеширования:**

```typescript
// Generic L1 cache wrapper
getOrBuildStaticData<T>(options: GetOrBuildStaticDataOptions<T>): Promise<T>
```

**CMS запросы:**

```typescript
findAirlineByCode(payload: Payload, airlineCode: string, locale: string): Promise<Airline | null>
findCityByCode(payload: Payload, cityCode: string, locale: string): Promise<City | null>
findCountryByCode(payload: Payload, countryCode: string, locale: string, depth?: number): Promise<Country | null>
findPageGlobal(payload: Payload, slug: string, locale: string): Promise<any>
```

**Трансформация документов:**

```typescript
buildAirlinePageData(airlineDoc: Airline): object
buildCityPageData(cityDoc: City): object
buildCountryPageData(countryDoc: Country, airportIataCodes: string[]): object
```

**Вспомогательные:**

```typescript
getCountryAirportIataCodes(payload: Payload, countryDoc: Country, locale: string): Promise<string[]>
```

**Интерфейсы:**

```typescript
interface GetOrBuildStaticDataOptions<T> {
  key: string;                    // Redis ключ (lowercase)
  ttlSeconds: number;             // TTL для L1 кеша
  buildData: () => Promise<T>;    // функция построения данных при miss
}
```

**Пример использования:**

```typescript
import { getOrBuildStaticData, findCityByCode, buildCityPageData } from '../../../page-static';

const { data: pageData, cached: staticCached } = await getOrBuildStaticData({
  key: `city-page-static:${cityCode.toLowerCase()}:${locale}`,
  ttlSeconds: HTTP_CACHE_TTL.STATIC,
  buildData: async () => {
    const cityDoc = await findCityByCode(payload, cityCode, locale);
    if (!cityDoc) throw new Error('City not found');
    return buildCityPageData(cityDoc);
  }
});
```

---

#### currencies.ts (справочник валют)

**Назначение:** Валидация и данные поддерживаемых валют

**Константы:**

```typescript
currencyData: CurrencyData[]  // Массив из 9 поддерживаемых валют
```

**Функции:**

```typescript
getValidCurrencies(): string[]                          // ['RUB', 'AMD', 'AZN', ...]
isValidCurrency(code: string): boolean                  // Проверка валидности
getCurrencyByCode(code: string): CurrencyData | undefined  // Получение данных
```

**Интерфейсы:**

```typescript
interface CurrencyData {
  name: string;    // "Russian Ruble"
  code: string;    // "RUB"
  symbol: string;  // "₽"
}
```

**Поддерживаемые валюты:** RUB, AMD, AZN, KGS, KZT, BYN, UAH, UZS, TRY

**Используется в:** `page-request.ts` для валидации параметра `currency`

---

#### travelpayouts/utils.ts (внешний API и общие helpers)

**Назначение:** Функции для работы с Travelpayouts API и общие HTTP-утилиты

**Обработка ошибок:**

```typescript
errorResponse(
  code: ErrorCode, 
  message: string, 
  status?: number
): NextResponse
```

**Форматирование ответов (для Travelpayouts proxy endpoints):**

```typescript
cachedResponse<T>(
  data: T, 
  ttlSeconds: number, 
  meta?: Record<string, any>
): NextResponse
```

**Парсинг параметров:**

```typescript
parseOriginFromRequest(searchParams: URLSearchParams, headers: Headers): OriginResult
parseCommonFlightParams(searchParams: URLSearchParams): CommonFlightParams
```

**Константы TTL:**

```typescript
HTTP_CACHE_TTL: {
  STATIC: number;        // 604800 (7 дней)
  FACTS: number;         // 2592000 (30 дней)
  FLIGHTS: number;       // 172800 (48 часов)
  DEFAULT: number;       // 172800 (48 часов)
}
```

**Типы:**

```typescript
type ErrorCode = 'INVALID_REQUEST' | 'NOT_FOUND' | 'SERVER_ERROR' | 'SERVICE_UNAVAILABLE';

interface OriginResult {
  origin: string | null;
  source: 'query' | 'geo' | 'default';
}

interface CommonFlightParams {
  currency: string;
  locale: string;
  limit: number;
}
```

**Пример использования:**

```typescript
import { errorResponse, HTTP_CACHE_TTL, parseOriginFromRequest } from '../../../travelpayouts/utils';

// Для Travelpayouts proxy endpoints (не page endpoints)
const aviasalesData = await fetchFromAviasales(params);
if (!aviasalesData) {
  return errorResponse('UPSTREAM_ERROR', 'Failed to fetch data from Aviasales API', 502);
}

// Константы TTL используются в page endpoints
const ttl = HTTP_CACHE_TTL.STATIC;
```

> **Важно:** Для page endpoints используйте `pageErrorResponse` из `page-error-response.ts`, который включает пустую структуру data.

---

#### page-error-response.ts (обработка ошибок для page endpoints)

**Назначение:** Формирование error-ответов с пустой структурой data для page endpoints

**Типы:**

```typescript
type PageErrorCode = 
  | 'INVALID_PARAMETER'       // Невалидные параметры запроса
  | 'INVALID_LOCALE'          // Неподдерживаемая локаль
  | 'INVALID_CURRENCY'        // Неподдерживаемая валюта
  | 'NOT_FOUND'               // Общая 404 ошибка
  | 'CITY_NOT_FOUND'          // Город не найден
  | 'COUNTRY_NOT_FOUND'       // Страна не найдена
  | 'AIRLINE_NOT_FOUND'       // Авиакомпания не найдена
  | 'AIRPORT_NOT_FOUND'       // Аэропорт не найден
  | 'INTERNAL_ERROR'          // Внутренняя ошибка сервера
  | 'UPSTREAM_ERROR'          // Ошибка внешнего API
  | 'SERVICE_UNAVAILABLE';    // Сервис временно недоступен
```

**Функции:**

```typescript
pageErrorResponse<T>(options: PageErrorResponseOptions<T>): NextResponse
```

**Интерфейсы:**

```typescript
interface PageErrorResponseOptions<T> {
  code: PageErrorCode;
  message: string;
  statusCode: number;
  meta: Record<string, any>;
  emptyDataStructure: T;  // Пустая структура соответствующая типу endpoint
}
```

**Формат ответа:**

```json
{
  "success": false,
  "meta": {
    "cacheStatus": "n/a",
    // + дополнительные поля meta
  },
  "error": {
    "code": "CITY_NOT_FOUND",
    "message": "City MOW not found",
    "statusCode": 404
  },
  "data": {
    "pageData": null,
    "flights": [],
    "calendar": null
    // Структура соответствует успешному ответу endpoint
  }
}
```

**Пример использования (с inline структурой):**

```typescript
import { pageErrorResponse } from '../../../page-error-response';

const cityDoc = await findCityByCode(payload, cityCode, locale);
if (!cityDoc) {
  return pageErrorResponse({
    code: 'CITY_NOT_FOUND',
    message: `City ${cityCode} not found`,
    statusCode: 404,
    meta: { cacheStatus: 'n/a' },
    emptyDataStructure: {
      pageData: null,
      flights: [],
      calendar: null,
      facts: null
    }
  });
}
```

**Пример с helper-функцией:**

```typescript
import { pageErrorResponse } from '../../../page-error-response';

// Helper для создания пустой структуры
function createEmptyPageData() {
  return {
    pageData: null,
    flights: [],
    calendar: null,
    facts: null
  };
}

if (!cityDoc) {
  return pageErrorResponse({
    code: 'CITY_NOT_FOUND',
    message: `City ${cityCode} not found`,
    statusCode: 404,
    meta: { cacheStatus: 'n/a' },
    emptyDataStructure: createEmptyPageData()
  });
}
```

> **Важно:** Структура `emptyDataStructure` должна точно соответствовать структуре `data` в успешном ответе endpoint (с null для объектов и [] для массивов).

---

#### page-cache-utils.ts (паттерны кеширования)

**Назначение:** Универсальные паттерны для работы с кешем

**Функции:**

```typescript
// Cache-Aside Pattern с hit tracking
getCachedOrBuild<T>(
  cacheManager: CacheManager,
  options: CacheAsideOptions<T>
): Promise<CacheLayerResult<T>>

// Legacy wrapper для совместимости с page-static.ts
getOrBuildData<T>(
  options: GetOrBuildOptions<T>
): Promise<T | null>
```

**Интерфейсы:**

```typescript
interface CacheAsideOptions<T> {
  key: string;              // Ключ кеша (lowercase)
  ttl: number;              // TTL в секундах
  onMiss: () => Promise<T>; // Функция построения при miss
  logLabel?: string;        // Label для логирования
}

interface CacheLayerResult<T> {
  data: T;        // Данные (из кеша или построенные)
  hit: boolean;   // true = cache hit, false = cache miss + build
}
```

**Пример использования:**

```typescript
import { getCachedOrBuild } from '../../../page-cache-utils';
import { cacheManager } from '@/integrations/travelpayouts/core/cache-manager';

const calendarLayer = await getCachedOrBuild(cacheManager, {
  key: `route-calendar:${origin}:${destination}:${locale}:${currency}`,
  ttl: CACHE_TTL.CALENDAR,
  logLabel: 'route-page',
  onMiss: async () => {
    const result = await aviasalesProvider.getGroupedPrices({...});
    return result.data;
  }
});

const calendar = calendarLayer.data;
const isCached = calendarLayer.hit; // для cacheStatus
```

**Преимущества:**

- Единый паттерн для всех кеш-операций
- Автоматический tracking cache hit/miss
- Упрощенное логирование

---

#### flight-date-utils.ts (работа с датами)

**Назначение:** Утилиты для работы с датами в контексте рейсов

**Функции:**

```typescript
// Получить окно следующих 7 дней
getNext7DaysWindow(): Next7DaysWindow

// Текущий месяц в формате YYYY-MM
getCurrentMonthString(): string

// Фильтровать рейсы по 7-дневному окну
filterFlightsBy7DayWindow(flights: NormalizedFlight[]): NormalizedFlight[]

// Нормализовать departure_at из query params
normalizeDepartureMonth(searchParams: URLSearchParams): string

// Фильтровать рейсы по месяцу
filterFlightsByMonth(flights: NormalizedFlight[], yearMonth: string): NormalizedFlight[]

// Вспомогательные функции
getMonthStartDate(yearMonth: string): Date
getMonthEndDate(yearMonth: string): Date
isDateInMonth(dateStr: string, yearMonth: string): boolean
```

**Интерфейсы:**

```typescript
interface Next7DaysWindow {
  todayStr: string;           // YYYY-MM-DD
  sevenDaysLaterStr: string;  // YYYY-MM-DD
  today: Date;
  sevenDaysLater: Date;
}
```

**Пример использования:**

```typescript
import { getNext7DaysWindow, filterFlightsBy7DayWindow, getCurrentMonthString } from '../../../flight-date-utils';

// Получить окно для следующих 7 дней
const { todayStr, sevenDaysLaterStr } = getNext7DaysWindow();

// Получить текущий месяц для API запроса
const departureMonth = getCurrentMonthString(); // "2026-02"

// Фильтровать рейсы
const allFlights = await aviasalesProvider.getPricesForDates({
  departure_at: departureMonth, ...
});
const next7Days = filterFlightsBy7DayWindow(allFlights);
```

---

#### page-calendar-fetch.ts (календарь цен)

**Назначение:** Стандартизация получения и обработки календаря цен

**Функции:**

```typescript
// Рассчитать статистику по календарю
calculateCalendarStats(prices: NormalizedCalendarPrice[]): CalendarStats

// Получить календарь с API + stats
fetchCalendarWithStats(
  aviasalesProvider: AviasalesProvider,
  options: FetchCalendarOptions
): Promise<CalendarData | null>

// Агрегировать несколько календарей (для countries)
aggregateCalendars(
  calendars: Array<{success: boolean; data?: NormalizedCalendarPrice[]}>
): CalendarData

// Создать пустой календарь
createEmptyCalendar(): CalendarData
```

**Интерфейсы:**

```typescript
interface CalendarStats {
  minPrice: number | null;
  maxPrice: number | null;
  avgPrice: number | null;
  minDuration: number | null;    // В минутах
  avgDuration: number | null;    // В минутах
  maxDuration: number | null;    // В минутах
  daysWithPrices: number;
}

interface CalendarData {
  data: NormalizedCalendarPrice[];
  stats: CalendarStats;
}
```

**Пример использования:**

```typescript
import { fetchCalendarWithStats } from '../../../page-calendar-fetch';

const calendar = await fetchCalendarWithStats(aviasalesProvider, {
  origin: 'MOW',
  destination: 'LED',
  departureAt: '2026-03',
  locale: 'ru',
  currency: 'RUB',
  direct: false
});

if (calendar) {
  console.log('Min price:', calendar.stats.minPrice);
  console.log('Avg duration:', calendar.stats.avgDuration, 'min');
}
```

**Изменения в структуре:**

- ✅ Добавлены `minDuration`, `avgDuration`, `maxDuration` в stats
- ✅ Удалено поле `groupBy` из stats (не нужно)

---

#### page-facts-l2.ts (MongoDB L2 fallback для facts)

**Назначение:** Универсальный паттерн для получения facts с L2 fallback на MongoDB

**Функции:**

```typescript
getFactsWithL2<TFacts>(
  options: GetFactsWithL2Options<TFacts>
): Promise<FactsL2Result<TFacts>>
```

**Интерфейсы:**

```typescript
interface FactsL2Result<TFacts> {
  data: TFacts | null;
  source: 'redis' | 'mongo' | 'api' | 'none';
}

interface GetFactsWithL2Options<TFacts> {
  payload: Payload;
  cacheManager: CacheManager;
  factsCacheKey: string;
  factsTTL: number;
  collection: string;
  entityCode: string;
  buildWhereClause: (entityCode: string) => any;
  restoreFromStats: (stats: any) => TFacts;
  buildFromAPI: () => Promise<TFacts | null>;
  updateMongoDB: (docId: string | number, facts: TFacts) => Promise<void>;
  logLabel: string;
}
```

**Pipeline:**

1. Проверить Redis L1
2. Если miss → проверить MongoDB L2
3. Если в MongoDB свежие данные → восстановить в Redis
4. Если устаревшие/отсутствуют → построить из API
5. Обновить MongoDB и закешировать в Redis

**Пример использования:**

```typescript
import { getFactsWithL2 } from '../../../page-facts-l2';

const factsResult = await getFactsWithL2<CityFacts>({
  payload,
  cacheManager,
  factsCacheKey: `city-facts:${cityCode}`,
  factsTTL: CACHE_TTL.FACTS,
  collection: 'cities',
  entityCode: cityCode,
  buildWhereClause: (code) => ({ iataCode: { equals: code } }),
  restoreFromStats: (stats) => ({
    directFlightsToCity: stats.directFlightsToCity || 0,
    citiesToCity: stats.citiesToCity || 0,
    airportsCount: stats.airportsCount || 0,
    lastUpdated: stats.factsLastUpdated
  }),
  buildFromAPI: async () => {
    const flights = await aviasalesProvider.getPricesForDates({...});
    return aggregateFacts(flights);
  },
  updateMongoDB: async (docId, facts) => {
    await payload.update({
      collection: 'cities',
      id: docId,
      data: { statistics: {...facts, factsLastUpdated: facts.lastUpdated} }
    });
  },
  logLabel: 'city-page'
});

const facts = factsResult.data;
const source = factsResult.source; // Для отладки
```

**Преимущества:**

- Убирает 120+ строк дублированного кода
- Универсален для cities, countries и других сущностей
- Единый pipeline с прозрачным источником данных

---

#### flight-aggregations.ts (агрегация данных из рейсов)

**Назначение:** Стандартизация агрегации аэропортов, городов, стран и авиакомпаний с ценами

**Функции:**

```typescript
// Извлечь уникальные IATA коды авиакомпаний
extractUniqueAirlineCodes(flights: NormalizedFlight[] | EnrichedFlight[]): string[]

// Агрегировать аэропорты с минимальными ценами
aggregateAirportsWithPrice(
  flights: NormalizedFlight[] | EnrichedFlight[],
  airportCodes?: string[]
): AirportWithMinPrice[]

// Агрегировать города с минимальными ценами
aggregateCitiesWithPrice(
  flights: NormalizedFlight[] | EnrichedFlight[]
): CityWithMinPrice[]

// Агрегировать страны с минимальными ценами
aggregateCountriesWithPrice(
  flights: NormalizedFlight[] | EnrichedFlight[],
  cityToCountryMap: Map<string, string>
): CountryWithMinPrice[]

// Групповая агрегация (оптимизация - один проход)
aggregateFlightData(
  flights: NormalizedFlight[] | EnrichedFlight[],
  cityToCountryMap?: Map<string, string>
): { cities, airports, airlines, countries? }
```

**Интерфейсы:**

```typescript
interface AirportWithMinPrice {
  iataCode: string;
  minPrice: number | null;  // null если нет рейсов (при использовании airportCodes)
}

interface CityWithMinPrice {
  iataCode: string;
  minPrice: number;
}

interface CountryWithMinPrice {
  isoCode: string;
  minPrice: number;
}
```

**Пример использования:**

```typescript
import { aggregateFlightData, extractUniqueAirlineCodes } from '../../../flight-aggregations';

// Групповая агрегация (оптимизировано - один проход)
const cityCountryMap = new Map([['LED', 'RU'], ['IST', 'TR']]);
const aggregated = aggregateFlightData(flights, cityCountryMap);

// aggregated = {
//   cities: [{ iataCode: 'LED', minPrice: 5000 }],
//   airports: [{ iataCode: 'SVO', minPrice: 5500 }],
//   airlines: ['SU', 'S7'],
//   countries: [{ isoCode: 'RU', minPrice: 5000 }]
// }

// Или раздельно
const airlineCodes = extractUniqueAirlineCodes(flights);
```

**Преимущества:**

- Работает с NormalizedFlight и EnrichedFlight
- Автоматическая сортировка по цене
- Оптимизированная групповая агрегация
- Заменяет дублированные функции из cities/utils и countries/utils

---

### 8.2. Entity-Specific утилиты (domain-логика)

Расположение: `cms/src/app/api/v1/{entity}/utils/`

**Правило:** Создаются только для уникальной бизнес-логики конкретной сущности

#### cities/utils/ (агрегация и классификация городов)

```typescript
// Агрегация фактов о городе из рейсов
aggregateCityFacts(flights: FlightWithPrice[]): CityFacts

// Классификация рейсов по типу маршрута (из города, в город, с пересадками)
classifyFlightsByRouteType(flights: FlightWithPrice[], cityCode: string): ClassifiedFlightsResult

// Извлечение уникальных авиакомпаний
extractUniqueAirlines(flights: FlightWithPrice[]): string[]

// Обогащение вторичных данных (directFlightsToCity, airports)
aggregateSecondaryData(classifiedFlights, cityCode, locale): Promise<SecondaryData>

// Группировка рейсов по дням недели
aggregateByWeekday(flights: FlightWithPrice[], locale: string): WeekdayData[]

// Перевод названий дней недели
translateWeekday(weekdayEn: string, locale: string): string

// Построение справочников (airlines, cities, countries, airports)
buildRefs(payload, flights, locale): Promise<RefsData>
```

#### countries/utils/ (агрегация данных стран)

```typescript
// Агрегация фактов о стране
aggregateCountryFacts(flights: FlightWithPrice[]): CountryFacts

// Группировка прямых рейсов
aggregateDirectFlights(flights: FlightWithPrice[], countryAirports: string[]): DirectFlightData[]

// Агрегация по аэропортам
aggregateAirports(flights: FlightWithPrice[], countryAirports: string[]): AirportSummary[]

// Группировка по дням недели (аналогично cities)
aggregateByWeekday(flights: FlightWithPrice[], locale: string): WeekdayData[]

// Группировка для календаря
aggregateCalendar(flights: FlightWithPrice[]): CalendarData[]

// Извлечение авиакомпаний (аналогично cities)
extractUniqueAirlines(flights: FlightWithPrice[]): string[]

// Построение справочников
buildCountryPageRefs(payload, flights, locale): Promise<CountryPageRefs>
```

#### airlines/utils/ (агрегация данных авиакомпаний)

```typescript
// Популярные маршруты авиакомпании
aggregatePopularRoutes(flights: FlightWithPrice[], limit: number): PopularRoute[]

// Города назначения
aggregateDestinationCities(flights: FlightWithPrice[]): string[]

// Страны назначения
aggregateDestinationCountries(flights: FlightWithPrice[]): string[]
```

**Примечание:** Если функция повторяется в нескольких entity-specific директориях (например, `extractUniqueAirlines`, `aggregateByWeekday`), рассмотрите возможность вынесения в общие утилиты.

---

### 8.3. Стандартный паттерн импортов

**Для page endpoint (airlines, cities, countries):**

```typescript
// ===== ОБЯЗАТЕЛЬНЫЕ ОБЩИЕ УТИЛИТЫ =====
import { HTTP_CACHE_TTL } from '../../../travelpayouts/utils';
import { parseAndValidatePageRequest } from '../../../page-request';
import { pageSuccessResponse } from '../../../page-response';
import { pageErrorResponse } from '../../../page-error-response';
import { buildCacheStatus } from '../../../cache-status';

// ===== КЕШИРОВАНИЕ =====
import { cacheManager } from '@/integrations/travelpayouts/core/cache-manager';
import { getCachedOrBuild } from '../../../page-cache-utils';

// ===== CMS QUERIES + CACHING =====
import {
  getOrBuildStaticData,
  findCityByCode,           // или findCountryByCode, findAirlineByCode
  buildCityPageData,        // или buildCountryPageData, buildAirlinePageData
  findPageGlobal,
} from '../../../page-static';

// ===== РАБОТА С ДАТАМИ =====
import {
  getNext7DaysWindow,
  getCurrentMonthString,
  filterFlightsBy7DayWindow,
  normalizeDepartureMonth
} from '../../../flight-date-utils';

// ===== КАЛЕНДАРЬ =====
import {
  fetchCalendarWithStats,
  aggregateCalendars,        // для countries с multiple destinations
  createEmptyCalendar
} from '../../../page-calendar-fetch';

// ===== FACTS L2 FALLBACK =====
import { getFactsWithL2 } from '../../../page-facts-l2';

// ===== АГРЕГАЦИЯ ДАННЫХ ИЗ РЕЙСОВ =====
import {
  extractUniqueAirlineCodes,
  aggregateAirportsWithPrice,
  aggregateCitiesWithPrice,
  aggregateCountriesWithPrice,
  aggregateFlightData          // оптимизированная групповая агрегация
} from '../../../flight-aggregations';

// ===== ENTITY-SPECIFIC УТИЛИТЫ =====
import {
  aggregateCityFacts,       // специфичная domain-логика
  classifyFlightsByRouteType,
  buildRefs,
  // ...
} from '../../utils';

// ===== TYPES =====
import type { CityFacts, SecondaryData } from '../../types';
import type { NormalizedFlight } from '@/integrations/travelpayouts/providers/aviasales/types';
```

**Для Travelpayouts proxy endpoint:**

```typescript
// Только travelpayouts/utils — не импортируйте page-* утилиты
import {
  errorResponse,
  cachedResponse,
  parseOriginFromRequest,
  parseCommonFlightParams,
  HTTP_CACHE_TTL
} from '../../utils';  // или '../utils' в зависимости от уровня вложенности
```

---

### 8.4. Унифицированный Pipeline для Page Endpoints

**Этапы обработки запроса:**

```
1. parseAndValidatePageRequest
   ↓ (валидация locale, currency, origin)
2. getOrBuildStaticData (L1 → CMS → L1)
   ↓ (pageData, pageGlobalData)
3. getOrBuildFacts (L1 → L2 → Travelpayouts API → L2 → L1)
   ↓ (aggregated statistics)
4. getOrBuildFlightDerivatives (L1 → Travelpayouts API → L1)
   ↓ (directFlightsToCity, airports)
5. getOrBuildFlights (if origin provided)
   ↓ (персонализированные рейсы)
6. getOrBuildCalendar (if origin provided)
   ↓ (календарь цен)
7. enrichAllData
   ↓ (server-side enrichment IATA → objects)
8. buildResponse
   ↓ (wrapper: meta + data)
9. pageSuccessResponse
   ↓ (Cache-Control + X-Cache-Status headers)
10. Return NextResponse
```

**Используемые утилиты по этапам:**

| Этап | Утилита | Файл |
|------|---------|------|
| 1 | `parseAndValidatePageRequest` | page-request.ts |
| 2 | `getOrBuildStaticData`, `find*ByCode`, `build*PageData` | page-static.ts |
| 3-6 | Entity-specific aggregation functions | {entity}/utils/ |
| 7 | Entity-specific enrichment functions | {entity}/utils/ |
| 8 | `buildCacheStatus` | cache-status.ts |
| 9 | `pageSuccessResponse` | page-response.ts |
| Ошибки | `pageErrorResponse` | page-error-response.ts |

---

### 8.5. Рекомендации по созданию новых утилит

**✅ Создавайте общую утилиту когда:**

- Функционал используется в 2+ endpoints разных сущностей
- Логика универсальна (валидация, кеширование, форматирование)
- Не привязана к domain-логике конкретной сущности

**✅ Создавайте entity-specific утилиту когда:**

- Уникальная бизнес-логика для одной сущности
- Специфичные вычисления или агрегации
- Трансформации данных, специфичные для entity

**❌ Не создавайте дублирующие утилиты:**

- Если функция уже есть в общих утилитах — используйте её
- Если функция повторяется в 2+ entity-specific — вынесите в общие
- Не создавайте "обертки" вокруг общих утилит без явной необходимости

**Примеры рефакторинга:**

```typescript
// ❌ ПЛОХО: Дублирование в cities/utils и countries/utils
// cities/utils/extract-airlines.ts
export function extractUniqueAirlines(flights) { ... }

// countries/utils/extract-airlines.ts
export function extractUniqueAirlines(flights) { ... }  // идентичный код

// ✅ ХОРОШО: Вынесли в общие утилиты
// api/v1/flight-aggregations.ts
export function extractUniqueAirlines(flights) { ... }

// cities/utils/index.ts и countries/utils/index.ts
import { extractUniqueAirlines } from '../../flight-aggregations';
export { extractUniqueAirlines };
```

---

### 8.6. Краткий справочник утилит

**Общие утилиты для всех endpoints:**

| Утилита | Файл | Основные функции | Когда использовать |
|---------|------|------------------|-------------------|
| **Валидация** | `page-request.ts` | `parseAndValidatePageRequest`<br/>`getValidLocales` | Валидация параметров в каждом page endpoint |
| **Успешные ответы** | `page-response.ts` | `pageSuccessResponse` | Формирование успешного ответа с Cache-Control |
| **Ошибки (page)** | `page-error-response.ts` | `pageErrorResponse` | Формирование error ответа с пустой структурой data |
| **Статус кеша** | `cache-status.ts` | `buildCacheStatus` | Построение строки `meta.cacheStatus` |
| **Паттерны кеширования** | `page-cache-utils.ts` | `getCachedOrBuild`<br/>`getOrBuildData` | Cache-Aside Pattern с hit tracking |
| **CMS + кеш** | `page-static.ts` | `getOrBuildStaticData`<br/>`find*ByCode`<br/>`build*PageData` | CMS-запросы и L1 кеширование статики |
| **Работа с датами** | `flight-date-utils.ts` | `getNext7DaysWindow`<br/>`getCurrentMonthString`<br/>`filterFlightsBy7DayWindow`<br/>`normalizeDepartureMonth` | Утилиты для работы с датами рейсов |
| **Календарь цен** | `page-calendar-fetch.ts` | `fetchCalendarWithStats`<br/>`aggregateCalendars`<br/>`calculateCalendarStats` | Получение и обработка календаря с stats |
| **Facts L2 Fallback** | `page-facts-l2.ts` | `getFactsWithL2` | MongoDB L2 fallback для facts данных |
| **Агрегация рейсов** | `flight-aggregations.ts` | `extractUniqueAirlineCodes`<br/>`aggregateAirportsWithPrice`<br/>`aggregateCitiesWithPrice`<br/>`aggregateFlightData` | Агрегация аэропортов, городов, стран с ценами |
| **Валюты** | `currencies.ts` | `getValidCurrencies`<br/>`isValidCurrency`<br/>`getCurrencyByCode` | Валидация и данные валют |
| **Travelpayouts** | `travelpayouts/utils.ts` | `errorResponse`<br/>`HTTP_CACHE_TTL`<br/>`parseOriginFromRequest` | Для Travelpayouts proxy endpoints, константы TTL |

**Entity-specific утилиты (только для специфичной domain-логики):**

| Директория | Основные функции | Назначение |
|-----------|------------------|------------|
| `cities/utils/` | `aggregateCityFacts`<br/>`classifyFlightsByRouteType`<br/>`aggregateSecondaryData`<br/>`buildRefs` | Агрегация статистики городов, классификация рейсов |
| `countries/utils/` | `aggregateCountryFacts`<br/>`aggregateDirectFlights`<br/>`aggregateAirports`<br/>`aggregateCalendar` | Агрегация статистики стран, обработка аэропортов |
| `airlines/utils/` | `aggregatePopularRoutes`<br/>`aggregateDestinations` | Популярные маршруты авиакомпаний, направления |

> **Примечание:** Функции `extractUniqueAirlines`, `aggregateByWeekday` ранее дублировались в cities/utils и countries/utils. Используйте `extractUniqueAirlineCodes` из `flight-aggregations.ts` для новых реализаций.

---

## 9. TypeScript Type Safety

### Правило: Строгая типизация всех контрактов

**Generic Response (с data в error):**

```typescript
interface ApiSuccessResponse<T> {
  success: true;
  meta: ResponseMeta;
  data: T;
}

interface ApiErrorResponse<T> {
  success: false;
  meta: ResponseMeta;
  error: {
    code: ErrorCode;
    message: string;
    statusCode: number;
    details?: Record<string, any>;
  };
  data: T;  // Пустая структура того же типа что и в success
}

type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse<T>;
```

**Преимущества единой структуры data:**

```typescript
// Фронтенд может всегда деструктурировать data без проверок
function PageComponent() {
  const response: ApiResponse<PageDataType> = await fetchPage();
  
  // ✅ Безопасно - data всегда присутствует
  const { data, success } = response;
  
  // data.items всегда массив (либо заполнен, либо [])
  return <ItemList items={data.items} />;
}
```

**Принципы типизации Page Data:**

```typescript
// Общий шаблон для любого Page endpoint
interface PageDataType {
  // Объекты из CMS (могут быть null при ошибке)
  pageData: EntityType | null;
  pageGlobalData: GlobalType | null;
  
  // Вычисляемые объекты (могут быть null при ошибке)
  facts: FactsType | null;
  
  // Массивы (всегда присутствуют, пустые при ошибке)
  items: ItemType[];                // [] при ошибке
  relatedItems: RelatedItemType[];  // [] при ошибке
  
  // Опциональные данные
  optionalData: OptionalType | null;
}
```

**Правила типизации полей:**

- **Объекты** → `Type | null` (null при ошибке)
- **Массивы** → `Type[]` (всегда массив, `[]` при ошибке)
- **Примитивы** → `type | null` (null при ошибке)

> **Примечание:** Конкретные типы для каждого endpoint определяются в его документации.

**Enriched Types (общие для всех endpoints):**

```typescript
interface EnrichedCity {
  iataCode: string;
  name: string;
  slug: string;
}

interface EnrichedAirport {
  iataCode: string;
  name: string;
  slug: string;
}

interface EnrichedAirline {
  iataCode: string;
  name: string;
  slug: string;
}

interface EnrichedCountry {
  isoCode: string;
  name: string;
  slug: string;
}

interface EnrichedFlight {
  origin: EnrichedCity;
  destination: EnrichedCity;
  originAirport: EnrichedAirport;
  destinationAirport: EnrichedAirport;
  airline: EnrichedAirline;
  price: number;
  departDate: string;
  // ... другие поля
}
```

**Type Guards для работы с response:**

```typescript
function isSuccessResponse<T>(response: ApiResponse<T>): response is ApiSuccessResponse<T> {
  return response.success === true;
}

function isErrorResponse<T>(response: ApiResponse<T>): response is ApiErrorResponse<T> {
  return response.success === false;
}

// Использование с type narrowing
const response: ApiResponse<PageDataType> = await fetchPage();

if (isSuccessResponse(response)) {
  // TypeScript знает что это success
  // pageData не null (или нужна дополнительная проверка)
  if (response.data.pageData) {
    console.log(response.data.pageData.name);
  }
} else {
  // TypeScript знает что это error
  console.log(response.error.message);
  console.log(response.data.items);  // Пустой массив []
}
```

**Пример определения типа для конкретного endpoint:**

```typescript
// Определяется в документации endpoint
// См. например CITY_DATA_GET.md для City Page endpoint

type CityPageResponse = ApiResponse<CityPageData>;

interface CityPageData {
  pageData: City | null;
  pageGlobalData: CitiesFlightsPage | null;
  facts: CityFacts | null;
  // ... остальные поля согласно документации endpoint
}
```

---

## 10. Testing Requirements

### Правило: Обязательное покрытие критических путей

**Unit Tests:**

- ✅ Validation helpers
- ✅ Cache key generation
- ✅ Enrichment functions
- ✅ Error handling

**Integration Tests:**

- ✅ Full pipeline (request → response)
- ✅ Cache hit/miss scenarios
- ✅ L2 fallback behavior
- ✅ Geo detection logic

**E2E Tests (Playwright):**

- ✅ Page load with real data
- ✅ Cache headers validation
- ✅ Error scenarios (404, 400)

**Coverage Target:** ≥80% для критических модулей

---

## Checklist для нового endpoint

При создании нового page endpoint:

**Структура и архитектура:**

- [ ] Следует структуре wrapper (success, meta, data)
- [ ] Meta на уровне root, не в data
- [ ] Все параметры запроса отражены в meta
- [ ] Используется унифицированный pipeline из 10 этапов

**Общие утилиты (обязательно):**

- [ ] Импортирует и использует `parseAndValidatePageRequest` для валидации параметров
- [ ] Импортирует и использует `pageSuccessResponse` для формирования ответов
- [ ] Импортирует и использует `buildCacheStatus` для статуса кеша
- [ ] Импортирует и использует `errorResponse` для обработки ошибок
- [ ] Импортирует `HTTP_CACHE_TTL` для TTL констант
- [ ] Использует `getOrBuildStaticData` для L1 кеширования (если применимо)
- [ ] Использует `find*ByCode` для CMS-запросов (если применимо)
- [ ] Не дублирует функционал, уже существующий в общих утилитах

**Entity-specific утилиты (только при необходимости):**

- [ ] Entity-specific утилиты созданы только для уникальной domain-логики
- [ ] Нет дублирования функций между entity-specific директориями
- [ ] Функции, используемые в 2+ endpoints, вынесены в общие утилиты

**Кеширование:**

- [ ] Реализован многоуровневый кеш (L1/L2 где применимо)
- [ ] Redis keys следуют naming convention (lowercase only)
- [ ] TTL выбран согласно типу данных (static: 7d, facts: 30d, flights: 48h)
- [ ] HTTP Cache-Control headers настроены корректно
- [ ] X-Cache-Status header включен в ответ

**Обогащение и локализация:**

- [ ] Server-side enrichment для всех сущностей (IATA → objects)
- [ ] Locale и currency валидируются через `parseAndValidatePageRequest`
- [ ] UserGeo обрабатывается корректно (success/fallback) если применимо

**Type Safety и тестирование:**

- [ ] TypeScript типы определены для всех контрактов
- [ ] Поля в data типизированы как nullable или массивы (для пустых значений при ошибках)
- [ ] Error response возвращает пустую структуру data (null для объектов, [] для массивов)
- [ ] Unit тесты для утилит написаны
- [ ] Integration тесты для pipeline написаны
- [ ] Error handling унифицирован (используется `pageErrorResponse` с пустым data)
- [ ] Протестированы сценарии ошибок (404, 400) с проверкой структуры data

**Документация:**

- [ ] Endpoint задокументирован (по образцу CITY_DATA_GET.md)
- [ ] Структура `data` описана для success и error случаев
- [ ] Пустая структура `data` для error response документирована
- [ ] Примеры запросов/ответов добавлены (success и error)
- [ ] Специфичная domain-логика пояснена

---

## Ссылки

- [CITY_DATA_GET.md](./CITY_DATA_GET.md) — пример реализации city page endpoint
- [COUNTRY_DATA_GET.md](./COUNTRY_DATA_GET.md) — пример country page endpoint
- [AIRLINE_DATA_GET.md](./AIRLINE_DATA_GET.md) — пример airline page endpoint
- [CACHE_MANAGEMENT_SYSTEM.md](./CACHE_MANAGEMENT_SYSTEM.md) — детали кеширования
- [REST_COUNTRIES_API_REFERENCE.md](./REST_COUNTRIES_API_REFERENCE.md) — внешние API

---

**Утверждено:** Архитектурная команда ramis-travel  
**Последнее обновление:** 2026-02-15
