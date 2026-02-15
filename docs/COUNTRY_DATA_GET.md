# Load функция страны должна получить и передать на страницу следующие данные

## Действует для страницы

- countries/[slug]/flights

## Ендпоинт для получения данных страницы страны

```text
GET /api/v1/countries/[code]/page?origin={origin}&locale={locale}&currency={currency}
```

## Правила получения данных для страницы страны

### Calendar

- [updated] календарь цен рейсов (origin=user-geo, destination=Country.isocode, group_by=departure_at, departure_at=YYYY-MM) на месяц, пример запроса <https://api.travelpayouts.com/aviasales/v3/grouped_prices?origin=MOW&destination=TR&currency=rub&departure_at=2026-02&group_by=departure_at>
  - источник данных для календаря цен — API Travelpayouts /aviasales/v3/grouped_prices (по аналогии с endpoint cms/src/app/api/v1/travelpayouts/flights/calendar/route.ts)
  - [updated] механика получения рейсов для аэропортов отслеживания более не релевантна, так как API поддерживает запрос по коду страны и сам возвращает нужные рейсы для аэропортов страны
  - [updated] календарь цен кешируется на 48 часов
  - [deprecated] календарь цен страны формируется из рейсов полученных для аэропортов отслеживания, список которых находится в поле Countries.airports
  - [deprecated] если поле airports пустое, проверяется поле Countries.capital
  - [deprecated] если поле capital есть, то календарь формируется на базе рейсов в столицу
  - [deprecated] если оба поля пустые, то возвращается пустой массив рейсов
  - [deprecated] максимальное количество аэропортов для отслеживания = 5, если длина массива больше, взять первые 5 аэропортов
  - [deprecated] все цены агрегируются в один массив рейсов страны, с указанием стат данных minPrice, maxPrice, avgPrice, daysWithPrices для отображения в календаре цен на странице страны
  - [deprecated] логика агрегированния: если на дату приходится несколько рейсов из разных аэропортов, то для календаря страны выбирается рейс с минимальной ценой

### Flights v1 [deprecated]

- массив рейсов из гео пользователя в эту страну на ближайшие 7 дней (origin=user-geo, destination=city)
  - источник данных API Travelpayouts: aviasalesProvider.getPricesForDates
  - запрашивается весь месяц (`departure_at: "YYYY-MM"`) для эффективности, затем фильтруется на бэкенде для 7 дней
  - билеты **в один конец** (`one_way: true`), без указания обратного рейса
  - количество рейсов для запроса: limit = 200
  - если рейсов нет, пустой массив
  - возвращается **сырой массив** обогащенных рейсов (EnrichedFlight[])
  - **классификация выполняется на клиенте** (фронтенд) в зависимости от режима фильтрации:
    - `upcoming` — на ближайшие даты (фильтр: сегодня/завтра, сортировка по дате)
    - `cheapest` — самые дешевые (сортировка по цене)
    - `transfers` — с пересадкой (фильтр: transfers > 0, сортировка по цене)
    - `direct` — прямые рейсы (фильтр: transfers === 0, сортировка по цене)

### Flights v2 [updated]

- массив рейсов из гео пользователя в страну формируется на базе запроса календаря цен рейсов (origin=user-geo, destination=Country.isocode, group_by=departure_at, departure_at=YYYY-MM) на месяц, пример запроса <https://api.travelpayouts.com/aviasales/v3/grouped_prices?origin=MOW&destination=TR&currency=rub&departure_at=2026-02&group_by=departure_at>
  - по сути дублировать не надо, возвращаем один раз Flights и они же используются для всех остальных разделов страницы Страны
  - билеты **в один конец** (`one_way: true`), без указания обратного рейса
  - если рейсов нет, пустой массив
  - возвращается массив **обогащенных** рейсов (EnrichedFlight[])
  - **обогащение выполняется на сервере**: origin, destination, airline, originAirport, destinationAirport заменяются с IATA кодов на полные объекты с полями {iataCode, name, slug}
  - **классификация выполняется на клиенте** (фронтенд) в зависимости от режима фильтрации:
    - `upcoming` — на ближайшие даты (фильтр: сегодня/завтра, сортировка по дате)
    - `cheapest` — самые дешевые (сортировка по цене)
    - `transfers` — с пересадкой (фильтр: transfers > 0, сортировка по цене)
    - `direct` — прямые рейсы (фильтр: transfers === 0, сортировка по цене)

