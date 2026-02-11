# Load функцияя города должна получить и передать на страницу следующие данные

## Действует для страницы

- cities/[slug]/flights

## Правила получения данных для страницы города

### Calendar

- календарь цен рейсов (origin=user-geo, destination=city) на месяц (уже реализовано, использовать существующую реализацию)

### Flights

- массив рейсов из гео пользователя в этот город на ближайшие 7 дней (origin=user-geo, destination=city)
  - запрашивается весь месяц (`departure_at: "YYYY-MM"`) для эффективности, затем фильтруется на бэкенде для 7 дней
  - билеты **в один конец** (`one_way: true`), без указания обратного рейса
  - количество рейсов для запроса: limit = 200
  - если рейсов нет, пустой массив
  - возвращается **сырой массив** обогащенных рейсов (EnrichedFlight[])
  - **классификация выполняется на клиенте** (фронтенд) в зависимости от режима фильтрации:
    - `upcoming` — ближайшие даты (фильтр: сегодня/завтра, сортировка по дате)
    - `cheapest` — самые дешевые (сортировка по цене)
    - `direct` — прямые рейсы (фильтр: transfers === 0, сортировка по цене)

### Aggregated Flights By Day Of Week

- массив рейсов агрегированный по дням недели (пт,вт, ср, чт, пт, сб, вс) для отображения в виде списка уникальных рейсов с пометкой дня недели в которые он летает
  - массив формируется на базе рейсов для ближайших 7 дней (Flights)
  - ожидаемый формат данных для каждого рейса в массиве: origin, destination, время вылета, время прибытия, авиакомпания, массив дней недели, в которые летает рейс, минимальная цена билета на этот рейс
  - логика агрегаривания: рейсы с одинаковым origin, destination, временем вылета и авиакомпанией считаются одним рейсом, к которому добавляются дни недели, в которые он летает, и минимальная цена билета на этот рейс
  - если рейсов нет, возвращается пустой массив
  #TODO: обновить в ендпоинте cms метод и логику агрегации

### Facts

- факты (агрегированные данные) получить из массива рейсов начиная от текущего месяца без конечной даты отдельным запросом на 200 рейсов (unique=true, direct=true, destination=city). после чего данные надо кешировать на длительный период времени (30 дней), чтобы не производить эти расчеты каждый раз.
  - на запроа агрегируются следующие факты:
    - количество прямых рейсов в город
    - количество авиакомпаний, летающих в город
    - количество аэропортов города
  - Chose City.statistics for facts caching over CMS endpoint or frontend in-memory — facts persist across deploys and are accessible to SEO/other pages

### Direct Flights To City

- массив прямых рейсов В город из других городов, формируется на базе запроса для получения фактов, но кешируется на 14 дней, так как эти данные более динамичные, чем факты
  - по истечению 14 дней, данные удаляются из кеша и при следующем запросе на странице города, данные для прямых рейсов В город запрашиваются заново и кешируются на следующие 14 дней
  - запрос данных для прямых рейсов В город должен содержать фильтр unique=true, direct=true, destination=city, максимально 200 рейсов
  - формат возвращаемых данных должен содержат назвние города, iata код города и минимальную стоимость билета в город, так как эти данные нужны для отображения информации о рейсе и города в карточке рейса на странице города

### Airlines

- список авиакомпаний летающих из гео пользователя в город
  - первично список формируется на базе массива рейсов на ближайшие 7 дней
  - список кешируется на тоже время, что и рейсы на ближайшие 7 дней
  - важно учесть, что гео пользователя меняется и кешировать надо для каждого гео пользователя отдельно, то есть при запросе данных для города, если гео пользователя не совпадает с гео для которого они кешированы, то данные формируются на базе массива рейсов на ближайшие 7 дней для нового гео пользователя

### Airports

- массив аэропортов города с указанием названия аэропорта и стоимости билета в него
  - массив рейсов для каждого аэропорта фильтруется из массива рейсов на при первом запросе, так как в этом случае будет достаточно рейсов для получения полного списка аэропортов и стоимости билетов в них
  - массив аэропортов и стоимости билетов к ним, кешируется на странице города на 14 дней, так как эти данные более динамичные, чем факты
  - по истечению 14 дней, данные удаляются из кеша и при следующем запросе на странице города, данные для массива аэропортов и стоимости билетов к ним формируются на базе новых данных для прямых рейсов и кешируются на следующие 14 дней. то есть по сути, данные для аэропортов и стоимости билетов к ним обновляются на основе новых данных для прямых рейсов В город.
  - если аэропорт есть, но рейсов нет, возвращется название аэропорта и null стоимость билета

### Гео пользователя для сбора рейсов

- если гео не обнаружено, то во всех блоках, зависящих от гео пользователя показывается ошибка "не удалось определить ваше местопожение для сбора рейсов"

## Ожидаемый результат

