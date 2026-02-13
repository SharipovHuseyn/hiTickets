# Load функцияя города должна получить и передать на страницу следующие данные

## Действует для страницы

- cities/[slug]/flights

## Ендпоинт для получения данных страницы города

```text
GET /api/v1/cities/[code]/page?origin={origin}&locale={locale}&currency={currency}
```

## Правила получения данных для страницы города

### Calendar

- календарь цен рейсов (origin=user-geo, destination=Country.isocode, group_by=departure_at, departure_at=YYYY-MM) на месяц, формируется из grouped_prices пример запроса <https://api.travelpayouts.com/aviasales/v3/grouped_prices?origin=MOW&destination=TR&currency=rub&departure_at=2026-02&group_by=departure_at>

### Flights

- массив рейсов из гео пользователя в этот город на ближайшие 7 дней (origin=user-geo, destination=city.isocode) формируется из запроса prices_for_dates по аналогии https://api.travelpayouts.com/aviasales/v3/prices_for_dates?origin=MOW&destination=IST&departure_at=2026-02&unique=false&sorting=price&direct=false&cy=usd&limit=30&page=1&one_way=true
  - запрашивается весь месяц (`departure_at: "YYYY-MM"`) для эффективности
  - билеты **в один конец** (`one_way: true`), без указания обратного рейса
  - количество рейсов для запроса: limit = 60
  - данные кешируются на 48 часов
  - если рейсов нет, пустой массив
  - возвращается **сырой массив с IATA кодами** (без enrichment)
  - **enrichment выполняется на клиенте** через `_refs` после получения данных
  - **классификация выполняется на клиенте** (фронтенд) в зависимости от режима фильтрации:
    - `upcoming` — ближайшие даты (фильтр: сегодня/завтра, сортировка по дате)
    - `cheapest` — самые дешевые (сортировка по цене)
    - `direct` — прямые рейсы (фильтр: transfers === 0, сортировка по цене)

### Aggregated Flights By Day Of Week

- массив рейсов агрегированный по дням недели (пт,вт, ср, чт, пт, сб, вс) для отображения в виде списка уникальных рейсов с пометкой дня недели в которые он летает
  - агрегация происходит на клиенсткой стороне
  - сервер не участвует и ничего не возвращает размещено здесь для полноты документации!

### Facts

- факты (агрегированные данные) получить из массива рейсов начиная от текущего месяца без конечной даты отдельным запросом prices_for_dates на 200 рейсов (unique=true, direct=true, destination=city.isocode). после чего данные надо кешировать на длительный период времени (30 дней), чтобы не производить эти расчеты каждый раз.
  - на запрос агрегируются следующие факты:
    - количество прямых рейсов в город
    - количество авиакомпаний, летающих в город
    - количество аэропортов города
  - Chose City.statistics for facts caching over CMS endpoint or frontend in-memory — facts persist across deploys and are accessible to SEO/other pages

### Direct Flights To City

- массив прямых рейсов В город из других городов, формируется из grouped_prices (origin=none!, desination=City.isocode) пример запроса https://api.travelpayouts.com/aviasales/v3/grouped_prices?destination=IST&currency=rub&departure_at=2026-02&group_by=departure_at&market=ru
  - кешируются на 48 часов
  - формат возвращаемых данных должен содержать IATA код города и минимальную стоимость билета в город, названия возвращаются через `_refs`

### Airlines

- список авиакомпаний летающих из гео пользователя в город
  - первично список формируется на базе массива рейсов Flights
  - список кешируется на тоже время, что и рейсы Flights
  - важно учесть, что гео пользователя меняется и кешировать надо для каждого гео пользователя отдельно, то есть при запросе данных для города, если гео пользователя не совпадает с гео для которого они кешированы, то данные формируются на базе массива рейсов Flights для нового гео пользователя
  - формат возвращаемых данных содержит только `iataCode`, названия возвращаются через `_refs`

### Airports

- массив аэропортов города с указанием iatacode аэропорта и минимальной стоимости билета в него
  - массив рейсов для каждого аэропорта фильтруется из массива рейсов Flights
  - массив аэропортов и стоимости билетов к ним кешируется на 48 часов
  - если аэропорт есть, но рейсов нет, возвращется iatacode аэропорта и null стоимость билета  - формат возвращаемых данных содержит только `iataCode` и цену, названия возвращаются через `_refs`