### Aggregated Flights By Day Of Week [updated]

- массив рейсов агрегированный по дням недели (пн, вт, ср, чт, пт, сб, вс) для отображения в виде списка уникальных рейсов с пометкой дня недели в которые он летает
  - **агрегация выполняется на сервере** на базе рейсов из массива Flights
  - рейсы с одинаковым origin, destination, временем вылета (HH:MM) и авиакомпанией считаются одним уникальным рейсом
  - для каждого уникального рейса формируется массив дней недели (weekDays), в которые он доступен
  - для каждого уникального рейса находится минимальная цена (minPrice) среди всех дат
  - данные кешируются на 48 часов (синхронно с Flights)
  - формат возвращаемых данных: обогащенные объекты {origin, destination, airline, departTime, arriveTime, weekDays[], minPrice, currency}
  - если рейсов нет, возвращается пустой массив

### Facts

- факты (агрегированные данные) получить из массива рейсов начиная от текущего месяца без конечной даты отдельным запросом на 200 рейсов для столицы страны (unique=true, direct=true, destination=Countries.capital). после чего данные надо кешировать на длительный период времени (30 дней), чтобы не производить эти расчеты каждый раз.
  - агрегируются следующие факты:
    - количество прямых рейсов в страну (directFlightsCount)
    - количество авиакомпаний, летающих в страну (airlinesCount)
    - количество аэропортов страны (airportsCount)
  - Chose Countries.statistics for facts caching over CMS endpoint or frontend in-memory — facts persist across deploys and are accessible to SEO/other pages

### Direct Flights To Country [updated]

- массив прямых рейсов В страну из других городов, формируется на базе запроса Flights
  - данные кешируются на 48 часов (синхронно с Flights)
  - по истечению срока кеширования, данные удаляются из кеша и обновляются на базе новых рейсов (Flights)
  - формат возвращаемых данных, массив городов с минимальной ценой:

    ```json
    {
        "iataCode": "IST",
        "name": "Стамбул",
        "slug": "istanbul",
        "minPrice": 12000
    }
    ```

### Airlines

- список авиакомпаний летающих из гео пользователя в страну
  - первично список формируется на базе массива рейсов Flights
  - данные кешируются на 48 часов (синхронно с Flights)
  - важно учесть, что гео пользователя меняется и кешировать надо для каждого гео пользователя отдельно, то есть при запросе данных для страны, если гео пользователя не совпадает с гео для которого они кешированы, то формируются новые данные
  - формат возвращаемых данных: полный объект авиалинии {iataCode, name, slug, direct}, обогащение выполняется на сервере

### Airports

- массив аэропортов страны с указанием iata кода и минимальной стоимости билета в него
  - массив рейсов для каждого аэропорта фильтруется из массива рейсов Flights
  - данные кешируются на 48 часов (синхронно с Flights)
  - по истечению срока кеширования, данные удаляются из кеша и при следующем запросе данные формируются на базе новых рейсов и кешируются на следующие 48 часов
  - если аэропорт есть, но рейсов нет, возвращется null стоимость
  - формат возвращаемых данных: полный объект аэропорта {iataCode, name, slug, city: {iataCode, name, slug}} и минимальная стоимость, обогащение выполняется на сервере

## Гео пользователя для сбора рейсов

- если гео не обнаружено, то во всех блоках, зависящих от гео пользователя показывается ошибка "не удалось определить ваше местопожение для сбора рейсов"

## Ожидаемый результат

> Ниже описан целевой продуктовый состав данных по категориям. Актуальный технический контракт ответа endpoint (`success/data`, headers, cacheStatus, nullability) зафиксирован в секции **Принятые архитектурные решения** ниже.

