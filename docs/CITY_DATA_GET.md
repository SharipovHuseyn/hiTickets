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
  - возвращается **обогащенный массив** (названия городов/аэропортов/авиакомпаний готовы для UI)
  - **enrichment выполняется на сервере**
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
  - формат возвращаемых данных должен содержать IATA код города, название и минимальную стоимость билета в город

### Airlines

- список авиакомпаний летающих из гео пользователя в город
  - первично список формируется на базе массива рейсов Flights
  - список кешируется на тоже время, что и рейсы Flights
  - важно учесть, что гео пользователя меняется и кешировать надо для каждого гео пользователя отдельно, то есть при запросе данных для города, если гео пользователя не совпадает с гео для которого они кешированы, то данные формируются на базе массива рейсов Flights для нового гео пользователя
  - формат возвращаемых данных содержит `iataCode` и `name`

### Airports

- массив аэропортов города с указанием iatacode аэропорта и минимальной стоимости билета в него
  - массив рейсов для каждого аэропорта фильтруется из массива рейсов Flights
  - массив аэропортов и стоимости билетов к ним кешируется на 48 часов
  - если аэропорт есть, но рейсов нет, возвращется iatacode аэропорта и null стоимость билета  - формат возвращаемых данных содержит `iataCode`, `name` и цену
### Enrichment данных

- обогащение выполняется на сервере перед возвратом ответа
- клиент получает готовые данные для рендера (без обязательного пост-обогащения)
- оптимизация на сервере: bulk-запросы в CMS (`WHERE IN`) для минимизации количества обращений к БД

### Гео пользователя для сбора рейсов

- если гео не обнаружено, то во всех блоках, зависящих от гео пользователя показывается ошибка "не удалось определить ваше местопожение для сбора рейсов"

## Ожидаемый результат

> Ниже описан целевой продуктовый состав данных по категориям. Актуальный технический контракт ответа endpoint (`success/data`, headers, cacheStatus, nullability) зафиксирован в секции **Принятые архитектурные решения** ниже.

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

### Обогащенные данные (server-side enrichment)
- названия городов/аэропортов/авиакомпаний возвращаются внутри соответствующих массивов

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
      "iataCode": "SU",
      "name": "Аэрофлот"
    },
    {
      "iataCode": "S7",
      "name": "S7 Airlines"
    },
    {
      "iataCode": "FV",
      "name": "Россия"
    }
  ],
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

## Унифицированные архитектурные решения

### Единый CMS endpoint и pipeline

**Endpoint:** `GET /api/v1/cities/[code]/page`

**Query параметры:**

- `origin` — IATA код города пользователя (опционально)
- `locale` — язык интерфейса (валидация по `payload.config.localization`)
- `currency` — валюта (валидация через `app/api/v1/currencies.ts`)

**Пример запроса:**

```text
GET /api/v1/cities/MOW/page?origin=LED&locale=ru&currency=RUB
```

Pipeline реализации:

1. `parseAndValidatePageRequest` (shared helper)
2. Static cache-aside через `getOrBuildStaticData`
3. Facts + Secondary (с MongoDB L2 fallback для facts)
4. Flights + Airlines (если есть `origin`)
5. Calendar (если есть `origin`)
6. Server-side enrichment
7. Единый ответ через `pageSuccessResponse`

### Структура кеширования (фактическая реализация)

| Слой | Redis Key | TTL | Зависит от | MongoDB L2 |
|------|-----------|-----|------------|------------|
| Static | `city-page-static:{code}:{locale}` | 7д | locale | ❌ |
| Facts | `city-facts:{code}` | 30д | ❌ | ✅ `City.statistics` |
| Secondary | `city-secondary:{code}:{locale}:{currency}` | 14д | locale + currency | ❌ |
| Flights | `city-flights:{code}:{origin}:{locale}:{currency}` | 24ч | origin + locale + currency | ❌ |
| Calendar | `city-calendar:{code}:{origin}:{locale}:{currency}:{direct}:{minTrip}:{maxTrip}` | 24ч | origin + locale + currency + filters | ❌ |

### Унифицированный контракт ответа

Endpoint возвращает wrapper:

```json
{
  "success": true,
  "data": {
    "meta": {
      "locale": "ru",
      "currency": "RUB",
      "cacheStatus": "static:hit,facts:hit,secondary:miss,flights:hit,calendar:hit"
    },
    "pageData": {},
    "pageGlobalData": {},
    "facts": {
      "directFlightsToCity": 45,
      "citiesToCity": 28,
      "airportsCount": 4,
      "lastUpdated": "2026-02-10T12:00:00Z"
    },
    "directFlightsToCity": [{ "iataCode": "LED", "minPrice": 3500 }],
    "airports": [{ "iataCode": "DME", "minPrice": 3500 }],
    "flights": [],
    "airlines": [],
    "calendar": null,
    "userGeo": {
      "success": false,
      "message": "No origin provided"
    }
  }
}
```

### Важные поведенческие детали реализации

- `origin` отсутствует → `flights`, `airlines`, `calendar` остаются пустыми/`null`, `userGeo.success = false`.
- `origin === cityCode` → API вызовы Flights/Calendar пропускаются, `flights = []`, `airlines = []`, `calendar = null`.
- `aggregatedFlightsByDayOfWeek` сервером не возвращается: эта агрегация выполняется на клиенте из `flights`.
- Secondary слой (`directFlightsToCity` и `airports`) возвращается в готовом для UI формате после server-side enrichment.

### HTTP заголовки

- `Cache-Control: public, s-maxage=<ttl>, stale-while-revalidate=<ttl*2>`
- `X-Cache-Status: static:hit,facts:hit,secondary:miss,flights:hit,calendar:hit`

(Для city endpoint `Vary` явно не задается в текущей реализации.)
