# Aviasales Integration (Авиабилеты)

**Версия архитектуры:** A2 (v3 API приоритет)  
**Модуль:** Aviasales Provider  
**Дата:** 2026-01-24  
**Статус:** ✅ COMPLETED  
**Источник:** [API данных Aviasales для партнёров](https://support.travelpayouts.com/hc/ru/articles/203956163)

---

## ⚠️ ВАЖНО: Этот документ является архивной документацией

**Aviasales Provider полностью реализован и работает в продакшене.**

### Актуальная реализация

Смотрите код в:
- `cms/src/integrations/travelpayouts/providers/aviasales/` — все файлы провайдера
- `cms/src/app/api/v1/travelpayouts/` — Next.js API routes
- `cms/src/integrations/travelpayouts/enrichment.ts` — обогащение данных

### Реализованные API endpoints

| Route | Method | Описание |
|-------|--------|----------|
| `/api/v1/travelpayouts/flights` | GET | Поиск рейсов (v3/prices_for_dates) |
| `/api/v1/travelpayouts/flights/navigation` | GET | Навигационное меню с enrichment |
| `/api/v1/travelpayouts/flights/price-range` | GET | Поиск по бюджету (v3/search_by_price_range) |
| `/api/v1/travelpayouts/country-cards` | GET | Карточки стран с ценами |

### Реализованные методы AviasalesProvider

**v3 API (основные):**
- ✅ `getPricesForDates` — основной универсальный метод
- ✅ `searchByPriceRange` — поиск по бюджету
- ✅ `getGroupedPrices` — календари цен
- ✅ `getLatestPricesV3` — последние цены
- ✅ `getSpecialOffers` — спецпредложения
- ✅ `getPopularDirections` — популярные направления

**v2 API (legacy):**
- ✅ `getMonthMatrix`, `getWeekMatrix`, `getNearestPlacesMatrix`

**v1 API (legacy):**
- ✅ `getCityDirections`

---

## 0. Инструкции для AI-агентов

> **ВАЖНО:** Выполнять после завершения всех задач из `01-CORE-INFRASTRUCTURE.md`

### 🌟 Приоритет API версий

| Приоритет | API | Использование |
|-----------|-----|---------------|
| 🥇 | **v3** | Основные методы, новая разработка |
| 🥈 | v2 | Совместимость (month-matrix, week-matrix) |
| 🥉 | v1 | **DEPRECATED** — не использовать в новом коде |

### Зависимости
- ✅ Core инфраструктура (задачи CORE-1 — CORE-10)

### Правила
1. Одна задача = один коммит
2. TypeScript strict mode
3. Тесты обязательны
4. После каждой задачи: `cd cms && pnpm run lint && pnpm test`
5. **Всегда использовать v3 API, если доступен**

---

## 1. Обзор

Интеграция с **Travelpayouts Data API** для получения данных по авиабилетам.

> **Кеш данных:** 7 дней. Данные отражают поиски пользователей за последние 48 часов.
> Оптимально для SEO-страниц, виджетов и календарей цен.

### Основные возможности (v3 API)

| Функция | Endpoint | Описание |
|---------|----------|----------|
| 🌟 Поиск по датам | `v3/prices_for_dates` | Универсальный поиск цен |
| 📅 Календарь цен | `v3/grouped_prices` | Группировка по дням/месяцам |
| ⏰ Последние цены | `v3/get_latest_prices` | Цены за период |
| 🎁 Спецпредложения | `v3/get_special_offers` | Акционные билеты |
| 🗺️ Откуда летят | `v3/get_popular_directions` | Направления В город |
| 💰 По бюджету | `v3/search_by_price_range` | Поиск по диапазону цен |

---

## 2. API Endpoints

### 2.1 Travelpayouts Data API

Base URL: `https://api.travelpayouts.com`

> **ВАЖНО:** Данные в кеше хранятся **7 дней** вне зависимости от типа запроса.
> Рекомендуется использовать для статичных страниц, где актуальность некритична.

#### Рекомендуемые API v3 (предпочтительно)

| Endpoint | Описание | Rate Limit | Заменяет |
|----------|----------|------------|----------|
| `GET /aviasales/v3/prices_for_dates` | Самые дешёвые билеты на даты | 600/мин | v1/prices/cheap, v1/prices/direct, v1/city-directions, v2/prices/latest |
| `GET /aviasales/v3/grouped_prices` | Сгруппированные цены | 600/мин | v1/prices/calendar, v1/prices/monthly |
| `GET /aviasales/v3/get_latest_prices` | Цены за период | 300/мин | — |
| `GET /aviasales/v3/get_special_offers` | Спецпредложения | 600/мин | v2/prices/special-offers (устарел с 01.11.2021) |
| `GET /aviasales/v3/get_popular_directions` | Популярные направления В город | 600/мин | — |
| `GET /aviasales/v3/search_by_price_range` | Поиск по диапазону цен | 600/мин | — |

#### API v2 (совместимость)

| Endpoint | Описание | Rate Limit |
|----------|----------|------------|
| `GET /v2/prices/month-matrix` | Календарь цен на месяц | 300/мин |
| `GET /v2/prices/nearest-places-matrix` | Ближайшие направления | 60/мин |
| `GET /v2/prices/week-matrix` | Недельная матрица цен | 60/мин |

#### API v1 (устаревшие — использовать v3)

| Endpoint | Статус | Замена |
|----------|--------|--------|
| `GET /v1/prices/cheap` | ⚠️ Устарел | `v3/prices_for_dates` с `direct=false` |
| `GET /v1/prices/direct` | ⚠️ Устарел | `v3/prices_for_dates` с `direct=true` |
| `GET /v1/city-directions` | ⚠️ Устарел | `v3/prices_for_dates` с `sorting=route&unique=true` |
| `GET /v1/prices/calendar` | ⚠️ Устарел | `v3/grouped_prices` с `group_by=departure_at` |
| `GET /v1/prices/monthly` | ⚠️ Устарел | `v3/grouped_prices` с `group_by=month` |
| `GET /v1/airline-directions` | ❌ Прекращён (14.03.2022) | `v3/prices_for_dates` |

#### Дополнительные API

| Endpoint | Описание |
|----------|----------|
| `GET /graphql/v1/` | GraphQL API (60 req/min) |
| `GET http://yasen.aviasales.ru/adaptors/currency.json` | Курсы валют к рублю |
| `GET http://pics.avs.io/{width}/{height}/{iata}.png` | Логотипы авиакомпаний |

> **Источник:** [Лимиты при работе с API](https://support.travelpayouts.com/hc/ru/articles/4402565416594) (актуально с 14.06.2024)

### 2.2 Заголовки ответов для мониторинга лимитов

API возвращает заголовки для отслеживания состояния лимитов:

| Заголовок | Описание |
|-----------|----------|
| `X-Rate-Limit` | Общий лимит данного запроса |
| `X-Rate-Limit-Remaining` | Оставшееся количество запросов в текущую минуту |
| `X-Rate-Limit-Reset` | Время в секундах до сброса лимита |

При превышении лимита возвращается ошибка **429 Too Many Requests**.

### 2.3 GZIP сжатие (ОБЯЗАТЕЛЬНО)

> **Важно!** Travelpayouts настоятельно рекомендует получать данные в сжатом GZIP формате,
> что значительно экономит время получения ответа.

**Заголовок запроса:**
```
Accept-Encoding: gzip, deflate
```

### 2.4 Аутентификация

Токен передаётся одним из способов:

1. **Заголовок (рекомендуется):**
   ```
   X-Access-Token: your_token
   ```

2. **Query параметр:**
   ```
   ?token=your_token
   ```

### 2.5 Общие параметры

- **Даты:** `YYYY-MM` или `YYYY-MM-DD`
- **Валюты:** RUB (default), USD, EUR
- **Маркет:** определяется по `origin`, можно явно задать через `market` параметр

---

## 3. API v3 Endpoints (ПРЕДПОЧТИТЕЛЬНО)

### 3.1 `/aviasales/v3/prices_for_dates` — Самые дешёвые билеты

> **Рекомендуется использовать вместо:** v1/prices/cheap, v1/prices/direct, v1/city-directions, v2/prices/latest

Возвращает самые дешёвые авиабилеты за определённые даты, найденные за последние 48 часов.

**Параметры:**

| Параметр | Обязат. | По умолчанию | Описание |
|----------|---------|--------------|----------|
| `origin` | * | — | IATA код города/аэропорта вылета (2-3 символа). Обязателен, если нет destination |
| `destination` | * | — | IATA код города/аэропорта прилёта. Обязателен, если нет origin |
| `departure_at` | — | — | Дата вылета (YYYY-MM или YYYY-MM-DD) |
| `return_at` | — | — | Дата возвращения. Пусто = в один конец |
| `one_way` | — | true | `true` — в одну сторону (1 билет), `false` — туда-обратно (больше вариантов) |
| `direct` | — | false | `true` — только прямые рейсы |
| `currency` | — | rub | Валюта цен |
| `market` | — | ru | Маркет источника данных |
| `limit` | — | 30 | Количество записей (max 1000) |
| `page` | — | 1 | Номер страницы `[(page-1)*limit; page*limit]` |
| `sorting` | — | price | `price` — по цене, `route` — по популярности |
| `unique` | — | false | `true` — только уникальные направления (при указанном origin без destination) |
| `token` | ✓ | — | API токен |

**Пример запроса:**
```
https://api.travelpayouts.com/aviasales/v3/prices_for_dates?origin=MOW&destination=DXB&departure_at=2026-07&return_at=2026-08&unique=false&sorting=price&direct=false&currency=rub&limit=30&page=1&one_way=true&token=YOUR_TOKEN
```

**Пример ответа:**
```json
{
  "success": true,
  "data": [
    {
      "origin": "MOW",
      "destination": "DXB",
      "origin_airport": "SVO",
      "destination_airport": "DXB",
      "price": 45200,
      "airline": "SU",
      "flight_number": "520",
      "departure_at": "2026-07-01T08:40:00+03:00",
      "return_at": "2026-08-10T16:40:00+04:00",
      "transfers": 0,
      "return_transfers": 0,
      "duration": 660,
      "duration_to": 320,
      "duration_back": 340,
      "link": "/MOW0103DXB1003..."
    }
  ],
  "currency": "rub"
}
```

**Замена старых методов через параметры:**
| Старый метод | Параметры v3 |
|--------------|--------------|
| `/v1/prices/cheap` | `direct=false`, `sorting=price` |
| `/v1/prices/direct` | `direct=true`, `sorting=price` |
| `/v1/city-directions` | `sorting=route`, `unique=true`, только `origin` |

---

### 3.2 `/aviasales/v3/grouped_prices` — Сгруппированные цены

> **Рекомендуется использовать вместо:** v1/prices/calendar, v1/prices/monthly

Возвращает самые дешёвые билеты, сгруппированные по дате или месяцу.

**Параметры:**

| Параметр | Обязат. | По умолчанию | Описание |
|----------|---------|--------------|----------|
| `origin` | ✓ | — | IATA код города вылета |
| `destination` | ✓ | — | IATA код города прилёта |
| `departure_at` | — | — | Дата вылета (YYYY-MM или YYYY-MM-DD) |
| `return_at` | — | — | Дата возвращения |
| `group_by` | — | departure_at | `departure_at` — по дате, `month` — по месяцам |
| `direct` | — | false | Только прямые рейсы |
| `currency` | — | rub | Валюта |
| `market` | — | ru | Маркет |
| `min_trip_duration` | — | — | Минимальная длительность поездки (дней) |
| `max_trip_duration` | — | — | Максимальная длительность поездки (дней) |
| `token` | ✓ | — | API токен |

**Пример ответа (group_by=departure_at):**
```json
{
  "success": true,
  "data": {
    "2026-11-01": {
      "origin": "MOW",
      "destination": "BCN",
      "origin_airport": "SVO",
      "destination_airport": "BCN",
      "price": 136,
      "airline": "AY",
      "flight_number": "714",
      "departure_at": "2026-11-01T21:00:00+03:00",
      "transfers": 1,
      "return_transfers": 0,
      "duration": 1505,
      "link": "/MOW0111BCN1..."
    }
  },
  "currency": "usd"
}
```

**Замена старых методов:**
| Старый метод | Параметры v3 |
|--------------|--------------|
| `/v1/prices/calendar` | `group_by=departure_at` |
| `/v1/prices/monthly` | `group_by=month`, без `departure_at` и `return_at` |

---

### 3.3 `/aviasales/v3/get_latest_prices` — Цены за период

Возвращает цены на авиабилеты за определённый период.

**Параметры:**

| Параметр | Обязат. | По умолчанию | Описание |
|----------|---------|--------------|----------|
| `origin` | — | MOW | IATA код страны/города/аэропорта вылета |
| `destination` | — | — | IATA код прилёта |
| `beginning_of_period` | — | — | Начало периода |
| `period_type` | — | — | `year` (YYYY), `month` (YYYY-MM-DD), `day` (YYYY-MM-DD) |
| `group_by` | — | dates | `dates` — по датам, `directions` — по направлениям |
| `one_way` | — | true | В одну сторону |
| `page` | — | 1 | Номер страницы |
| `sorting` | — | price | `price`, `route`, `distance_unit_price` |
| `trip_duration` | — | — | Длительность путешествия (дней) |
| `trip_class` | — | 0 | 0 — эконом, 1 — бизнес, 2 — первый |
| `market` | — | ru | Маркет |
| `currency` | — | rub | Валюта |
| `token` | ✓ | — | API токен |

**Пример ответа:**
```json
{
  "success": true,
  "data": [{
    "show_to_affiliates": true,
    "origin": "WMI",
    "destination": "WRO",
    "depart_date": "2026-12-07",
    "return_date": "2026-12-13",
    "number_of_changes": 0,
    "value": 1183,
    "found_at": "2026-09-22T14:08:45+04:00",
    "distance": -1,
    "actual": true
  }]
}
```

---

### 3.4 `/aviasales/v3/get_special_offers` — Спецпредложения

> **Заменяет:** v2/prices/special-offers (прекращён с 01.11.2021)

Возвращает аномально низкие цены на авиабилеты.

**Параметры:**

| Параметр | Обязат. | По умолчанию | Описание |
|----------|---------|--------------|----------|
| `origin` | — | Auto (IP) | IATA код вылета. Если не указан, определяется по IP |
| `destination` | — | — | IATA код прилёта |
| `airline` | — | — | IATA код авиакомпании |
| `locale` | — | — | Язык результата |
| `currency` | — | rub | Валюта |
| `market` | — | ru | Маркет |
| `token` | ✓ | — | API токен |

**Пример ответа:**
```json
{
  "success": true,
  "currency": "rub",
  "data": [
    {
      "airline": "N4",
      "airline_title": "Nordwind Airlines",
      "color": "CD202C",
      "departure_at": "2026-09-14T08:55:00+03:00",
      "destination": "LED",
      "destination_airport": "LED",
      "destination_name": "Saint Petersburg",
      "duration": 85,
      "flight_number": "177",
      "link": "/MOW1409LED1...",
      "mini_title": "Flight deals from Moscow",
      "origin": "MOW",
      "origin_airport": "SVO",
      "origin_name": "Moscow",
      "price": 1413,
      "title": "Flight deals from Moscow to Saint Petersburg"
    }
  ]
}
```

---

### 3.5 `/aviasales/v3/get_popular_directions` — Популярные направления В город

Возвращает самые дешёвые билеты на популярные направления **В** указанный город.

**Параметры:**

| Параметр | Обязат. | По умолчанию | Описание |
|----------|---------|--------------|----------|
| `destination` | ✓ | — | IATA код города назначения |
| `locale` | — | — | Язык результата |
| `currency` | — | rub | Валюта |
| `limit` | — | 30 | Количество вариантов (1-30) |
| `page` | — | 1 | Номер страницы |
| `token` | ✓ | — | API токен |

**Пример ответа:**
```json
{
  "success": true,
  "currency": "rub",
  "data": {
    "destination": {
      "city_name": "Moscow",
      "country_name": "Russia",
      "declension": ""
    },
    "origin": [
      {
        "city_name": "Simferopol",
        "city_iata": "SIP",
        "departure_at": "2026-01-15",
        "return_at": "",
        "price": 1681,
        "declensions": {}
      }
    ]
  }
}
```

---

### 3.6 `/aviasales/v3/search_by_price_range` — Поиск по диапазону цен

Возвращает авиабилеты в заданном ценовом диапазоне.

**Параметры:**

| Параметр | Обязат. | По умолчанию | Описание |
|----------|---------|--------------|----------|
| `origin` | ✓ | — | IATA код аэропорта вылета |
| `destination` | ✓ | — | IATA код аэропорта прилёта |
| `value_min` | ✓ | — | Минимальная стоимость |
| `value_max` | ✓ | — | Максимальная стоимость |
| `one_way` | — | true | В одну сторону |
| `direct` | — | false | Только прямые |
| `locale` | — | ru | Язык |
| `currency` | — | rub | Валюта |
| `market` | — | ru | Маркет |
| `limit` | — | 30 | Количество записей |
| `page` | — | 1 | Номер страницы |
| `token` | ✓ | — | API токен |

**Пример ответа:**
```json
{
  "success": true,
  "currency": "rub",
  "data": [
    {
      "departure_at": "2026-11-03",
      "destination_airport": "VKO",
      "destination_code": "VKO",
      "destination_name": "Москва (Внуково)",
      "duration": 90,
      "link": "/VKO0311LED1...",
      "origin_airport": "LED",
      "origin_code": "LED",
      "origin_name": "Санкт-Петербург (Пулково)",
      "price": 588,
      "transfers": 0
    }
  ]
}
```

---

## 4. API v2 Endpoints (совместимость)

### 4.1 `/v2/prices/month-matrix` — Календарь цен на месяц

Цены за каждый день месяца, сгруппированные по количеству пересадок.

**Параметры:**

| Параметр | По умолчанию | Описание |
|----------|--------------|----------|
| `origin` | LED | IATA код вылета |
| `destination` | HKT | IATA код прилёта |
| `month` | next month | Первый день месяца (YYYY-MM-DD) |
| `show_to_affiliates` | true | Только партнёрские цены |
| `trip_duration` | — | Длительность пребывания (недели) |
| `one_way` | true | В одну сторону |
| `limit` | 30 | Дней в месяце (для 31 дня: `limit=31`) |
| `currency` | rub | Валюта |
| `market` | ru | Маркет |

---

### 4.2 `/v2/prices/nearest-places-matrix` — Ближайшие направления

Цены на направления между ближайшими к целевым городами.

**Параметры:**

| Параметр | Описание |
|----------|----------|
| `origin` | IATA код города/страны вылета |
| `destination` | IATA код города/страны прилёта |
| `depart_date` | Дата вылета (YYYY-MM-DD) |
| `return_date` | Дата возврата |
| `distance` | Радиус поиска соседних городов (км) |
| `limit` | Количество вариантов (1-20). **Обязателен для альтернатив** |
| `flexibility` | Расширение диапазона дат (0-7 дней) |

---

### 4.3 `/v2/prices/week-matrix` — Недельная матрица цен

Цены в пределах недели (±3-4 дня) относительно указанных дат.

**Параметры:**

| Параметр | Описание |
|----------|----------|
| `origin` | IATA код вылета (default: LED) |
| `destination` | IATA код прилёта (default: HKT) |
| `depart_date` | Дата вылета (YYYY-MM-DD) |
| `return_date` | Дата возврата (YYYY-MM-DD) |
| `show_to_affiliates` | Только партнёрские цены |
| `currency` | Валюта |
| `market` | Маркет |

---

## 5. API v1 Endpoints (устаревшие)

> ⚠️ **Внимание:** API v1 устарел. Используйте API v3.

### 5.1 `/v1/prices/cheap` → используйте `v3/prices_for_dates`

### 5.2 `/v1/prices/direct` → используйте `v3/prices_for_dates?direct=true`

### 5.3 `/v1/prices/calendar` → используйте `v3/grouped_prices?group_by=departure_at`

**Лимит:** 10 запросов в секунду

### 5.4 `/v1/city-directions` → используйте `v3/prices_for_dates?sorting=route&unique=true`

### 5.5 `/v1/prices/monthly` → используйте `v3/grouped_prices?group_by=month`

### 5.6 `/v1/airline-directions` — ❌ ПРЕКРАЩЁН с 14.03.2022

---

## 6. Структура файлов

```
cms/src/integrations/travelpayouts/providers/aviasales/
├── index.ts            # Основной провайдер
├── types.ts            # Типы API и нормализованные
├── endpoints.ts        # Константы эндпоинтов
└── transformers.ts     # Преобразование ответов API

cms/src/app/api/travelpayouts/flights/
├── route.ts            # GET /api/travelpayouts/flights
├── directions/
│   └── route.ts        # GET /api/travelpayouts/flights/directions
├── calendar/
│   └── route.ts        # GET /api/travelpayouts/flights/calendar
└── cheap/
    └── route.ts        # GET /api/travelpayouts/flights/cheap
```

---

## 4. Задачи

### Задача AVIA-1: Определить типы Aviasales API

**🔗 Зависимости:** Core инфраструктура

**📁 Создать файл:** `cms/src/integrations/travelpayouts/providers/aviasales/types.ts`

**📋 Требования:**

```typescript
// cms/src/integrations/travelpayouts/providers/aviasales/types.ts

// ============================================
// RAW API RESPONSES (согласно документации API v2)
// https://travelpayouts.github.io/slate/?shell#flight-data-access-api-v2
// ============================================

/**
 * Ответ /v2/prices/latest
 * Цены, найденные пользователями за последние 48 часов
 */
export interface LatestPricesResponse {
  success: boolean;
  data: RawLatestPrice[];
}

export interface RawLatestPrice {
  show_to_affiliates: boolean;
  trip_class: 0 | 1 | 2;         // 0 - эконом, 1 - бизнес, 2 - первый
  origin: string;                 // IATA код города вылета
  destination: string;            // IATA код города прилёта
  depart_date: string;            // YYYY-MM-DD
  return_date: string | '';       // YYYY-MM-DD или пустая строка
  number_of_changes: number;      // Количество пересадок
  value: number;                  // Цена в указанной валюте
  found_at: string;               // ISO datetime когда найден
  distance: number;               // Расстояние в км
  actual: boolean;                // Актуальность предложения
}

/**
 * Ответ /v2/prices/month-matrix
 * Календарь цен на месяц, сгруппированный по пересадкам
 */
export interface MonthMatrixResponse {
  success: boolean;
  data: RawMonthMatrixPrice[];
}

export interface RawMonthMatrixPrice {
  show_to_affiliates: boolean;
  trip_class: 0 | 1 | 2;
  origin: string;
  destination: string;
  depart_date: string;
  return_date: string | '';
  number_of_changes: number;
  value: number;
  found_at: string;
  distance: number;
  actual: boolean;
}

/**
 * Ответ /v2/prices/nearest-places-matrix
 * Цены на ближайшие к целевым города
 */
export interface NearestPlacesMatrixResponse {
  prices: RawNearestPlace[];
  origins: string[];
  destinations: string[];
  errors?: Record<string, unknown>;
}

export interface RawNearestPlace {
  value: number;
  trip_class: 0 | 1 | 2;
  show_to_affiliates: boolean;
  return_date: string;
  origin: string;
  number_of_changes: number;
  gate: string;                   // Агент (AMADEUS и др.)
  found_at: string;
  duration: number | null;        // Длительность полёта в минутах
  distance: number;
  destination: string;
  depart_date: string;
  actual: boolean;
}

/**
 * Ответ /v2/prices/week-matrix
 * Недельная матрица цен
 */
export interface WeekMatrixResponse {
  success: boolean;
  data: RawWeekMatrixPrice[];
}

export interface RawWeekMatrixPrice {
  show_to_affiliates: boolean;
  trip_class: 0 | 1 | 2;
  origin: string;
  destination: string;
  depart_date: string;
  return_date: string;
  number_of_changes: number;
  value: number;
  found_at: string;
  distance: number;
  actual: boolean;
}

// ============================================
// API v1 RESPONSES (для совместимости)
// ============================================

/**
 * Ответ /v1/prices/cheap
 */
export interface CheapPricesResponse {
  success: boolean;
  data: Record<string, Record<string, RawCheapPrice>>;  // destination -> index -> price
  currency: string;
}

export interface RawCheapPrice {
  price: number;
  airline: string;
  flight_number: number;
  departure_at: string;           // ISO datetime
  return_at: string | null;
  expires_at: string;             // Когда цена устареет (UTC+0)
}

/**
 * Ответ /v1/prices/direct (только прямые рейсы)
 */
export interface DirectPricesResponse {
  success: boolean;
  data: Record<string, Record<string, RawDirectPrice>>;
  currency: string;
}

export interface RawDirectPrice {
  price: number;
  airline: string;
  flight_number: number;
  departure_at: string;
  return_at: string | null;
  expires_at: string;
}

/**
 * Ответ /v1/prices/calendar
 * Билеты на каждый день месяца
 */
export interface CalendarPricesResponse {
  success: boolean;
  data: Record<string, RawCalendarPrice>;  // date -> price
  currency: string;
}

export interface RawCalendarPrice {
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
 * Ответ /v1/city-directions
 * Популярные направления из города
 */
export interface CityDirectionsResponse {
  success: boolean;
  data: Record<string, RawCityDirection>;  // destination -> direction
  currency: string;
  error: null | string;
}

export interface RawCityDirection {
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
 * Ответ /v1/prices/monthly
 * Самые дешёвые билеты по месяцам
 */
export interface MonthlyPricesResponse {
  success: boolean;
  data: Record<string, RawMonthlyPrice>;  // YYYY-MM -> price
  currency: string;
  error: null | string;
}

export interface RawMonthlyPrice {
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

// ============================================
// API v3 RESPONSES (ПРЕДПОЧТИТЕЛЬНЫЕ)
// ============================================

/**
 * Ответ /aviasales/v3/prices_for_dates
 * Самые дешёвые билеты на определённые даты
 */
export interface PricesForDatesResponse {
  success: boolean;
  data: RawPriceForDate[];
  currency: string;
}

export interface RawPriceForDate {
  origin: string;
  destination: string;
  origin_airport: string;
  destination_airport: string;
  price: number;
  airline: string;
  flight_number: string;
  departure_at: string;           // ISO datetime с timezone
  return_at: string | null;
  transfers: number;
  return_transfers: number;
  duration: number;               // Общая длительность в минутах
  duration_to: number;            // Длительность туда
  duration_back: number;          // Длительность обратно
  link: string;                   // Ссылка для бронирования
}

/**
 * Ответ /aviasales/v3/grouped_prices
 * Сгруппированные цены по датам или месяцам
 */
export interface GroupedPricesResponse {
  success: boolean;
  data: Record<string, RawGroupedPrice>;  // date/month -> price
  currency: string;
}

export interface RawGroupedPrice {
  origin: string;
  destination: string;
  origin_airport: string;
  destination_airport: string;
  price: number;
  airline: string;
  flight_number: string;
  departure_at: string;
  return_at: string | null;
  transfers: number;
  return_transfers: number;
  duration: number;
  link: string;
}

/**
 * Ответ /aviasales/v3/get_latest_prices
 * Цены за период
 */
export interface GetLatestPricesResponse {
  success: boolean;
  data: RawLatestPriceV3[];
}

export interface RawLatestPriceV3 {
  show_to_affiliates: boolean;
  origin: string;
  destination: string;
  depart_date: string;
  return_date: string;
  number_of_changes: number;
  value: number;
  found_at: string;
  distance: number;
  actual: boolean;
  trip_class?: 0 | 1 | 2;
  duration?: number;
}

/**
 * Ответ /aviasales/v3/get_special_offers
 * Спецпредложения
 */
export interface SpecialOffersResponse {
  success: boolean;
  currency: string;
  data: RawSpecialOffer[];
}

export interface RawSpecialOffer {
  airline: string;
  airline_title: string;
  color: string;                  // RGB цвет бренда
  departure_at: string;
  destination: string;
  destination_airport: string;
  destination_name: string;
  duration: number;
  flight_number: string;
  link: string;
  mini_title: string;
  origin: string;
  origin_airport: string;
  origin_name: string;
  price: number;
  title: string;
  return_at?: string;
}

/**
 * Ответ /aviasales/v3/get_popular_directions
 * Популярные направления В город
 */
export interface PopularDirectionsResponse {
  success: boolean;
  currency: string;
  data: {
    destination: {
      city_name: string;
      country_name: string;
      declension: string;
    };
    origin: RawPopularOrigin[];
  };
}

export interface RawPopularOrigin {
  city_name: string;
  city_iata: string;
  departure_at: string;
  return_at: string;
  price: number;
  declensions: Record<string, string>;
}

/**
 * Ответ /aviasales/v3/search_by_price_range
 * Поиск по диапазону цен
 */
export interface SearchByPriceRangeResponse {
  success: boolean;
  currency: string;
  data: RawPriceRangeResult[];
}

export interface RawPriceRangeResult {
  departure_at: string;
  destination_airport: string;
  destination_code: string;
  destination_name: string;
  duration: number;
  link: string;
  origin_airport: string;
  origin_code: string;
  origin_name: string;
  price: number;
  transfers: number;
}

// ============================================
// ПАРАМЕТРЫ ЗАПРОСОВ API v3 (ПРЕДПОЧТИТЕЛЬНЫЕ)
// ============================================

/**
 * Параметры /aviasales/v3/prices_for_dates
 * Самые дешёвые билеты на определённые даты
 */
export interface PricesForDatesParams {
  origin?: string;              // IATA код вылета (обязателен если нет destination)
  destination?: string;         // IATA код прилёта (обязателен если нет origin)
  departure_at?: string;        // Дата вылета YYYY-MM или YYYY-MM-DD
  return_at?: string;           // Дата возвращения (пусто = в один конец)
  one_way?: boolean;            // true = 1 билет, false = больше вариантов (default: true)
  direct?: boolean;             // Только прямые рейсы (default: false)
  currency?: string;            // Валюта (default: rub)
  market?: string;              // Маркет данных (default: ru)
  limit?: number;               // Количество записей (default: 30, max: 1000)
  page?: number;                // Номер страницы
  sorting?: 'price' | 'route'; // Сортировка (default: price)
  unique?: boolean;             // Только уникальные направления (default: false)
}

/**
 * Параметры /aviasales/v3/grouped_prices
 * Сгруппированные цены
 */
export interface GroupedPricesParams {
  origin: string;               // IATA код вылета (ОБЯЗАТЕЛЬНЫЙ)
  destination: string;          // IATA код прилёта (ОБЯЗАТЕЛЬНЫЙ)
  departure_at?: string;        // Дата вылета YYYY-MM или YYYY-MM-DD
  return_at?: string;           // Дата возвращения
  group_by?: 'departure_at' | 'month';  // Группировка (default: departure_at)
  direct?: boolean;             // Только прямые (default: false)
  currency?: string;            // Валюта (default: rub)
  market?: string;              // Маркет (default: ru)
  min_trip_duration?: number;   // Минимальная длительность поездки (дней)
  max_trip_duration?: number;   // Максимальная длительность поездки (дней)
}

/**
 * Параметры /aviasales/v3/get_latest_prices
 * Цены за период
 */
export interface GetLatestPricesParams {
  origin?: string;              // IATA код (default: MOW)
  destination?: string;         // IATA код прилёта
  beginning_of_period?: string; // Начало периода
  period_type?: 'year' | 'month' | 'day';  // Формат периода
  group_by?: 'dates' | 'directions';  // Группировка
  one_way?: boolean;            // В одну сторону (default: true)
  page?: number;                // Страница (default: 1)
  sorting?: 'price' | 'route' | 'distance_unit_price';
  trip_duration?: number;       // Длительность путешествия
  trip_class?: 0 | 1 | 2;       // Класс: 0-эконом, 1-бизнес, 2-первый
  currency?: string;
  market?: string;
}

/**
 * Параметры /aviasales/v3/get_special_offers
 * Спецпредложения
 */
export interface SpecialOffersParams {
  origin?: string;              // IATA вылета (auto по IP если не указан)
  destination?: string;         // IATA прилёта
  airline?: string;             // IATA авиакомпании
  locale?: string;              // Язык результата
  currency?: string;            // Валюта (default: rub)
  market?: string;              // Маркет (default: ru)
}

/**
 * Параметры /aviasales/v3/get_popular_directions
 * Популярные направления В город
 */
export interface PopularDirectionsParams {
  destination: string;          // IATA код города назначения (ОБЯЗАТЕЛЬНЫЙ)
  locale?: string;              // Язык результата
  currency?: string;            // Валюта (default: rub)
  limit?: number;               // Количество (1-30, default: 30)
  page?: number;                // Страница
}

/**
 * Параметры /aviasales/v3/search_by_price_range
 * Поиск по диапазону цен
 */
export interface SearchByPriceRangeParams {
  origin: string;               // IATA аэропорта вылета (ОБЯЗАТЕЛЬНЫЙ)
  destination: string;          // IATA аэропорта прилёта (ОБЯЗАТЕЛЬНЫЙ)
  value_min: number;            // Минимальная стоимость (ОБЯЗАТЕЛЬНЫЙ)
  value_max: number;            // Максимальная стоимость (ОБЯЗАТЕЛЬНЫЙ)
  one_way?: boolean;            // В одну сторону (default: true)
  direct?: boolean;             // Только прямые (default: false)
  locale?: string;              // Язык (default: ru)
  currency?: string;            // Валюта (default: rub)
  market?: string;              // Маркет (default: ru)
  limit?: number;               // Количество записей
  page?: number;                // Страница
}

// ============================================
// ПАРАМЕТРЫ ЗАПРОСОВ API v2 (совместимость)
// ============================================

/**
 * Параметры /v2/prices/month-matrix
 * Календарь цен на месяц
 */
export interface MonthMatrixParams {
  origin?: string;              // IATA код (default: LED)
  destination?: string;         // IATA код (default: HKT)
  month?: string;               // YYYY-MM-DD (default: следующий месяц)
  show_to_affiliates?: boolean; // Только партнёрские (default: true)
  trip_duration?: number;       // Длительность пребывания (недели)
  one_way?: boolean;            // В одну сторону (default: true)
  limit?: number;               // Дней (default: 30, для 31 дня: limit=31)
  currency?: string;
  market?: string;
}

/**
 * Параметры /v2/prices/nearest-places-matrix
 * Цены на ближайшие города
 */
export interface NearestPlacesMatrixParams {
  origin: string;               // IATA код города/страны (ОБЯЗАТЕЛЬНЫЙ)
  destination: string;          // IATA код города/страны (ОБЯЗАТЕЛЬНЫЙ)
  depart_date?: string;         // YYYY-MM-DD
  return_date?: string;         // YYYY-MM-DD
  distance?: number;            // Радиус поиска соседних городов (км)
  limit?: number;               // Количество вариантов (1-20). ОБЯЗАТЕЛЕН для альтернатив
  flexibility?: number;         // Расширение диапазона дат (0-7 дней)
  show_to_affiliates?: boolean;
  currency?: string;
  market?: string;
}

/**
 * Параметры /v2/prices/week-matrix
 * Недельная матрица цен (±3-4 дня от указанных дат)
 */
export interface WeekMatrixParams {
  origin?: string;              // IATA код (default: LED)
  destination?: string;         // IATA код (default: HKT)
  depart_date: string;          // YYYY-MM-DD (ОБЯЗАТЕЛЬНЫЙ)
  return_date: string;          // YYYY-MM-DD (ОБЯЗАТЕЛЬНЫЙ)
  show_to_affiliates?: boolean;
  currency?: string;
  market?: string;
}

// ============================================
// ПАРАМЕТРЫ ЗАПРОСОВ API v1 (устаревшие — использовать v3)
// ============================================

/**
 * @deprecated Используйте PricesForDatesParams с direct=false
 */
export interface CheapPricesParams {
  origin: string;
  destination?: string;
  depart_date?: string;
  return_date?: string;
  currency?: string;
  market?: string;
  page?: number;
}

/**
 * @deprecated Используйте PricesForDatesParams с direct=true
 */
export interface DirectPricesParams {
  origin: string;
  destination?: string;
  depart_date?: string;
  return_date?: string;
  currency?: string;
  market?: string;
}

/**
 * @deprecated Используйте GroupedPricesParams с group_by=departure_at
 * Лимит: 10 запросов в секунду
 */
export interface CalendarPricesParams {
  origin: string;
  destination: string;
  departure_date?: string;      // YYYY-MM (пусто = год вперёд)
  return_date?: string;
  calendar_type?: 'departure_date' | 'return_date';
  trip_duration?: number;
  currency?: string;
  market?: string;
}

/**
 * @deprecated Используйте PricesForDatesParams с sorting=route&unique=true
 */
export interface CityDirectionsParams {
  origin: string;
  currency?: string;
  market?: string;
}

/**
 * @deprecated Используйте GroupedPricesParams с group_by=month без дат
 */
export interface MonthlyPricesParams {
  origin: string;
  destination: string;
  currency?: string;
}

/**
 * Контекст геолокации для персонализации
 * (получается через /whereami)
 */
export interface GeoContext {
  iata: string;                 // IATA код ближайшего аэропорта
  name: string;                 // Название города
  country_code: string;         // ISO код страны
  country_name: string;         // Название страны
  coordinates: {
    lat: number;
    lon: number;
  };
}

// ============================================
// НОРМАЛИЗОВАННЫЕ ТИПЫ (для Frontend)
// Преобразование из Raw в удобный формат
// ============================================

/**
 * Нормализованный авиабилет
 * Унифицированный формат для всех источников данных
 */
export interface NormalizedFlight {
  id: string;                   // Уникальный ID (hash от маршрута+даты+цены)
  
  // Маршрут
  origin: string;               // IATA код города
  originAirport?: string;       // IATA код аэропорта (если доступен)
  destination: string;          // IATA код города
  destinationAirport?: string;  // IATA код аэропорта (если доступен)
  distance?: number;            // Расстояние в км
  
  // Даты
  departDate: string;           // YYYY-MM-DD
  returnDate: string | null;    // YYYY-MM-DD или null для one-way
  
  // Цена
  price: number;                // Цена в указанной валюте
  currency: string;             // Код валюты (RUB, USD, EUR)
  tripClass: 0 | 1 | 2;         // 0-эконом, 1-бизнес, 2-первый
  
  // Рейс
  airline?: string;             // IATA код авиакомпании
  flightNumber?: string;        // Номер рейса
  transfers: number;            // Количество пересадок
  duration?: number;            // Общая длительность в минутах
  gate?: string;                // Агент/GDS (AMADEUS и др.)
  
  // Метаданные
  actual: boolean;              // Актуальность предложения
  foundAt: Date;                // Когда найден билет
  fetchedAt: Date;              // Когда получены данные
  
  // Ссылки
  bookingUrl?: string;          // Ссылка на бронирование (если доступна)
}

/**
 * Нормализованное направление
 * Популярное направление из города
 */
export interface NormalizedDirection {
  id: string;
  origin: string;
  destination: string;
  price: number;
  currency: string;
  airline?: string;
  transfers: number;
  departDate: string;
  returnDate: string | null;
  expiresAt: Date;
  fetchedAt: Date;
}

/**
 * Нормализованная цена в календаре
 */
export interface NormalizedCalendarPrice {
  date: string;                 // YYYY-MM-DD
  price: number;
  currency: string;
  origin: string;
  destination: string;
  airline?: string;
  transfers: number;
  tripClass: 0 | 1 | 2;
  distance?: number;
  returnDate: string | null;
  actual: boolean;
  fetchedAt: Date;
}

/**
 * Сгруппированные цены для виджета
 */
export interface PricesByMonth {
  month: string;                // YYYY-MM
  minPrice: number;
  avgPrice: number;
  currency: string;
  pricesCount: number;
  prices: NormalizedCalendarPrice[];
}

/**
 * Функции-маперы для преобразования Raw -> Normalized
 */
export function normalizeLatestPrice(
  raw: RawLatestPrice,
  currency: string
): NormalizedFlight {
  return {
    id: generateFlightId(raw.origin, raw.destination, raw.depart_date, raw.value),
    origin: raw.origin,
    destination: raw.destination,
    distance: raw.distance,
    departDate: raw.depart_date,
    returnDate: raw.return_date || null,
    price: raw.value,
    currency,
    tripClass: raw.trip_class,
    transfers: raw.number_of_changes,
    actual: raw.actual,
    foundAt: new Date(raw.found_at),
    fetchedAt: new Date(),
  };
}

export function normalizeMonthMatrixPrice(
  raw: RawMonthMatrixPrice,
  currency: string
): NormalizedCalendarPrice {
  return {
    date: raw.depart_date,
    price: raw.value,
    currency,
    origin: raw.origin,
    destination: raw.destination,
    transfers: raw.number_of_changes,
    tripClass: raw.trip_class,
    distance: raw.distance,
    returnDate: raw.return_date || null,
    actual: raw.actual,
    fetchedAt: new Date(),
  };
}

function generateFlightId(
  origin: string,
  destination: string,
  date: string,
  price: number
): string {
  return `${origin}-${destination}-${date}-${price}`;
}
```

**✅ Критерии завершения:**
- [ ] Все Raw типы соответствуют документации Travelpayouts
- [ ] Все Normalized типы определены
- [ ] `pnpm run lint` — без ошибок

---

### Задача AVIA-2: Константы эндпоинтов

**🔗 Зависимости:** AVIA-1

**📁 Создать файл:** `cms/src/integrations/travelpayouts/providers/aviasales/endpoints.ts`

**📋 Требования:**

```typescript
// cms/src/integrations/travelpayouts/providers/aviasales/endpoints.ts

/**
 * Эндпоинты Travelpayouts Data API
 * Документация: https://support.travelpayouts.com/hc/ru/articles/203956163
 * 
 * ⚠️ Приоритет: API v3 → v2 → v1
 * ⚠️ API v1 — DEPRECATED, использовать v3 эквиваленты
 */
export const AVIASALES_ENDPOINTS = {
  // ============================================
  // API v3 — ПРЕДПОЧТИТЕЛЬНЫЕ (используйте их!)
  // ============================================
  
  /** 
   * Цены для конкретных дат (ОСНОВНОЙ)
   * Заменяет: v1/cheap, v1/direct, v1/city-directions, v2/latest
   */
  PRICES_FOR_DATES: '/aviasales/v3/prices_for_dates',
  
  /** 
   * Сгруппированные цены (календарь/месяцы)
   * Заменяет: v1/calendar, v1/monthly
   */
  GROUPED_PRICES: '/aviasales/v3/grouped_prices',
  
  /** 
   * Последние цены v3 (аналог v2/latest с расширением)
   */
  GET_LATEST_PRICES: '/aviasales/v3/get_latest_prices',
  
  /** 
   * Спецпредложения (заменяет v2/special-offers)
   */
  GET_SPECIAL_OFFERS: '/aviasales/v3/get_special_offers',
  
  /** 
   * Популярные направления В город (откуда летят)
   */
  GET_POPULAR_DIRECTIONS: '/aviasales/v3/get_popular_directions',
  
  /** 
   * Поиск по диапазону цен
   */
  SEARCH_BY_PRICE_RANGE: '/aviasales/v3/search_by_price_range',
  
  // ============================================
  // API v2 — Совместимость (не deprecated)
  // ============================================
  
  /** Календарь цен на месяц */
  MONTH_MATRIX: '/v2/prices/month-matrix',
  
  /** Цены на ближайшие города */
  NEAREST_PLACES_MATRIX: '/v2/prices/nearest-places-matrix',
  
  /** Недельная матрица цен */
  WEEK_MATRIX: '/v2/prices/week-matrix',
  
  // ============================================
  // API v1 — DEPRECATED (не использовать в новом коде)
  // ============================================
  
  /** 
   * @deprecated Использовать PRICES_FOR_DATES с direct=false, sorting=price 
   */
  CHEAP_PRICES: '/v1/prices/cheap',
  
  /** 
   * @deprecated Использовать PRICES_FOR_DATES с direct=true 
   */
  DIRECT_PRICES: '/v1/prices/direct',
  
  /** 
   * @deprecated Использовать GROUPED_PRICES с group_by=departure_at 
   */
  CALENDAR_PRICES: '/v1/prices/calendar',
  
  /** 
   * @deprecated Использовать PRICES_FOR_DATES с sorting=route, unique=true 
   */
  CITY_DIRECTIONS: '/v1/city-directions',
  
  /** 
   * @deprecated Использовать GROUPED_PRICES с group_by=month (без departure_at) 
   */
  MONTHLY_PRICES: '/v1/prices/monthly',
  
  /** 
   * ❌ ПРЕКРАЩЁН с 14.03.2022 — не использовать! 
   */
  // AIRLINE_DIRECTIONS: '/v1/airline-directions', // Не существует
  
  // ============================================
  // Утилиты
  // ============================================
  
  /** Определение местоположения пользователя по IP */
  WHEREAMI: '/whereami',
} as const;

export type AviasalesEndpoint = typeof AVIASALES_ENDPOINTS[keyof typeof AVIASALES_ENDPOINTS];

/**
 * Дефолтные значения согласно документации
 */
export const DEFAULTS = {
  CURRENCY: 'RUB',
  LIMIT: 30,
  MAX_LIMIT: 1000,
  PAGE: 1,
  SORTING: 'price' as const,
  TRIP_CLASS: 0 as const,         // Эконом
  SHOW_TO_AFFILIATES: true,
  FLEXIBILITY: 0,
} as const;

/**
 * Mapping trip_class для понятных названий
 */
export const TRIP_CLASS_MAP = {
  0: 'economy',
  1: 'business',
  2: 'first',
} as const;

/**
 * Обратный mapping для запросов
 */
export const TRIP_CLASS_VALUE = {
  economy: 0,
  business: 1,
  first: 2,
} as const;

/**
 * Генерация deeplink на Aviasales с affiliate маркером
 * 
 * @param origin - IATA код города вылета
 * @param destination - IATA код города прилёта
 * @param departDate - Дата вылета YYYY-MM-DD
 * @param returnDate - Дата возврата YYYY-MM-DD (опционально)
 * @param marker - Affiliate маркер
 * @returns URL для редиректа на Aviasales
 */
export function buildSearchUrl(
  origin: string,
  destination: string,
  departDate: string,
  returnDate?: string | null,
  marker?: string
): string {
  // Формат даты для URL: DDMM (без года)
  const formatUrlDate = (date: string): string => {
    const [, month, day] = date.split('-');
    return `${day}${month}`;
  };
  
  const departFormatted = formatUrlDate(departDate);
  const returnFormatted = returnDate ? formatUrlDate(returnDate) : '';
  
  // Формат: /search/MOW2506LON0107
  // origin + departDate + destination + returnDate (если есть)
  const path = `/search/${origin}${departFormatted}${destination}${returnFormatted}1`;
  
  const url = new URL(path, 'https://www.aviasales.ru');
  
  if (marker) {
    url.searchParams.set('marker', marker);
  }
  
  return url.toString();
}

/**
 * Генерация URL для результата поиска (если есть link из API)
 */
export function buildBookingUrl(link: string, marker?: string): string {
  const baseUrl = 'https://www.aviasales.ru';
  const url = new URL(link, baseUrl);
  
  if (marker) {
    url.searchParams.set('marker', marker);
  }
  
  return url.toString();
}
```

**✅ Критерии завершения:**
- [ ] Все эндпоинты определены
- [ ] `buildBookingUrl` генерирует корректные URL
- [ ] `pnpm run lint` — без ошибок

---

### Задача AVIA-3: Трансформеры (преобразование данных)

**🔗 Зависимости:** AVIA-1, AVIA-2

**📁 Создать файл:** `cms/src/integrations/travelpayouts/providers/aviasales/transformers.ts`

**📋 Требования:**

```typescript
// cms/src/integrations/travelpayouts/providers/aviasales/transformers.ts

import { buildBookingUrl, buildSearchUrl } from './endpoints';
import type {
  // API v2 types
  RawLatestPrice,
  RawMonthMatrixPrice,
  RawNearestPlace,
  RawWeekMatrixPrice,
  // API v1 types  
  RawCheapPrice,
  RawDirectPrice,
  RawCalendarPrice,
  RawCityDirection,
  RawMonthlyPrice,
  // API v3 types
  RawPriceForDate,
  // Normalized types
  NormalizedFlight,
  NormalizedDirection,
  NormalizedCalendarPrice,
} from './types';

/**
 * Генерировать уникальный ID билета
 * Детерминированный хэш для дедупликации
 */
function generateFlightId(
  origin: string,
  destination: string,
  departDate: string,
  price: number
): string {
  return `${origin}-${destination}-${departDate}-${price}`.toLowerCase();
}

// ============================================
// API v2 TRANSFORMERS
// ============================================

/**
 * Трансформировать /v2/prices/latest → NormalizedFlight
 */
export function transformLatestPrice(
  raw: RawLatestPrice,
  currency: string,
  marker?: string
): NormalizedFlight {
  const now = new Date();
  
  return {
    id: generateFlightId(raw.origin, raw.destination, raw.depart_date, raw.value),
    
    origin: raw.origin,
    destination: raw.destination,
    distance: raw.distance,
    
    departDate: raw.depart_date,
    returnDate: raw.return_date || null,
    
    price: raw.value,
    currency,
    tripClass: raw.trip_class,
    
    transfers: raw.number_of_changes,
    
    actual: raw.actual,
    foundAt: new Date(raw.found_at),
    fetchedAt: now,
    
    bookingUrl: buildSearchUrl(
      raw.origin, 
      raw.destination, 
      raw.depart_date, 
      raw.return_date || null,
      marker
    ),
  };
}

/**
 * Трансформировать массив /v2/prices/latest
 */
export function transformLatestPrices(
  raw: RawLatestPrice[],
  currency: string,
  marker?: string
): NormalizedFlight[] {
  return raw.map(price => transformLatestPrice(price, currency, marker));
}

/**
 * Трансформировать /v2/prices/month-matrix → NormalizedCalendarPrice
 */
export function transformMonthMatrixPrice(
  raw: RawMonthMatrixPrice,
  currency: string
): NormalizedCalendarPrice {
  return {
    date: raw.depart_date,
    price: raw.value,
    currency,
    origin: raw.origin,
    destination: raw.destination,
    transfers: raw.number_of_changes,
    tripClass: raw.trip_class,
    distance: raw.distance,
    returnDate: raw.return_date || null,
    actual: raw.actual,
    fetchedAt: new Date(),
  };
}

/**
 * Трансформировать массив /v2/prices/month-matrix
 */
export function transformMonthMatrix(
  raw: RawMonthMatrixPrice[],
  currency: string
): NormalizedCalendarPrice[] {
  return raw
    .map(price => transformMonthMatrixPrice(price, currency))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Трансформировать /v2/prices/nearest-places-matrix → NormalizedFlight
 */
export function transformNearestPlace(
  raw: RawNearestPlace,
  currency: string,
  marker?: string
): NormalizedFlight {
  const now = new Date();
  
  return {
    id: generateFlightId(raw.origin, raw.destination, raw.depart_date, raw.value),
    
    origin: raw.origin,
    destination: raw.destination,
    distance: raw.distance,
    
    departDate: raw.depart_date,
    returnDate: raw.return_date || null,
    
    price: raw.value,
    currency,
    tripClass: raw.trip_class,
    
    transfers: raw.number_of_changes,
    duration: raw.duration || undefined,
    gate: raw.gate,
    
    actual: raw.actual,
    foundAt: new Date(raw.found_at),
    fetchedAt: now,
    
    bookingUrl: buildSearchUrl(raw.origin, raw.destination, raw.depart_date, raw.return_date, marker),
  };
}

/**
 * Трансформировать массив /v2/prices/nearest-places-matrix
 */
export function transformNearestPlaces(
  raw: RawNearestPlace[],
  currency: string,
  marker?: string
): NormalizedFlight[] {
  return raw.map(price => transformNearestPlace(price, currency, marker));
}

/**
 * Трансформировать /v2/prices/week-matrix → NormalizedCalendarPrice
 */
export function transformWeekMatrix(
  raw: RawWeekMatrixPrice[],
  currency: string
): NormalizedCalendarPrice[] {
  return raw
    .map(price => ({
      date: price.depart_date,
      price: price.value,
      currency,
      origin: price.origin,
      destination: price.destination,
      transfers: price.number_of_changes,
      tripClass: price.trip_class,
      distance: price.distance,
      returnDate: price.return_date || null,
      actual: price.actual,
      fetchedAt: new Date(),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

// ============================================
// API v1 TRANSFORMERS (для совместимости)
// ============================================

/**
 * Трансформировать /v1/prices/cheap (вложенная структура)
 */
export function transformCheapPrices(
  raw: Record<string, Record<string, RawCheapPrice>>,
  currency: string,
  origin: string,
  marker?: string
): NormalizedFlight[] {
  const results: NormalizedFlight[] = [];
  const now = new Date();

  for (const [destination, byTransfers] of Object.entries(raw)) {
    for (const [transferKey, price] of Object.entries(byTransfers)) {
      const departDate = price.departure_at.split('T')[0]; // Extract YYYY-MM-DD
      
      results.push({
        id: generateFlightId(origin, destination, departDate, price.price),
        origin,
        destination,
        departDate: price.departure_at,
        returnDate: price.return_at,
        price: price.price,
        currency,
        tripClass: 0, // v1 API — только эконом
        airline: price.airline,
        flightNumber: String(price.flight_number),
        transfers: parseInt(transferKey, 10) || 0,
        actual: new Date(price.expires_at) > now,
        foundAt: now,
        fetchedAt: now,
        bookingUrl: buildSearchUrl(origin, destination, departDate, null, marker),
      });
    }
  }

  return results.sort((a, b) => a.price - b.price);
}

/**
 * Трансформировать /v1/prices/direct
 */
export function transformDirectPrices(
  raw: Record<string, Record<string, RawDirectPrice>>,
  currency: string,
  origin: string,
  marker?: string
): NormalizedFlight[] {
  // Структура идентична cheap, но все transfers = 0
  return transformCheapPrices(raw, currency, origin, marker)
    .map(flight => ({ ...flight, transfers: 0 }));
}

/**
 * Трансформировать /v1/prices/calendar
 */
export function transformCalendarPrices(
  raw: Record<string, RawCalendarPrice>,
  currency: string
): NormalizedCalendarPrice[] {
  return Object.entries(raw)
    .map(([date, price]) => ({
      date,
      price: price.price,
      currency,
      origin: price.origin,
      destination: price.destination,
      airline: price.airline,
      transfers: price.transfers,
      tripClass: 0 as const,
      returnDate: price.return_at,
      actual: new Date(price.expires_at) > new Date(),
      fetchedAt: new Date(),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Трансформировать /v1/city-directions → NormalizedDirection
 */
export function transformCityDirection(
  raw: RawCityDirection,
  currency: string,
  marker?: string
): NormalizedDirection {
  const departDate = raw.departure_at.split('T')[0];
  
  return {
    id: generateFlightId(raw.origin, raw.destination, departDate, raw.price),
    origin: raw.origin,
    destination: raw.destination,
    price: raw.price,
    currency,
    airline: raw.airline,
    transfers: raw.transfers,
    departDate: raw.departure_at,
    returnDate: raw.return_at,
    expiresAt: new Date(raw.expires_at),
    fetchedAt: new Date(),
  };
}

/**
 * Трансформировать объект /v1/city-directions в массив
 */
export function transformCityDirections(
  raw: Record<string, RawCityDirection>,
  currency: string,
  marker?: string
): NormalizedDirection[] {
  return Object.values(raw)
    .map(dir => transformCityDirection(dir, currency, marker))
    .sort((a, b) => a.price - b.price);
}

/**
 * Трансформировать /v1/prices/monthly
 */
export function transformMonthlyPrices(
  raw: Record<string, RawMonthlyPrice>,
  currency: string
): NormalizedCalendarPrice[] {
  return Object.entries(raw)
    .map(([month, price]) => ({
      date: month, // YYYY-MM
      price: price.price,
      currency,
      origin: price.origin,
      destination: price.destination,
      airline: price.airline,
      transfers: price.transfers,
      tripClass: 0 as const,
      returnDate: price.return_at,
      actual: new Date(price.expires_at) > new Date(),
      fetchedAt: new Date(),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

// ============================================
// API v3 TRANSFORMERS (ПРЕДПОЧТИТЕЛЬНЫЕ)
// ============================================

/**
 * Трансформировать /aviasales/v3/prices_for_dates
 * Основной трансформер для поиска по датам
 */
export function transformPricesForDates(
  raw: RawPriceForDate[],
  currency: string,
  marker?: string
): NormalizedFlight[] {
  const now = new Date();

  return raw.map(price => ({
    id: generateFlightId(price.origin, price.destination, price.departure_at.split('T')[0], price.price),
    origin: price.origin,
    originAirport: price.origin_airport,
    destination: price.destination,
    destinationAirport: price.destination_airport,
    departDate: price.departure_at,
    returnDate: price.return_at || null,
    price: price.price,
    currency,
    tripClass: 0 as const,
    airline: price.airline,
    flightNumber: price.flight_number,
    transfers: price.transfers,
    duration: price.duration,
    durationTo: price.duration_to,
    durationBack: price.duration_back,
    returnTransfers: price.return_transfers,
    actual: true,
    foundAt: now,
    fetchedAt: now,
    bookingUrl: buildBookingUrl(price.link, marker),
  }));
}

/**
 * Трансформировать /aviasales/v3/grouped_prices
 * Для календаря и группировки по месяцам
 */
export function transformGroupedPrices(
  raw: RawGroupedPrice[],
  groupBy: 'departure_at' | 'return_at' | 'month',
  currency: string
): NormalizedCalendarPrice[] {
  return raw.map(price => ({
    date: price.departure_at, // или month для group_by=month
    price: price.price,
    currency,
    origin: price.origin,
    destination: price.destination,
    airline: price.airline,
    transfers: price.transfers,
    tripClass: 0 as const,
    returnDate: price.return_at || null,
    actual: true,
    fetchedAt: new Date(),
  })).sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Трансформировать /aviasales/v3/get_latest_prices
 */
export function transformLatestPricesV3(
  raw: RawLatestPriceV3[],
  currency: string,
  marker?: string
): NormalizedFlight[] {
  const now = new Date();

  return raw.map(price => ({
    id: generateFlightId(price.origin, price.destination, price.departure_at.split('T')[0], price.price),
    origin: price.origin,
    originAirport: price.origin_airport,
    destination: price.destination,
    destinationAirport: price.destination_airport,
    departDate: price.departure_at,
    returnDate: price.return_at || null,
    price: price.price,
    currency,
    tripClass: 0 as const,
    airline: price.airline,
    flightNumber: price.flight_number,
    transfers: price.transfers,
    duration: price.duration,
    actual: true,
    foundAt: now,
    fetchedAt: now,
    bookingUrl: buildBookingUrl(price.link, marker),
  }));
}

/**
 * Трансформировать /aviasales/v3/get_special_offers
 */
export function transformSpecialOffers(
  raw: RawSpecialOffer[],
  currency: string,
  marker?: string
): NormalizedFlight[] {
  const now = new Date();

  return raw.map(offer => ({
    id: generateFlightId(offer.origin, offer.destination, offer.departure_at.split('T')[0], offer.price),
    origin: offer.origin,
    originAirport: offer.origin_airport,
    destination: offer.destination,
    destinationAirport: offer.destination_airport,
    departDate: offer.departure_at,
    returnDate: offer.return_at || null,
    price: offer.price,
    currency,
    tripClass: 0 as const,
    airline: offer.airline,
    flightNumber: offer.flight_number,
    transfers: offer.transfers,
    duration: offer.duration,
    actual: true,
    foundAt: now,
    fetchedAt: now,
    bookingUrl: buildBookingUrl(offer.link, marker),
  }));
}

/**
 * Трансформировать /aviasales/v3/get_popular_directions
 * Направления В указанный город (откуда летят)
 */
export function transformPopularDirections(
  raw: RawPopularOrigin[],
  currency: string,
  marker?: string
): NormalizedDirection[] {
  const now = new Date();
  
  return raw.map(dir => ({
    id: generateFlightId(dir.origin, dir.destination, dir.departure_at?.split('T')[0] || '', dir.price),
    origin: dir.origin,
    destination: dir.destination,
    price: dir.price,
    currency,
    airline: dir.airline,
    transfers: dir.transfers,
    departDate: dir.departure_at,
    returnDate: dir.return_at || null,
    expiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000), // +7 дней
    fetchedAt: now,
  })).sort((a, b) => a.price - b.price);
}

/**
 * Трансформировать /aviasales/v3/search_by_price_range
 */
export function transformSearchByPriceRange(
  raw: RawPriceRangeResult[],
  currency: string,
  marker?: string
): NormalizedFlight[] {
  const now = new Date();

  return raw.map(price => ({
    id: generateFlightId(price.origin, price.destination, price.departure_at.split('T')[0], price.price),
    origin: price.origin,
    originAirport: price.origin_airport,
    destination: price.destination,
    destinationAirport: price.destination_airport,
    departDate: price.departure_at,
    returnDate: price.return_at || null,
    price: price.price,
    currency,
    tripClass: 0 as const,
    airline: price.airline,
    flightNumber: price.flight_number,
    transfers: price.transfers,
    duration: price.duration,
    actual: true,
    foundAt: now,
    fetchedAt: now,
    bookingUrl: buildBookingUrl(price.link, marker),
  }));
}
```

**✅ Критерии завершения:**
- [ ] Все трансформеры для v1, v2, v3 API реализованы
- [ ] ID генерируется детерминированно
- [ ] `pnpm run lint` — без ошибок

---

### Задача AVIA-4: Aviasales Provider

**🔗 Зависимости:** AVIA-1, AVIA-2, AVIA-3

**📁 Создать файл:** `cms/src/integrations/travelpayouts/providers/aviasales/index.ts`

**📋 Требования:**

```typescript
// cms/src/integrations/travelpayouts/providers/aviasales/index.ts

import { BaseProvider } from '../base-provider';
import { aviasalesConfig } from '../../config';
import { AVIASALES_ENDPOINTS, DEFAULTS } from './endpoints';
import {
  // v3 transformers (ПРЕДПОЧТИТЕЛЬНЫЕ)
  transformPricesForDates,
  transformGroupedPrices,
  transformLatestPricesV3,
  transformSpecialOffers,
  transformPopularDirections,
  transformSearchByPriceRange,
  // v2 transformers
  transformMonthMatrix,
  transformNearestPlaces,
  transformWeekMatrix,
  // v1 transformers (deprecated)
  transformCheapPrices,
  transformDirectPrices,
  transformCalendarPrices,
  transformCityDirections,
  transformMonthlyPrices,
} from './transformers';
import type {
  // v3 Params (ПРЕДПОЧТИТЕЛЬНЫЕ)
  PricesForDatesParams,
  GroupedPricesParams,
  GetLatestPricesParams,
  SpecialOffersParams,
  PopularDirectionsParams,
  SearchByPriceRangeParams,
  // v2 Params
  MonthMatrixParams,
  NearestPlacesMatrixParams,
  WeekMatrixParams,
  // v1 Params (deprecated)
  CheapPricesParams,
  DirectPricesParams,
  CalendarPricesParams,
  CityDirectionsParams,
  MonthlyPricesParams,
  // Utility
  GeoContext,
  // v3 Responses (ПРЕДПОЧТИТЕЛЬНЫЕ)
  PricesForDatesResponse,
  GroupedPricesResponse,
  GetLatestPricesResponse,
  SpecialOffersResponse,
  PopularDirectionsResponse,
  SearchByPriceRangeResponse,
  // v2 Responses
  MonthMatrixResponse,
  NearestPlacesMatrixResponse,
  WeekMatrixResponse,
  // v1 Responses (deprecated)
  CheapPricesResponse,
  DirectPricesResponse,
  CalendarPricesResponse,
  CityDirectionsResponse,
  MonthlyPricesResponse,
  // Normalized
  NormalizedFlight,
  NormalizedDirection,
  NormalizedCalendarPrice,
} from './types';
import type { ApiResponse } from '../../types';

export class AviasalesProvider extends BaseProvider {
  constructor() {
    super(aviasalesConfig);
  }

  get name(): string {
    return 'aviasales';
  }

  // ============================================
  // API v3 МЕТОДЫ (ПРЕДПОЧТИТЕЛЬНЫЕ — используйте их!)
  // ============================================

  /**
   * 🌟 ОСНОВНОЙ МЕТОД: Цены для конкретных дат
   * Endpoint: /aviasales/v3/prices_for_dates
   * Заменяет: v1/cheap, v1/direct, v1/city-directions, v2/latest
   * 
   * @param params.origin - IATA код города вылета (обязательный)
   * @param params.destination - IATA код города прилёта
   * @param params.departure_at - Дата вылета YYYY-MM или YYYY-MM-DD
   * @param params.return_at - Дата возврата YYYY-MM или YYYY-MM-DD
   * @param params.direct - true для прямых рейсов
   * @param params.sorting - price | route | distance_unit_price
   * @param params.unique - true для одного результата на направление
   * @param params.limit - до 1000 (default: 30)
   */
  async getPricesForDates(
    params: Omit<PricesForDatesParams, 'token'>
  ): Promise<ApiResponse<NormalizedFlight[]>> {
    return this.cachedRequest<PricesForDatesResponse, NormalizedFlight[]>(
      AVIASALES_ENDPOINTS.PRICES_FOR_DATES,
      {
        origin: params.origin,
        destination: params.destination,
        departure_at: params.departure_at,
        return_at: params.return_at,
        one_way: params.one_way,
        direct: params.direct,
        market: params.market,
        currency: params.currency || DEFAULTS.CURRENCY,
        sorting: params.sorting || DEFAULTS.SORTING,
        unique: params.unique,
        limit: params.limit || DEFAULTS.LIMIT,
        page: params.page || DEFAULTS.PAGE,
      },
      'flights.prices.v3.dates',
      (raw) => transformPricesForDates(raw.data, raw.currency, this.config.marker)
    );
  }

  /**
   * 🌟 Сгруппированные цены (для календаря/виджетов)
   * Endpoint: /aviasales/v3/grouped_prices
   * Заменяет: v1/calendar, v1/monthly
   * 
   * @param params.group_by - departure_at | return_at | month
   */
  async getGroupedPrices(
    params: Omit<GroupedPricesParams, 'token'>
  ): Promise<ApiResponse<NormalizedCalendarPrice[]>> {
    return this.cachedRequest<GroupedPricesResponse, NormalizedCalendarPrice[]>(
      AVIASALES_ENDPOINTS.GROUPED_PRICES,
      {
        origin: params.origin,
        destination: params.destination,
        departure_at: params.departure_at,
        return_at: params.return_at,
        group_by: params.group_by || 'departure_at',
        market: params.market,
        currency: params.currency || DEFAULTS.CURRENCY,
        sorting: params.sorting,
        trip_duration: params.trip_duration,
      },
      'flights.prices.v3.grouped',
      (raw) => transformGroupedPrices(raw.data, params.group_by || 'departure_at', raw.currency)
    );
  }

  /**
   * Последние цены v3
   * Endpoint: /aviasales/v3/get_latest_prices
   */
  async getLatestPricesV3(
    params: Omit<GetLatestPricesParams, 'token'>
  ): Promise<ApiResponse<NormalizedFlight[]>> {
    return this.cachedRequest<GetLatestPricesResponse, NormalizedFlight[]>(
      AVIASALES_ENDPOINTS.GET_LATEST_PRICES,
      {
        origin: params.origin,
        destination: params.destination,
        beginning_of_period: params.beginning_of_period,
        one_way: params.one_way,
        period_type: params.period_type,
        currency: params.currency || DEFAULTS.CURRENCY,
        limit: params.limit || DEFAULTS.LIMIT,
        page: params.page || DEFAULTS.PAGE,
        sorting: params.sorting || DEFAULTS.SORTING,
      },
      'flights.prices.v3.latest',
      (raw) => transformLatestPricesV3(raw.data, raw.currency, this.config.marker)
    );
  }

  /**
   * 🌟 Спецпредложения
   * Endpoint: /aviasales/v3/get_special_offers
   * Заменяет: v2/special-offers (deprecated 01.11.2021)
   */
  async getSpecialOffers(
    params: Omit<SpecialOffersParams, 'token'>
  ): Promise<ApiResponse<NormalizedFlight[]>> {
    return this.cachedRequest<SpecialOffersResponse, NormalizedFlight[]>(
      AVIASALES_ENDPOINTS.GET_SPECIAL_OFFERS,
      {
        origin: params.origin,
        destination: params.destination,
        locale: params.locale || 'ru',
        currency: params.currency || DEFAULTS.CURRENCY,
      },
      'flights.prices.v3.special',
      (raw) => transformSpecialOffers(raw.data, raw.currency, this.config.marker)
    );
  }

  /**
   * Популярные направления В город (откуда летят)
   * Endpoint: /aviasales/v3/get_popular_directions
   * Полезно для страниц городов: "Откуда летят в Сочи"
   */
  async getPopularDirectionsTo(
    params: Omit<PopularDirectionsParams, 'token'>
  ): Promise<ApiResponse<NormalizedDirection[]>> {
    return this.cachedRequest<PopularDirectionsResponse, NormalizedDirection[]>(
      AVIASALES_ENDPOINTS.GET_POPULAR_DIRECTIONS,
      {
        destination: params.destination,
        currency: params.currency || DEFAULTS.CURRENCY,
      },
      'flights.directions.v3.popular',
      (raw) => transformPopularDirections(raw.data, raw.currency, this.config.marker)
    );
  }

  /**
   * Поиск по диапазону цен
   * Endpoint: /aviasales/v3/search_by_price_range
   */
  async searchByPriceRange(
    params: Omit<SearchByPriceRangeParams, 'token'>
  ): Promise<ApiResponse<NormalizedFlight[]>> {
    return this.cachedRequest<SearchByPriceRangeResponse, NormalizedFlight[]>(
      AVIASALES_ENDPOINTS.SEARCH_BY_PRICE_RANGE,
      {
        origin: params.origin,
        destination: params.destination,
        departure_at: params.departure_at,
        return_at: params.return_at,
        price_from: params.price_from,
        price_to: params.price_to,
        currency: params.currency || DEFAULTS.CURRENCY,
        limit: params.limit || DEFAULTS.LIMIT,
      },
      'flights.prices.v3.range',
      (raw) => transformSearchByPriceRange(raw.data, raw.currency, this.config.marker)
    );
  }

  // ============================================
  // API v2 МЕТОДЫ (совместимость — не deprecated)
  // ============================================

  /**
   * Получить календарь цен на месяц
   * Endpoint: /v2/prices/month-matrix
   */
  async getMonthMatrix(
    params: Omit<MonthMatrixParams, 'token'>
  ): Promise<ApiResponse<NormalizedCalendarPrice[]>> {
    return this.cachedRequest<MonthMatrixResponse, NormalizedCalendarPrice[]>(
      AVIASALES_ENDPOINTS.MONTH_MATRIX,
      {
        origin: params.origin,
        destination: params.destination,
        month: params.month,
        currency: params.currency || DEFAULTS.CURRENCY,
        show_to_affiliates: params.show_to_affiliates ?? DEFAULTS.SHOW_TO_AFFILIATES,
      },
      'flights.prices.calendar',
      (raw) => transformMonthMatrix(raw.data, params.currency || DEFAULTS.CURRENCY)
    );
  }

  /**
   * Получить цены на ближайшие города
   * Endpoint: /v2/prices/nearest-places-matrix
   */
  async getNearestPlacesMatrix(
    params: Omit<NearestPlacesMatrixParams, 'token'>
  ): Promise<ApiResponse<NormalizedFlight[]>> {
    return this.cachedRequest<NearestPlacesMatrixResponse, NormalizedFlight[]>(
      AVIASALES_ENDPOINTS.NEAREST_PLACES_MATRIX,
      {
        origin: params.origin,
        destination: params.destination,
        depart_date: params.depart_date,
        return_date: params.return_date,
        flexibility: params.flexibility ?? DEFAULTS.FLEXIBILITY,
        distance: params.distance,
        limit: params.limit,
        currency: params.currency || DEFAULTS.CURRENCY,
        show_to_affiliates: params.show_to_affiliates ?? DEFAULTS.SHOW_TO_AFFILIATES,
      },
      'flights.prices.nearest',
      (raw) => transformNearestPlaces(raw.prices, params.currency || DEFAULTS.CURRENCY, this.config.marker)
    );
  }

  /**
   * Получить недельную матрицу цен
   * Endpoint: /v2/prices/week-matrix
   */
  async getWeekMatrix(
    params: Omit<WeekMatrixParams, 'token'>
  ): Promise<ApiResponse<NormalizedCalendarPrice[]>> {
    return this.cachedRequest<WeekMatrixResponse, NormalizedCalendarPrice[]>(
      AVIASALES_ENDPOINTS.WEEK_MATRIX,
      {
        origin: params.origin,
        destination: params.destination,
        depart_date: params.depart_date,
        return_date: params.return_date,
        currency: params.currency || DEFAULTS.CURRENCY,
        show_to_affiliates: params.show_to_affiliates ?? DEFAULTS.SHOW_TO_AFFILIATES,
      },
      'flights.prices.calendar',
      (raw) => transformWeekMatrix(raw.data, params.currency || DEFAULTS.CURRENCY)
    );
  }

  // ============================================
  // API v1 МЕТОДЫ — DEPRECATED (используйте v3 методы выше!)
  // ============================================

  /**
   * @deprecated Использовать getPricesForDates({ direct: false, sorting: 'price' })
   * Получить самые дешёвые билеты
   */
  async getCheapPrices(
    params: Omit<CheapPricesParams, 'token'>
  ): Promise<ApiResponse<NormalizedFlight[]>> {
    console.warn('[DEPRECATED] getCheapPrices — используйте getPricesForDates вместо');
    return this.cachedRequest<CheapPricesResponse, NormalizedFlight[]>(
      AVIASALES_ENDPOINTS.CHEAP_PRICES,
      {
        origin: params.origin,
        destination: params.destination,
        depart_date: params.depart_date,
        return_date: params.return_date,
        currency: params.currency || DEFAULTS.CURRENCY,
        page: params.page,
      },
      'flights.prices.cheap',
      (raw) => transformCheapPrices(
        raw.data,
        raw.currency,
        params.origin,
        this.config.marker
      )
    );
  }

  /**
   * @deprecated Использовать getPricesForDates({ direct: true })
   * Получить только прямые рейсы
   */
  async getDirectFlights(
    params: Omit<DirectPricesParams, 'token'>
  ): Promise<ApiResponse<NormalizedFlight[]>> {
    console.warn('[DEPRECATED] getDirectFlights — используйте getPricesForDates({ direct: true })');
    return this.cachedRequest<DirectPricesResponse, NormalizedFlight[]>(
      AVIASALES_ENDPOINTS.DIRECT_PRICES,
      {
        origin: params.origin,
        destination: params.destination,
        depart_date: params.depart_date,
        return_date: params.return_date,
        currency: params.currency || DEFAULTS.CURRENCY,
      },
      'flights.prices.direct',
      (raw) => transformDirectPrices(
        raw.data,
        raw.currency,
        params.origin,
        this.config.marker
      )
    );
  }

  /**
   * @deprecated Использовать getGroupedPrices({ group_by: 'departure_at' })
   * Получить цены на каждый день месяца
   */
  async getCalendarPrices(
    params: Omit<CalendarPricesParams, 'token'>
  ): Promise<ApiResponse<NormalizedCalendarPrice[]>> {
    console.warn('[DEPRECATED] getCalendarPrices — используйте getGroupedPrices вместо');
    return this.cachedRequest<CalendarPricesResponse, NormalizedCalendarPrice[]>(
      AVIASALES_ENDPOINTS.CALENDAR_PRICES,
      {
        origin: params.origin,
        destination: params.destination,
        depart_date: params.depart_date,
        return_date: params.return_date,
        calendar_type: params.calendar_type,
        trip_duration: params.trip_duration,
        currency: params.currency || DEFAULTS.CURRENCY,
      },
      'flights.prices.calendar',
      (raw) => transformCalendarPrices(raw.data, raw.currency)
    );
  }

  /**
   * @deprecated Использовать getPricesForDates({ sorting: 'route', unique: true })
   * Получить популярные направления ИЗ города
   */
  async getPopularDirections(
    params: Omit<CityDirectionsParams, 'token'>
  ): Promise<ApiResponse<NormalizedDirection[]>> {
    console.warn('[DEPRECATED] getPopularDirections — используйте getPricesForDates вместо');
    return this.cachedRequest<CityDirectionsResponse, NormalizedDirection[]>(
      AVIASALES_ENDPOINTS.CITY_DIRECTIONS,
      {
        origin: params.origin,
        currency: params.currency || DEFAULTS.CURRENCY,
      },
      'flights.directions.popular',
      (raw) => transformCityDirections(raw.data, raw.currency, this.config.marker)
    );
  }

  /**
   * @deprecated Использовать getGroupedPrices({ group_by: 'month' }) без departure_at
   * Получить минимальные цены по месяцам за год
   */
  async getMonthlyPrices(
    params: Omit<MonthlyPricesParams, 'token'>
  ): Promise<ApiResponse<NormalizedCalendarPrice[]>> {
    console.warn('[DEPRECATED] getMonthlyPrices — используйте getGroupedPrices({ group_by: "month" })');
    return this.cachedRequest<MonthlyPricesResponse, NormalizedCalendarPrice[]>(
      AVIASALES_ENDPOINTS.MONTHLY_PRICES,
      {
        origin: params.origin,
        destination: params.destination,
        currency: params.currency || DEFAULTS.CURRENCY,
      },
      'flights.prices.monthly',
      (raw) => transformMonthlyPrices(raw.data, raw.currency)
    );
  }

  // ============================================
  // УТИЛИТЫ
  // ============================================

  /**
   * Определить местоположение пользователя по IP
   * Endpoint: /whereami
   */
  async getGeoLocation(): Promise<ApiResponse<GeoContext>> {
    return this.request<GeoContext>(
      AVIASALES_ENDPOINTS.WHEREAMI,
      {}
    );
  }

  /**
   * Получить направления с учётом геолокации посетителя
   * Комбинирует данные для персонализированной выдачи
   */
  async getPersonalizedDirections(
    geoContext?: GeoContext,
    limit: number = 10
  ): Promise<ApiResponse<NormalizedDirection[]>> {
    const origin = geoContext?.iata || 'MOW';
    
    const result = await this.getPopularDirections({ origin });
    
    if (result.success && result.data) {
      return {
        ...result,
        data: result.data.slice(0, limit),
      };
    }
    
    return result;
  }
}

// Singleton instance
export const aviasalesProvider = new AviasalesProvider();

// Re-export types
export * from './types';
export * from './endpoints';
```

**✅ Критерии завершения:**
- [ ] Все методы v1, v2, v3 API реализованы
- [ ] Используется кеширование через `cachedRequest`
- [ ] `getGeoLocation` для определения города пользователя
- [ ] `getPersonalizedDirections` учитывает геолокацию
- [ ] Добавить экспорт в `cms/src/integrations/travelpayouts/index.ts`
- [ ] `pnpm run lint` — без ошибок

---

### Задача AVIA-5: API Route — основной поиск

**🔗 Зависимости:** AVIA-4

**📁 Создать файл:** `cms/src/app/api/travelpayouts/flights/route.ts`

**📋 Требования:**

```typescript
// cms/src/app/api/travelpayouts/flights/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { parseGeoHeaders } from '@/integrations/travelpayouts/utils/geo';

export const dynamic = 'force-dynamic';

/**
 * GET /api/travelpayouts/flights
 * 
 * Query params:
 * - origin (required): IATA код города вылета
 * - destination: IATA код города прилёта
 * - departDate: YYYY-MM-DD или YYYY-MM
 * - returnDate: YYYY-MM-DD или YYYY-MM
 * - currency: RUB, USD, EUR (default: RUB)
 * - direct: true/false
 * - oneWay: true/false
 * - sorting: price | route | distance_unit_price (default: price)
 * - limit: number (default: 30, max: 1000)
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  
  // Валидация
  const origin = searchParams.get('origin');
  if (!origin) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'MISSING_ORIGIN',
          message: 'Query parameter "origin" is required',
        },
      },
      { status: 400 }
    );
  }

  // Собрать параметры для v3 API
  const params = {
    origin: origin.toUpperCase(),
    destination: searchParams.get('destination')?.toUpperCase(),
    departure_at: searchParams.get('departDate') || undefined,
    return_at: searchParams.get('returnDate') || undefined,
    currency: searchParams.get('currency') || 'RUB',
    direct: searchParams.get('direct') === 'true' ? true : undefined,
    one_way: searchParams.get('oneWay') === 'true' ? true : undefined,
    sorting: (searchParams.get('sorting') as 'price' | 'route' | 'distance_unit_price') || 'price',
    limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : 30,
  };

  // Геоконтекст для логирования
  const geo = parseGeoHeaders(request.headers);
  console.log(`[flights] Search from ${geo.ip}: ${params.origin} → ${params.destination || 'any'}`);

  // 🌟 Всегда используем v3 API: getPricesForDates
  const result = await aviasalesProvider.getPricesForDates(params);

  if (!result.success) {
    return NextResponse.json(result, { status: 500 });
  }

  return NextResponse.json(result, {
    headers: {
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    },
  });
}
```

**✅ Критерии завершения:**
- [ ] Endpoint работает
- [ ] Использует v3 API getPricesForDates
- [ ] Валидация параметров
- [ ] Cache-Control headers установлены
- [ ] `pnpm run lint` — без ошибок

---

### Задача AVIA-6: API Route — популярные направления

**🔗 Зависимости:** AVIA-4

**📁 Создать файл:** `cms/src/app/api/travelpayouts/flights/directions/route.ts`

**📋 Требования:**

```typescript
// cms/src/app/api/travelpayouts/flights/directions/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { parseGeoHeaders, getCityFromGeo } from '@/integrations/travelpayouts/utils/geo';

export const dynamic = 'force-dynamic';

/**
 * GET /api/travelpayouts/flights/directions
 * 
 * Популярные направления.
 * 
 * Два режима:
 * 1. mode=from (default): направления ИЗ города origin
 *    Использует v3/prices_for_dates с sorting=route, unique=true
 * 
 * 2. mode=to: направления В город destination
 *    Использует v3/get_popular_directions
 * 
 * Query params:
 * - origin: IATA код (для mode=from, опционально — определяется по гео)
 * - destination: IATA код (для mode=to)
 * - mode: from | to (default: from)
 * - currency: RUB, USD, EUR (default: RUB)
 * - limit: number (default: 10)
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const geo = parseGeoHeaders(request.headers);
  
	const mode = (url.searchParams.get('mode') as FlightSearchMode) || 'upcoming';
  const currency = searchParams.get('currency') || 'RUB';
  const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : 10;

  let result;
  
  if (mode === 'to') {
    // 🌟 Направления В город — v3/get_popular_directions
    const destination = searchParams.get('destination')?.toUpperCase();
    if (!destination) {
      return NextResponse.json(
        { success: false, error: { code: 'MISSING_DESTINATION', message: '"destination" required for mode=to' } },
        { status: 400 }
      );
    }
    
    console.log(`[directions] Directions TO ${destination} from ${geo.ip}`);
    result = await aviasalesProvider.getPopularDirectionsTo({ destination, currency });
    
  } else {
    // 🌟 Направления ИЗ города — v3/prices_for_dates с sorting=route
    const origin = searchParams.get('origin')?.toUpperCase() || getCityFromGeo(geo);
    
    console.log(`[directions] Directions FROM ${origin} from ${geo.ip}`);
    result = await aviasalesProvider.getPricesForDates({
      origin,
      currency,
      sorting: 'route',
      unique: true,
      limit,
    });
  }

  if (!result.success) {
    return NextResponse.json(result, { status: 500 });
  }

  // Добавить метаданные о геолокации в ответ
  return NextResponse.json({
    ...result,
    geo: {
      detected: !searchParams.get('origin'),
      origin,
      visitorCountry: geo.country,
    },
  }, {
    headers: {
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200',
    },
  });
}
```

**✅ Критерии завершения:**
- [ ] Автоопределение origin по геолокации работает
- [ ] Возвращает метаданные о гео
- [ ] `pnpm run lint` — без ошибок

---

### Задача AVIA-7: API Route — календарь цен

**🔗 Зависимости:** AVIA-4

**📁 Создать файл:** `cms/src/app/api/travelpayouts/flights/calendar/route.ts`

**📋 Требования:**

```typescript
// cms/src/app/api/travelpayouts/flights/calendar/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';

export const dynamic = 'force-dynamic';

/**
 * GET /api/travelpayouts/flights/calendar
 * 
 * Календарь минимальных цен.
 * 🌟 Использует v3/grouped_prices (предпочтительно)
 * 
 * Query params:
 * - origin (required): IATA код
 * - destination (required): IATA код
 * - departure_at: YYYY-MM (месяц для поиска)
 * - group_by: departure_at | return_at | month (default: departure_at)
 * - trip_duration: число дней (для RT билетов)
 * - currency: RUB, USD, EUR (default: RUB)
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const origin = searchParams.get('origin');
  const destination = searchParams.get('destination');

  if (!origin || !destination) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'MISSING_PARAMS',
          message: 'Both "origin" and "destination" are required',
        },
      },
      { status: 400 }
    );
  }

  // 🌟 Используем v3 API: getGroupedPrices
  const params = {
    origin: origin.toUpperCase(),
    destination: destination.toUpperCase(),
    departure_at: searchParams.get('departure_at') || searchParams.get('month') || undefined,
    group_by: (searchParams.get('group_by') as 'departure_at' | 'return_at' | 'month') || 'departure_at',
    trip_duration: searchParams.get('trip_duration') ? parseInt(searchParams.get('trip_duration')!, 10) : undefined,
    currency: searchParams.get('currency') || 'RUB',
  };

  const result = await aviasalesProvider.getGroupedPrices(params);  const result = await aviasalesProvider.getGroupedPrices(params);

  if (!result.success) {
    return NextResponse.json(result, { status: 500 });
  }

  // Добавить агрегированную статистику
  const prices = result.data || [];
  const stats = {
    minPrice: prices.length > 0 ? Math.min(...prices.map(p => p.price)) : null,
    maxPrice: prices.length > 0 ? Math.max(...prices.map(p => p.price)) : null,
    avgPrice: prices.length > 0 
      ? Math.round(prices.reduce((sum, p) => sum + p.price, 0) / prices.length) 
      : null,
    daysWithPrices: prices.length,
    groupBy: params.group_by,
  };

  return NextResponse.json({
    ...result,
    stats,
  }, {
    headers: {
      'Cache-Control': 'public, s-maxage=21600, stale-while-revalidate=43200',
    },
  });
}
```

**✅ Критерии завершения:**
- [ ] Использует v3 API getGroupedPrices
- [ ] Возвращает календарь цен
- [ ] Добавлена статистика (min/max/avg)
- [ ] `pnpm run lint` — без ошибок

---

### Задача AVIA-8: API Route — спецпредложения

**🔗 Зависимости:** AVIA-4

**📁 Создать файл:** `cms/src/app/api/travelpayouts/flights/special-offers/route.ts`

**📋 Требования:**

```typescript
// cms/src/app/api/travelpayouts/flights/special-offers/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';
import { parseGeoHeaders, getCityFromGeo } from '@/integrations/travelpayouts/utils/geo';

export const dynamic = 'force-dynamic';

/**
 * GET /api/travelpayouts/flights/special-offers
 * 
 * 🌟 Спецпредложения (v3 API)
 * 
 * Query params:
 * - origin: IATA код (опционально, по гео)
 * - destination: IATA код (опционально)
 * - locale: ru | en (default: ru)
 * - currency: RUB, USD, EUR (default: RUB)
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const geo = parseGeoHeaders(request.headers);
  
  const origin = searchParams.get('origin')?.toUpperCase() || getCityFromGeo(geo);
  
  // 🌟 Используем v3 API: getSpecialOffers
  const params = {
    origin,
    destination: searchParams.get('destination')?.toUpperCase(),
    locale: (searchParams.get('locale') as 'ru' | 'en') || 'ru',
    currency: searchParams.get('currency') || 'RUB',
  };

  const result = await aviasalesProvider.getSpecialOffers(params);

  if (!result.success) {
    return NextResponse.json(result, { status: 500 });
  }

  return NextResponse.json(result, {
    headers: {
      'Cache-Control': 'public, s-maxage=7200, stale-while-revalidate=14400',
    },
  });
}
```

**✅ Критерии завершения:**
- [ ] Использует v3 API getSpecialOffers
- [ ] Endpoint работает
- [ ] `pnpm run lint` — без ошибок

---

### Задача AVIA-9: API Route — поиск по диапазону цен

**🔗 Зависимости:** AVIA-4

**📁 Создать файл:** `cms/src/app/api/travelpayouts/flights/price-range/route.ts`

**📋 Требования:**

```typescript
// cms/src/app/api/travelpayouts/flights/price-range/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales';

export const dynamic = 'force-dynamic';

/**
 * GET /api/travelpayouts/flights/price-range
 * 
 * 🌟 Поиск по диапазону цен (v3 API)
 * 
 * Query params:
 * - origin (required): IATA код
 * - destination: IATA код (опционально)
 * - departure_at: YYYY-MM или YYYY-MM-DD
 * - return_at: YYYY-MM или YYYY-MM-DD
 * - price_from: минимальная цена
 * - price_to: максимальная цена
 * - currency: RUB, USD, EUR (default: RUB)
 * - limit: number (default: 30)
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const origin = searchParams.get('origin');
  if (!origin) {
    return NextResponse.json(
      { success: false, error: { code: 'MISSING_ORIGIN', message: '"origin" is required' } },
      { status: 400 }
    );
  }

  // 🌟 Используем v3 API: searchByPriceRange
  const params = {
    origin: origin.toUpperCase(),
    destination: searchParams.get('destination')?.toUpperCase(),
    departure_at: searchParams.get('departure_at') || undefined,
    return_at: searchParams.get('return_at') || undefined,
    price_from: searchParams.get('price_from') ? parseInt(searchParams.get('price_from')!, 10) : undefined,
    price_to: searchParams.get('price_to') ? parseInt(searchParams.get('price_to')!, 10) : undefined,
    currency: searchParams.get('currency') || 'RUB',
    limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : 30,
  };

  const result = await aviasalesProvider.searchByPriceRange(params);

  if (!result.success) {
    return NextResponse.json(result, { status: 500 });
  }

  return NextResponse.json(result, {
    headers: {
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    },
  });
}
```

**✅ Критерии завершения:**
- [ ] Использует v3 API searchByPriceRange
- [ ] Endpoint работает
- [ ] `pnpm run lint` — без ошибок

---

### Задача AVIA-10: Зарегистрировать провайдер

**🔗 Зависимости:** AVIA-4

**📁 Изменить файл:** `cms/src/integrations/travelpayouts/index.ts`

**📋 Требования:**

Добавить регистрацию провайдера:

```typescript
// В конец файла cms/src/integrations/travelpayouts/index.ts

// Providers
export { aviasalesProvider, AviasalesProvider } from './providers/aviasales';

// Регистрация
import { aviasalesProvider } from './providers/aviasales';
import { providerRegistry } from './core/provider-registry';

providerRegistry.register(aviasalesProvider);
```

**✅ Критерии завершения:**
- [ ] Провайдер экспортируется
- [ ] Провайдер зарегистрирован в registry
- [ ] `pnpm run lint` — без ошибок

---

### Задача AVIA-11: Unit-тесты для провайдера

**🔗 Зависимости:** AVIA-10

**📁 Создать файлы:**
```
cms/tests/unit/travelpayouts/aviasales/transformers.spec.ts
cms/tests/unit/travelpayouts/aviasales/provider.spec.ts
```

**📋 Требования:**

```typescript
// cms/tests/unit/travelpayouts/aviasales/transformers.spec.ts

import { describe, it, expect } from 'vitest';
import {
  transformTicket,
  transformDirections,
  transformCalendar,
} from '@/integrations/travelpayouts/providers/aviasales/transformers';
import type { RawTicket, RawDirection } from '@/integrations/travelpayouts/providers/aviasales/types';

describe('Aviasales Transformers', () => {
  describe('transformTicket', () => {
    it('should transform raw ticket to normalized format', () => {
      const raw: RawTicket = {
        origin: 'MOW',
        destination: 'LED',
        origin_airport: 'SVO',
        destination_airport: 'LED',
        price: 5000,
        airline: 'SU',
        flight_number: 123,
        departure_at: '2026-02-01T10:00:00Z',
        return_at: '2026-02-05T18:00:00Z',
        transfers: 0,
        return_transfers: 0,
        duration: 240,
        duration_to: 90,
        duration_back: 90,
        link: '/search/MOW01Led',
        found_at: '2026-01-05T12:00:00Z',
      };

      const result = transformTicket(raw, 'RUB', 'test_marker');

      expect(result.id).toBe('mow-led-2026-02-01t10:00:00z-123');
      expect(result.origin).toBe('MOW');
      expect(result.destination).toBe('LED');
      expect(result.price).toBe(5000);
      expect(result.currency).toBe('RUB');
      expect(result.transfers).toBe(0);
      expect(result.bookingUrl).toContain('aviasales.ru');
      expect(result.bookingUrl).toContain('marker=test_marker');
    });
  });

  describe('transformDirections', () => {
    it('should transform directions object to array', () => {
      const raw: Record<string, RawDirection> = {
        LED: {
          origin: 'MOW',
          destination: 'LED',
          price: 3000,
          transfers: 0,
          airline: 'SU',
          flight_number: 1,
          departure_at: '2026-02-01',
          return_at: null,
          expires_at: '2026-01-10',
        },
        AER: {
          origin: 'MOW',
          destination: 'AER',
          price: 5000,
          transfers: 0,
          airline: 'S7',
          flight_number: 2,
          departure_at: '2026-02-01',
          return_at: null,
          expires_at: '2026-01-10',
        },
      };

      const result = transformDirections(raw, 'RUB');

      expect(result).toHaveLength(2);
      expect(result[0].destination).toBe('LED');
      expect(result[1].destination).toBe('AER');
    });
  });

  describe('transformCalendar', () => {
    it('should sort prices by date', () => {
      const raw = {
        '2026-02-05': { origin: 'MOW', destination: 'LED', price: 6000, transfers: 0, departure_date: '2026-02-05', return_date: null, airline: 'SU', flight_number: 1, found_at: '' },
        '2026-02-01': { origin: 'MOW', destination: 'LED', price: 5000, transfers: 0, departure_date: '2026-02-01', return_date: null, airline: 'SU', flight_number: 2, found_at: '' },
        '2026-02-03': { origin: 'MOW', destination: 'LED', price: 4000, transfers: 0, departure_date: '2026-02-03', return_date: null, airline: 'SU', flight_number: 3, found_at: '' },
      };

      const result = transformCalendar(raw, 'RUB');

      expect(result[0].date).toBe('2026-02-01');
      expect(result[1].date).toBe('2026-02-03');
      expect(result[2].date).toBe('2026-02-05');
    });
  });
});
```

**✅ Критерии завершения:**
- [ ] Тесты для трансформеров написаны и проходят
- [ ] Покрытие основных сценариев
- [ ] `pnpm test` — все тесты проходят

---

### Задача AVIA-12: Frontend API клиент

**🔗 Зависимости:** AVIA-5 — AVIA-9

**📁 Создать файл:** `frontend/src/lib/api/flights.ts`

**📋 Требования:**

```typescript
// frontend/src/lib/api/flights.ts

const API_BASE = import.meta.env.VITE_CMS_URL || 'http://localhost:3000';

// ============================================
// TYPES
// ============================================

export interface NormalizedFlight {
  id: string;
  origin: string;
  originAirport: string;
  destination: string;
  destinationAirport: string;
  departDate: string;
  returnDate: string | null;
  price: number;
  currency: string;
  airline: string;
  flightNumber: string;
  transfers: number;
  returnTransfers: number;
  duration: number;
  durationTo: number;
  durationBack: number;
  bookingUrl: string;
  foundAt: string;
  fetchedAt: string;
}

export interface NormalizedDirection {
  id: string;
  origin: string;
  destination: string;
  price: number;
  currency: string;
  airline: string;
  transfers: number;
  departDate: string;
  returnDate: string | null;
  expiresAt: string;
  bookingUrl: string;
  fetchedAt: string;
}

export interface CalendarPrice {
  date: string;
  price: number;
  currency: string;
  origin: string;
  destination: string;
  airline: string;
  transfers: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
  meta?: { fromCache: boolean; duration: number };
}

export interface FlightSearchParams {
  origin: string;
  destination?: string;
  departDate?: string;
  returnDate?: string;
  currency?: string;
  direct?: boolean;
  oneWay?: boolean;
  limit?: number;
}

// ============================================
// API FUNCTIONS
// ============================================

async function fetchApi<T>(endpoint: string, params?: Record<string, string | number | boolean | undefined>): Promise<ApiResponse<T>> {
  const url = new URL(`${API_BASE}/api/travelpayouts${endpoint}`);
  
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    });
  }

  const response = await fetch(url.toString());
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: { code: 'UNKNOWN', message: response.statusText } }));
    return { success: false, ...error };
  }

  return response.json();
}

/**
 * Поиск авиабилетов
 * 🌟 Использует v3 API (prices_for_dates)
 */
export async function searchFlights(params: FlightSearchParams): Promise<ApiResponse<NormalizedFlight[]>> {
  return fetchApi<NormalizedFlight[]>('/flights', params);
}

/**
 * Популярные направления
 * - mode=from: направления ИЗ города (v3/prices_for_dates с sorting=route)
 * - mode=to: направления В город (v3/get_popular_directions)
 */
export async function getPopularDirections(params?: {
  origin?: string;
  destination?: string;
  mode?: 'from' | 'to';
  currency?: string;
  limit?: number;
}): Promise<ApiResponse<NormalizedDirection[]> & { geo?: { origin: string; detected: boolean } }> {
  return fetchApi('/flights/directions', params);
}

/**
 * Календарь цен
 * 🌟 Использует v3 API (grouped_prices)
 */
export async function getCalendarPrices(params: {
  origin: string;
  destination: string;
  departure_at?: string;  // YYYY-MM
  group_by?: 'departure_at' | 'return_at' | 'month';
  trip_duration?: number;
  currency?: string;
}): Promise<ApiResponse<CalendarPrice[]> & { stats?: { minPrice: number; maxPrice: number; avgPrice: number } }> {
  return fetchApi('/flights/calendar', params);
}

/**
 * Спецпредложения
 * 🌟 Использует v3 API (get_special_offers)
 */
export async function getSpecialOffers(params?: {
  origin?: string;
  destination?: string;
  locale?: 'ru' | 'en';
  currency?: string;
}): Promise<ApiResponse<NormalizedFlight[]>> {
  return fetchApi<NormalizedFlight[]>('/flights/special-offers', params);
}

/**
 * Поиск по диапазону цен
 * 🌟 Использует v3 API (search_by_price_range)
 */
export async function searchByPriceRange(params: {
  origin: string;
  destination?: string;
  departure_at?: string;
  return_at?: string;
  price_from?: number;
  price_to?: number;
  currency?: string;
  limit?: number;
}): Promise<ApiResponse<NormalizedFlight[]>> {
  return fetchApi<NormalizedFlight[]>('/flights/price-range', params);
}
```

**✅ Критерии завершения:**
- [ ] Все API функции реализованы (v3 приоритет)
- [ ] Типы синхронизированы с бэкендом
- [ ] `cd frontend && pnpm run check` — без ошибок

---

## 5. Порядок выполнения

```
AVIA-1 (типы) ─── AVIA-2 (endpoints)
      │                  │
      └────────┬─────────┘
               │
          AVIA-3 (transformers)
               │
               ▼
          AVIA-4 (provider)
               │
     ┌─────────┼─────────┬─────────┬─────────┐
     ▼         ▼         ▼         ▼         ▼
 AVIA-5    AVIA-6    AVIA-7    AVIA-8    AVIA-9
 (flights) (directions)(calendar)(special) (range)
     │         │         │         │         │
     └─────────┴─────────┴─────────┴─────────┘
                    │
                    ▼
              AVIA-10 (register)
                    │
                    ▼
             AVIA-11 (tests)
                    │
                    ▼
             AVIA-12 (frontend)
```

---

## 6. Чеклист для супервизора

### Перед началом
- [ ] Core инфраструктура (01-CORE) полностью завершена
- [ ] API токен Travelpayouts настроен в `.env`

### После каждой задачи
- [ ] `pnpm run lint` проходит
- [ ] Тесты проходят
- [ ] Code review

### После завершения Aviasales
- [ ] Все 12 задач выполнены
- [ ] Endpoints отвечают корректно
- [ ] 🌟 v3 API используется как основной
- [ ] Frontend клиент протестирован