- календарь цен на месяц
- массив рейсов для отображения на странице страны (обогащенные данные с сервера)
- факты для отображения на странице страны
- массив прямых рейсов В страну для отображения на странице страны (обогащенные данные)
- список авиакомпаний для отображения на странице страны (обогащенные данные)
- массив аэропортов страны с указанием названия аэропорта и стоимости билета в него для отображения на странице страны (обогащенные данные)
- агрегированные рейсы по дням недели для отображения расписания (обогащенные данные с сервера)
- сообщение об ошибке при отсутствии гео пользователя для сбора рейсов
- все данные global коллекции CountriesFlightsPage "как есть" для отображения на странице страны, так как эти данные не зависят от гео пользователя и не требуют дополнительной обработки
- все данные страницы этой страны из коллекции Countries из CMS (они также включают в себя статистические данные), поэтому можно получить их сразу и проверить стат данные на валидность даты expire

```json
{
    "calendar": [...],
    
    "flights": [
        {
            "id": "ist-gnj-2026-02-12-19207",
            "origin": {
                "iataCode": "IST",
                "name": "Стамбул",
                "slug": "istanbul"
            },
            "originAirport": {
                "iataCode": "IST",
                "name": "Стамбул Ататюрк",
                "slug": "istanbul-ataturk"
            },
            "destination": {
                "iataCode": "GNJ",
                "name": "Гянджа",
                "slug": "ganja"
            },
            "destinationAirport": {
                "iataCode": "GNJ",
                "name": "Гянджа",
                "slug": "ganja"
            },
            "airline": {
                "iataCode": "DP",
                "name": "Pobeda",
                "slug": "pobeda"
            },
            "price": 19207,
            "currency": "RUB",
            "transfers": 1,
            "departDate": "2026-02-12T19:45:00+03:00",
            "returnDate": null,
            "bookingUrl": "https://www.aviasales.ru/search/...",
            "badges": [],
            "fetchedAt": "2026-02-11T22:00:25.676Z",
            "duration": 1120
        }
    ],
    
    "facts": {
        "directFlightsCount": 0,
        "airlinesCount": 0,
        "airportsCount": 0
    },
    
    "airlines": [
        {
            "iataCode": "SU",
            "name": "Аэрофлот",
            "slug": "aeroflot",
            "direct": true
        },
        {
            "iataCode": "S7",
            "name": "S7 Airlines",
            "slug": "s7-airlines",
            "direct": false
        }
    ],
    
    "directFlightsToCountry": [
        {
            "country": {
                "iataCode": "RU",
                "name": "Россия",
                "slug": "russia"
            },
            "minPrice": 15000,
            "currency": "RUB"
        }
    ],
    
    "airports": [
        {
            "iataCode": "IST",
            "name": "Стамбул Ататюрк",
            "slug": "istanbul-ataturk",
            "city": {
                "iataCode": "IST",
                "name": "Стамбул",
                "slug": "istanbul"
            },
            "minPrice": 12000,
            "currency": "RUB"
        }
    ],
    
    "aggregatedFlightsByDayOfWeek": [
        {
            "origin": {
                "iataCode": "MOW",
                "name": "Москва",
                "slug": "moscow"
            },
            "destination": {
                "iataCode": "IST",
                "name": "Стамбул",
                "slug": "istanbul"
            },
            "airline": {
                "iataCode": "SU",
                "name": "Аэрофлот",
                "slug": "aeroflot"
            },
            "departTime": "10:30",
            "arriveTime": "14:45",
            "weekDays": [1, 3, 5, 7],
            "minPrice": 12500,
            "currency": "RUB"
        }
    ]
}
```

## Унифицированные архитектурные решения

### Единый CMS endpoint и pipeline

**Endpoint:** `GET /api/v1/countries/[code]/page`

**Query параметры:**

- `origin` — IATA код города пользователя (опционально)
- `locale` — язык интерфейса (валидация по `payload.config.localization`)
- `currency` — валюта (валидация через `app/api/v1/currencies.ts`)

**Пример запроса:**

```text
GET /api/v1/countries/RU/page?origin=MOW&locale=ru&currency=RUB
```

Pipeline реализации:

1. `parseAndValidatePageRequest` (shared helper)
2. Static cache-aside через `getOrBuildStaticData`
3. Facts с Redis + MongoDB L2 fallback (`Countries.statistics`)
4. Flights (parallel по destinations) с server-side enrichment через `enrichFlights()`
5. Производные слои: `directFlightsToCountry`, `airports`, `airlines` с обогащением
6. Aggregated Flights By Day Of Week (агрегация из Flights на сервере)
7. Calendar (parallel по destinations)
8. Единый ответ через `pageSuccessResponse`

### Структура кеширования (фактическая реализация)

| Слой | Redis Key | TTL | Зависит от | MongoDB L2 |
|------|-----------|-----|------------|------------|
| Static | `country-page-static:{code}:{locale}` | 7д | locale | ❌ |
| Facts | `country-facts:{code}` | 30д | ❌ | ✅ `Countries.statistics` |
| Flights | `country-flights:{code}:{origin}:{locale}:{currency}` | 48ч | origin + locale + currency | ❌ |
| DirectFlights | `country-direct-flights:{code}:{locale}:{currency}` | 48ч | locale + currency | ❌ |
| Airports | `country-airports:{code}:{origin}:{locale}:{currency}` | 48ч | origin + locale + currency | ❌ |
| Airlines | `country-airlines:{code}:{origin}:{locale}:{currency}` | 48ч | origin + locale + currency | ❌ |
| AggregatedFlights | `country-aggregated-flights:{code}:{origin}:{locale}:{currency}` | 48ч | origin + locale + currency | ❌ |
| Calendar | `country-calendar:{code}:{origin}:{locale}:{currency}` | 48ч | origin + locale + currency | ❌ |

```json
{
    "success": true,
    "data": {
    "meta": {
        "locale": "ru",
        "currency": "RUB",
        "cacheStatus": "static:HIT|facts:HIT|flights:HIT|directFlights:MISS|airports:MISS|airlines:MISS|aggregatedFlights:HIT|calendar:HIT"
    },
    "pageData": {},
    "pageGlobalData": {},
    "facts": {
        "directFlightsCount": 0,
        "airlinesCount": 0,
        "airportsCount": 0
    },
    "directFlightsToCountry": [],
    "airports": [],
    "flights": [],
    "airlines": [],
    "aggregatedFlightsByDayOfWeek": [],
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
        "message": "не удалось определить ваше местопожение для сбора рейсов"
    }
    }
}
```

### Важные поведенческие детали реализации

- `Flights` и `Calendar` запрашиваются параллельно по нескольким destination (аэропорты страны; для calendar — до 5, при пустом списке fallback на capital).
  - `directFlightsToCountry`, `airports`, `airlines` и `aggregatedFlightsByDayOfWeek` строятся как производные от `flights` и кэшируются синхронно с ним (48ч).
- Поле `airlines` формируется из уникальных авиакомпаний в массиве `flights` с указанием наличия прямых рейсов.

### HTTP заголовки

- `Cache-Control: public, s-maxage=<ttl>, stale-while-revalidate=<ttl*2>`
  - `X-Cache-Status: static:HIT|facts:HIT|flights:HIT|directFlights:MISS|airports:MISS|airlines:MISS|aggregatedFlights:HIT|calendar:HIT`

**Решение:** При изменении контента в CMS генерировать новый cache key с включением версии/хеша контента, позволяя браузерам и CDN кешировать с `immutable` директивой.

**Механизм:**

- Payload CMS при сохранении Countries/CountriesFlightsPage инкрементирует `contentVersion` или вычисляет hash от JSON
- Redis key включает версию: `country-page-static:${code}:${locale}:v${version}`
- HTTP заголовок: `Cache-Control: public, max-age=31536000, immutable`
- Invalidation: при публикации новой версии CMS отправляет webhook для очистки CDN кеша (по URL pattern)

**Преимущества:**

- Agressive caching без риска устаревших данных
- Мгновенное обновление после публикации (webhook → CDN purge)
- Снижение нагрузки на сеть (браузеры не делают revalidation запросы)

**Эффект:** Static данные кешируются бесконечно долго, обновление происходит атомарно через смену версии.