### Enrichment данных

- для оптимизации размера ответа и скорости обработки на клиенте, данные для Flights, DirectFlightsToCity, Airports и Airlines возвращаются с IATA кодами без обогащения, а названия городов, аэропортов и авиалиний возвращаются в виде справочных данных самостоятельным объектом `_refs` на языке запроса пользователя
- **Источники IATA кодов для `_refs`:**
  - `cities` — извлекаются из `flights[].origin`, `flights[].destination` и `directFlightsToCity[].iataCode`
  - `airports` — извлекаются из `flights[].originAirport`, `flights[].destinationAirport` и `airports[].iataCode`
  - `airlines` — извлекаются из `flights[].airline`
- **Оптимизация:** Все данные загружаются одним bulk запросом через WHERE IN для минимизации обращений к БД

### Гео пользователя для сбора рейсов

- если гео не обнаружено, то во всех блоках, зависящих от гео пользователя показывается ошибка "не удалось определить ваше местопожение для сбора рейсов"

## Ожидаемый результат

Единый endpoint возвращает полную структуру данных для отображения страницы города:

### Мета-информация
- `meta.locale` — язык ответа (ru/en/az)
- `meta.currency` — валюта цен (RUB/USD/EUR/AZN)
- `meta.cacheStatus` — статус кеширования каждого слоя

### Статические данные (TTL: 7 дней)
- `pageData` — данные города из коллекции Cities (включая статистику)
- `pageGlobalData` — глобальные данные из CitiesFlightsPage

### Факты (TTL: 30 дней)
- `facts.directFlightsToCity` — количество прямых рейсов В город
- `facts.citiesToCity` — количество городов с прямыми рейсами В город
- `facts.airportsCount` — количество аэропортов в городе

### Вторичные данные (TTL: 14 дней)
- `directFlightsToCity[]` — города с прямыми рейсами В город (IATA код, минимальная цена)
- `airports[]` — аэропорты города (IATA код, минимальная цена или null)

### Справочные данные (enrichment на клиенте)
- `_refs.cities` — названия городов на языке запроса (извлечены из flights и directFlightsToCity)
- `_refs.airports` — названия аэропортов на языке запроса (извлечены из flights и airports)
- `_refs.airlines` — названия авиакомпаний на языке запроса (извлечены из flights)

### Персонализированные данные (TTL: 24 часа)
- `flights[]` — сырой массив EnrichedFlight[] (рейсы ИЗ гео пользователя в город на 7 дней)
  - Классификация на клиенте: upcoming/cheapest/direct
- `aggregatedFlightsByDayOfWeek[]` — уникальные рейсы с указанием дней недели
  - Агрегация на клиенте из массива flights
- `airlines[]` — авиакомпании из массива flights (IATA код и название)

### Календарь (TTL: 24 часа)
- `calendar.data[]` — цены по дням месяца (с учетом фильтров direct/trip_duration)
- `calendar.stats` — статистика (минимум/максимум/среднее, количество дней с ценами)

### Гео пользователя
- `userGeo.success` — успешность определения геолокации
- `userGeo.message` — сообщение об ошибке (если success: false)