- календарь цен на месяц
- массив рейсов для отображения на странице города
- массив рейсов агрегированный по дням недели для отображения в виде списка уникальных рейсов с пометкой дня недели в которые он летает
- факты для отображения на странице города
- массив прямых рейсов В город для отображения на странице города
- список авиакомпаний для отображения на странице города
- массив аэропортов города с указанием названия аэропорта и стоимости билета в него для отображения на странице города
- сообщение об ошибке при отсутствии гео пользователя для сбора рейсов
- все данные global коллекции CitiesFlightsPage "как есть" для отображения на странице города, так как эти данные не зависят от гео пользователя и не требуют дополнительной обработки
- все данные страницы этого города из коллекции Cities из CMS (они также включают в себя статистические данные), поэтому можно получить их сразу и проверить стат данные на валидность даты expire

```json
{
    calendar: [...],
    flights: [...], // Сырой массив EnrichedFlight[], классификация на клиенте
    aggregatedFlightsByDayOfWeek: [...],
    airlines: [
        { "iataCode": "SU", "name": "Аэрофлот" },
        { "iataCode": "S7", "name": "S7 Airlines" }
    ],
    facts: {
        directionsFromCity: 0,
        airlinesToCity: 0,
        directFlightsFromCity: 0,
        directFlightsToCity: 0,
        citiesToCity: 0
    },
    directFlightsToCity: [...],
    airports: [
        {
            name: "Airport 1",
            iataCod: "ABC",
            price: 100
        },
        {
            name: "Airport 2",
            iataCod: "DEF",
            price: null
        }
    ],
    pageData: {...}, //Cities collection item data
    pageGlobalData: {...}, //CitiesFlightsPage collection global data
    userGeo: {success: false, message: "не удалось определить ваше местопожение для сбора рейсов"},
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

- Enrichment через Payload (добавление названий на locale)

**Данные:**

- `directFlightsToCity[]` — города с прямыми рейсами (название, IATA, минимальная цена)
- `airports[]` — аэропорты города (название, IATA, минимальная цена или null)

**Кеш-стратегия:**

```text
1. Redis L1 (14д) → HIT? return (названия уже в кеше)
2. Redis MISS → API (market=locale, currency=currency)
3. Enrichment (добавить названия на locale)
4. Set Redis (с названиями) → return
```

**Оптимизация:** Если facts тоже MISS, используется **ОДИН API запрос** для обоих слоев.

**Обоснование:** Названия городов/аэропортов зависят от locale, цены — от currency. Enrichment выполняется при агрегации, названия сохраняются в кеш.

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

1. Enrichment (добавление названий городов/аэропортов/авиакомпаний)
2. Возврат сырого массива `EnrichedFlight[]`

**Обработка на клиенте (фронтенд):**
Классификация через `$derived` в зависимости от режима `currentMode`:

```javascript
switch (currentMode) {
  case 'upcoming':  // Фильтр сегодня/завтра, сортировка по дате
  case 'cheapest':  // Сортировка по цене
  case 'direct':    // Фильтр transfers === 0, сортировка по цене
}
```

**Данные:**

- `flights[]` — сырой массив EnrichedFlight[] (все рейсы за 7 дней)
- `aggregatedFlightsByDayOfWeek[]` — уникальные рейсы по дням недели
- `airlines[]` — объекты с полями `iataCode` и `name` (из CMS)

**Кеш-стратегия:**

```text
Redis L1 (24ч) → API при miss
```

**Обоснование:** Персонализированные данные (зависят от origin), часто обновляются. Запрос месяца с фильтрацией эффективнее 7 отдельных запросов. Клиентская фильтрация позволяет мгновенно переключаться между режимами без повторных запросов к API.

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
    { "cityName": "Санкт-Петербург", "iataCode": "LED", "minPrice": 3500 }
  ],
  "airports": [
    { "name": "Домодедово", "iataCode": "DME", "minPrice": 3500 },
    { "name": "Внуково", "iataCode": "VKO", "minPrice": null }
  ],
  "flights": [
    /* Массив EnrichedFlight[] - все рейсы за 7 дней */
    /* Клиент фильтрует/сортирует в зависимости от режима */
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
    { "iataCode": "SU", "name": "Аэрофлот" },
    { "iataCode": "S7", "name": "S7 Airlines" },
    { "iataCode": "FV", "name": "Россия" }
  ],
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
✅ **Secondary с locale+currency** — названия в кеше (enrichment при агрегации)  
✅ **Один API запрос** для facts + secondary при обоих MISS  
✅ **Flights: месяц + фильтрация** — запрос departure_at="YYYY-MM", one_way=true, фильтрация на бэкенде для 7 дней  
✅ **Классификация на клиенте** — backend возвращает сырой массив, frontend фильтрует upcoming/cheapest/direct локально  
✅ **Мгновенное переключение** — режимы фильтрации без повторных API запросов  
✅ **Все limits = 200** для Travelpayouts API  
✅ **market=locale, currency=currency** для всех API (кроме facts: market=ru, currency=RUB)  
✅ **Единый endpoint** — фронтенд делает один HTTP запрос