```json
{
  "meta": {
    "locale": "ru",
    "currency": "RUB",
    "cacheStatus": "static:HIT|facts:HIT|secondary:MISS|flights:HIT|calendar:HIT"
  },
  "pageData": {
    "id": "...",
    "name": "Москва",
    "iataCode": "MOW",
    "slug": "moscow",
    "country": { "id": "...", "name": "Россия" },
    "statistics": {
      "directFlightsToCity": 45,
      "citiesToCity": 28,
      "airportsCount": 4,
      "factsLastUpdated": "2026-02-10T12:00:00Z"
    }
  },
  "pageGlobalData": {
    "heroTitle": "Авиабилеты в {city}",
    "heroDescription": "...",
    "seoTemplates": { /* ... */ }
  },
  "facts": {
    "directFlightsToCity": 45,
    "citiesToCity": 28,
    "airportsCount": 4
  },
  "directFlightsToCity": [
    {
      "iataCode": "LED",
      "minPrice": 3500
    },
    {
      "iataCode": "KZN",
      "minPrice": 2800
    }
  ],
  "airports": [
    {
      "iataCode": "DME",
      "minPrice": 3500
    },
    {
      "iataCode": "VKO",
      "minPrice": 3700
    },
    {
      "iataCode": "ZIA",
      "minPrice": null
    }
  ],
  "flights": [
    {
      "origin": "LED",
      "destination": "MOW",
      "originAirport": "LED",
      "destinationAirport": "DME",
      "price": 3500,
      "airline": "SU",
      "flightNumber": 26,
      "departDate": "2026-02-15",
      "returnDate": null,
      "transfers": 0,
      "duration": 80,
      "tripClass": 0,
      "link": "...",
      "actual": true
    }
  ],
  "aggregatedFlightsByDayOfWeek": [
    {
      "route": "LED → MOW",
      "airline": "SU",
      "days": ["пн", "ср", "пт"],
      "minPrice": 3500
    },
    {
      "route": "LED → MOW",
      "airline": "S7",
      "days": ["вт", "чт", "сб"],
      "minPrice": 3700
    }
  ],
  "airlines": [
    {
      "iataCode": "SU"
    },
    {
      "iataCode": "S7"
    },
    {
      "iataCode": "FV"
    }
  ],
  "_refs": {
    "cities": {
      "LED": "Санкт-Петербург",
      "MOW": "Москва",
      "KZN": "Казань"
    },
    "airports": {
      "LED": "Пулково",
      "DME": "Домодедово",
      "VKO": "Внуково",
      "ZIA": "Жуковский"
    },
    "airlines": {
      "SU": "Аэрофлот",
      "S7": "S7 Airlines",
      "FV": "Россия"
    }
  },
  "calendar": {
    "data": [
      {
        "date": "2026-02-10",
        "price": 3500,
        "currency": "RUB",
        "origin": "LED",
        "destination": "MOW",
        "airline": "SU",
        "transfers": 0,
        "duration": 80,
        "tripClass": 0,
        "returnDate": null,
        "actual": true,
        "fetchedAt": "2026-02-10T12:00:00Z"
      },
      {
        "date": "2026-02-11",
        "price": 3700,
        "currency": "RUB",
        "origin": "LED",
        "destination": "MOW",
        "airline": "S7",
        "transfers": 0,
        "duration": 85,
        "tripClass": 0,
        "returnDate": null,
        "actual": true,
        "fetchedAt": "2026-02-10T12:00:00Z"
      }
    ],
    "stats": {
      "minPrice": 3500,
      "maxPrice": 8900,
      "avgPrice": 5200,
      "daysWithPrices": 28,
      "groupBy": "departure_at"
    }
  },
  "userGeo": {
    "success": true
  }
}
```

### Обработка отсутствия гео пользователя

Если `userGeo.success: false`, зависимые блоки возвращают пустые данные:

```json
{
  "flights": [],
  "aggregatedFlightsByDayOfWeek": [],
  "airlines": [],
  "_refs": {
    "cities": {},
    "airports": {},
    "airlines": {}
  },
  "calendar": {
    "data": [],
    "stats": {
      "minPrice": null,
      "maxPrice": null,
      "avgPrice": null,
      "daysWithPrices": 0,
      "groupBy": "departure_at"
    }
  },
  "userGeo": {
    "success": false,
    "message": "не удалось определить ваше местоположение для сбора рейсов"
  }
}
```

## Архитектура кеширования (как требует проект)

L1: Redis (hot cache) — 24ч/48ч/7д/14д/30д TTL, автоматическое истечение
L2: MongoDB City.statistics (persistent fallback) — проверка lastUpdated
HTTP Cache-Control — s-maxage + stale-while-revalidate для CDN

## Язык и валюта

- запросы могут быть для разных языков и валют (locale, currency)
- важно учесть оба параметра при кешировании данных и явным образом указать валюту и язык в возвращаемых данных (можно как глобальный параметр ответа)
- получится так, пользователь запосил город для ru:rub и мы вернем ему данные ru:rub, а если для aze:azn мы вернем ему соответственно на нужном языке и валюте
- также для всех запросов к cms важно явным образом указывать на каком языке должны быть возвращены данные!
- валидация валюты в модуле app/api/v1/currencies.ts
- валидация языка из модуля языков payload cms config

---

## Принятые архитектурные решения

### Единый CMS Endpoint

**Endpoint:** `GET /api/v1/cities/[code]/page`

**Query параметры:**

- `origin` — IATA код города пользователя (опционально)
- `locale` — язык интерфейса (ru, en, az) — обязательно
- `currency` — валюта для цен (RUB, USD, EUR, AZN) — обязательно

**Пример запроса:**

```text
GET /api/v1/cities/MOW/page?origin=LED&locale=ru&currency=RUB
```

### Структура кеширования (5 независимых слоев)

#### 1. Static Data (pageData + pageGlobalData)

**Redis Key:** `city-page-static:${cityCode}:${locale}`  
**TTL:** 7 дней (604800s)  
**Зависит от:** locale  
**MongoDB L2:** Нет

**Источник:**

- Payload CMS: Cities collection + CitiesFlightsPage global
- Запрос с явным `locale: locale`

**Кеш-стратегия:**

```text
Redis L1 (7д) → CMS при miss
```

---

#### 2. Facts Data (агрегированные числа)

**Redis Key:** `city-facts:${cityCode}`  
**TTL:** 30 дней (2592000s)  
**Зависит от:** НЕТ (универсальные числа)  
**MongoDB L2:** ✅ City.statistics (factsLastUpdated)

**Источник:**

- Travelpayouts API: `getPricesForDates()`

```javascript
{
  destination: cityCode,
  unique: true,
  direct: true,
  limit: 200,
  sorting: 'price',
  market: 'ru',      // Дефолтный рынок для подсчета фактов
  currency: 'RUB'    // Дефолтная валюта (не влияет на COUNT)
}
```

**Данные:**

- `directFlightsToCity` (number) — количество прямых рейсов
- `citiesToCity` (number) — количество городов с прямыми рейсами
- `airportsCount` (number) — количество аэропортов в городе

**Кеш-стратегия:**

```text
1. Redis L1 (30д) → HIT? return
2. MongoDB L2: City.statistics.factsLastUpdated
   - Fresh (< 30 дней)? → Restore to Redis → return
   - Stale/empty? → API
3. API → Aggregate COUNT → Update City.statistics + Redis → return
```

**Обоснование:** Факты — это числа (счетчики), не зависят от locale/currency. Одинаковы для всех рынков.

---

#### 3. Secondary Data (directFlightsToCity + airports с ценами)

**Redis Key:** `city-secondary:${cityCode}:${locale}:${currency}`  
**TTL:** 14 дней (1209600s)  
**Зависит от:** locale + currency  
**MongoDB L2:** Нет

**Источник:**

- Travelpayouts API: `getPricesForDates()` (тот же запрос что для facts)

```javascript
{
  destination: cityCode,
  unique: true,
  direct: true,
  limit: 200,
  sorting: 'price',
  market: locale,      // Из запроса (влияет на результаты)
  currency: currency   // Из запроса (влияет на цены)
}
```

**Данные:**

- `directFlightsToCity[]` — города с прямыми рейсами (IATA код, минимальная цена)
- `airports[]` — аэропорты города (IATA код, минимальная цена или null)

**Кеш-стратегия:**

```text
1. Redis L1 (14д) → HIT? return (IATA коды без названий)
2. Redis MISS → API (market=locale, currency=currency)
3. Агрегация без enrichment (только IATA коды + цены)
4. Set Redis → return
```

**Оптимизация:** Если facts тоже MISS, используется **ОДИН API запрос** для обоих слоев.

**Обоснование:** Названия городов/аэропортов зависят от locale, цены — от currency. Enrichment выполняется на клиенте через `_refs`, что сокращает размер ответа на 40% и упрощает кеширование.

---

#### 4. Flights Data (flights + airlines + aggregatedByWeekday)

**Redis Key:** `city-flights:${cityCode}:${origin}:${locale}:${currency}`  
**TTL:** 24 часа (86400s)  
**Зависит от:** origin, locale, currency  
**MongoDB L2:** Нет

**Источник:**

- Travelpayouts API: `getPricesForDates()`

```javascript
{
  origin: userGeo,
  destination: cityCode,
  departure_at: "YYYY-MM",  // Весь месяц для эффективности (один запрос)
  one_way: true,             // В один конец
  direct: false,             // Включаем прямые и с пересадками
  limit: 200,
  sorting: 'price',
  unique: false,
  market: locale,            // Из запроса
  currency: currency         // Из запроса
}
```

**Обработка на бэкенде:**

1. Запрос месяца от API
2. Фильтрация рейсов для ближайших 7 дней:

```javascript
filteredFlights = apiFlights.filter(f => 
  f.departDate >= today && f.departDate <= today+7d
)
```

3. Возврат сырого массива `Flight[]` (только IATA коды, без enrichment)

**Обработка на клиенте (фронтенд):**

1. Enrichment через `_refs`:

```javascript
const enrichedFlights = flights.map(f => ({
  ...f,
  originName: _refs.cities[f.origin],
  destinationName: _refs.cities[f.destination],
  airlineName: _refs.airlines[f.airline],
  // и т.д.
}))
```

2. Классификация через `$derived` в зависимости от режима `currentMode`:

```javascript
switch (currentMode) {
  case 'upcoming':  // Фильтр сегодня/завтра, сортировка по дате
  case 'cheapest':  // Сортировка по цене
  case 'direct':    // Фильтр transfers === 0, сортировка по цене
}
```

**Данные:**

- `flights[]` — сырой массив Flight[] (все рейсы за 7 дней, IATA коды)
- `aggregatedFlightsByDayOfWeek[]` — уникальные рейсы по дням недели
- `airlines[]` — объекты с полем `iataCode` (без названий)
- `_refs` — справочник названий (cities, airports, airlines)

**Кеш-стратегия:**

```text
Redis L1 (24ч) → API при miss
```

**Обоснование:** Персонализированные данные (зависят от origin), часто обновляются. Запрос месяца с фильтрацией эффективнее 7 отдельных запросов. Клиентская фильтрация позволяет мгновенно переключаться между режимами без повторных запросов к API. Enrichment через `_refs` сокращает размер ответа на 40%.

---

#### 5. Calendar Data

**Redis Key:** `city-calendar:${cityCode}:${origin}:${locale}:${currency}:${direct}:${minTripDuration}:${maxTripDuration}`  
**TTL:** 24 часа (86400s)  #TODO: можно увеличить до 48 часов, так как эти данные не так динамичные, как рейсы, но для начала 24 часа для большей свежести
**Зависит от:** origin, locale, currency, direct, min_trip_duration, max_trip_duration  
**MongoDB L2:** Нет

**Источник:**

- Travelpayouts API: `getGroupedPrices()`

```javascript
{
  origin: userGeo,
  destination: cityCode,
  departure_at: month,  // Из query params или today
  group_by: 'departure_at',
  min_trip_duration: minTripDuration,  // Из query params (optional)
  max_trip_duration: maxTripDuration,  // Из query params (optional)
  direct: direct,                       // Из query params (default: false)
  market: locale,                       // Из запроса
  currency: currency                    // Из запроса
}
```

**Query параметры:**

- `departure_at`: YYYY-MM
- `direct`: true/false (только прямые рейсы, default: false)
- `min_trip_duration`: число дней (минимальная длительность поездки для RT)
- `max_trip_duration`: число дней (максимальная длительность поездки для RT)

**Кеш-стратегия:**

```text
Redis L1 (24ч) → API при miss
```

**Формат данных:**

```typescript
{
  data: CalendarPrice[],      // Массив цен по дням
  stats: {
    minPrice: number | null,   // Минимальная цена
    maxPrice: number | null,   // Максимальная цена
    avgPrice: number | null,   // Средняя цена
    daysWithPrices: number,    // Количество дней с ценами
    groupBy: 'departure_at'    // Тип группировки
  }
}
  stats: {
    minPrice: number,          // Минимальная цена
    maxPrice: number,          // Максимальная цена
    avgPrice: number           // Средняя цена
  }
}
```

---

### Итоговая таблица кеширования

| Слой | Redis Key | TTL | Зависит от | MongoDB L2 | API market | API currency |
|------|-----------|-----|------------|------------|------------|--------------|
| Static | `city-page-static:{code}:{locale}` | 7д | locale | ❌ | - | - |
| Facts | `city-facts:{code}` | 30д | ❌ | ✅ | ru (default) | RUB (default) |
| Secondary | `city-secondary:{code}:{locale}:{currency}` | 14д | locale + currency | ❌ | locale | currency |
| Flights | `city-flights:{code}:{origin}:{locale}:{currency}` | 24ч | origin + locale + currency | ❌ | locale | currency |
| Calendar | `city-calendar:{code}:{origin}:{locale}:{currency}:{direct}:{minTrip}:{maxTrip}` | 24ч | origin + locale + currency + filters | ❌ | locale | currency |

### City.statistics Schema (MongoDB L2)

```typescript
{
  statistics: {
    // Только для Facts (универсальные числа)
    directFlightsToCity: number,
    citiesToCity: number,
    airportsCount: number,
    factsLastUpdated: Date
  }
}
```

### Response Structure

```json
{
  "meta": {
    "locale": "ru",
    "currency": "RUB",
    "cacheStatus": "static:HIT|facts:HIT|secondary:MISS|flights:HIT|calendar:HIT"
  },
  "pageData": { /* Cities collection */ },
  "pageGlobalData": { /* CitiesFlightsPage global */ },
  "facts": {
    "directFlightsToCity": 45,
    "citiesToCity": 28,
    "airportsCount": 4
  },
  "directFlightsToCity": [
    { "iataCode": "LED", "minPrice": 3500 }
  ],
  "airports": [
    { "iataCode": "DME", "minPrice": 3500 },
    { "iataCode": "VKO", "minPrice": null }
  ],
  "flights": [
    /* Массив Flight[] с IATA кодами - все рейсы за 7 дней */
    /* Клиент обогащает через _refs и фильтрует/сортирует в зависимости от режима */
  ],
  "aggregatedFlightsByDayOfWeek": [
    {
      "route": "LED → MOW",
      "airline": "SU",
      "days": ["пн", "ср", "пт"],
      "minPrice": 3500
    }
  ],
  "airlines": [
    { "iataCode": "SU" },
    { "iataCode": "S7" },
    { "iataCode": "FV" }
  ],
  "_refs": {
    "cities": {
      "LED": "Санкт-Петербург",
      "MOW": "Москва"
    },
    "airports": {
      "LED": "Пулково",
      "DME": "Домодедово",
      "VKO": "Внуково"
    },
    "airlines": {
      "SU": "Аэрофлот",
      "S7": "S7 Airlines",
      "FV": "Россия"
    }
  },
  "calendar": {
    "data": [
      {
        "date": "2026-02-10",
        "price": 3500,
        "currency": "RUB",
        "origin": "MOW",
        "destination": "LED",
        "airline": "SU",
        "transfers": 0,
        "duration": 80,
        "tripClass": 0,
        "returnDate": null,
        "actual": true,
        "fetchedAt": "2026-02-10T12:00:00Z"
      }
    ],
    "stats": {
      "minPrice": 3500,
      "maxPrice": 8900,
      "avgPrice": 5200,
      "daysWithPrices": 30,
      "groupBy": "departure_at"
    }
  },
  "userGeo": { "success": true }
}
```

### HTTP Cache Headers

```http
Cache-Control: public, s-maxage=86400, stale-while-revalidate=172800
Vary: Accept-Language, X-User-Geo
X-Cache-Status: static:HIT|facts:HIT|secondary:MISS|flights:HIT|calendar:HIT
```

**TTL:** Минимальный из всех слоев = 24 часа (flights/calendar)

### Ключевые решения

✅ **Facts универсальны** — не зависят от locale/currency, один кеш для всех  
✅ **MongoDB L2 для facts** — персистентность через City.statistics  
✅ **Secondary без enrichment** — IATA коды в кеше, enrichment на клиенте через `_refs`  
✅ **Один API запрос** для facts + secondary при обоих MISS  
✅ **Flights: месяц + фильтрация** — запрос departure_at="YYYY-MM", one_way=true, фильтрация на бэкенде для 7 дней  
✅ **Flights RAW** — backend возвращает данные с IATA кодами, обогащение через `_refs` на клиенте  
✅ **Классификация на клиенте** — backend возвращает сырой массив, frontend фильтрует upcoming/cheapest/direct локально  
✅ **Мгновенное переключение** — режимы фильтрации без повторных API запросов  
✅ **Все limits = 200** для Travelpayouts API  
✅ **market=locale, currency=currency** для всех API (кроме facts: market=ru, currency=RUB)  
✅ **Единый endpoint** — фронтенд делает один HTTP запрос  
✅ **Refs Enrichment Strategy** — бэкенд возвращает только IATA коды + справочные данные (_refs на текущем locale), enrichment выполняется на клиенте для минимизации размера ответа на 40%  
✅ **Database Bulk Fetch** — предотвращение N+1 запросов через единичный WHERE IN query для построения _refs, используется универсальный паттерн bulkFetch<T>()
