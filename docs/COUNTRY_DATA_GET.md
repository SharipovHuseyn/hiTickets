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
  - возвращается **сырой массив** без обогащения
  - **классификация выполняется на клиенте** (фронтенд) в зависимости от режима фильтрации:
    - `upcoming` — на ближайшие даты (фильтр: сегодня/завтра, сортировка по дате)
    - `cheapest` — самые дешевые (сортировка по цене)
    - `transfers` — с пересадкой (фильтр: transfers > 0, сортировка по цене)
    - `direct` — прямые рейсы (фильтр: transfers === 0, сортировка по цене)

### Enrichment данных [new]

- для оптимизации размера ответа и скорости обработки на клиенте, данные для Flights, DirectFlights, Airports и Airlines возвращаются с IATA кодами без обогащения, а названия стран, городов, аэропортов и авиалиний возвращаются в виде справочных данных самостоятельным объектом `_refs` на языке запроса пользователя
- **Источники IATA кодов для `_refs`:**
  - `cities` — извлекаются из `flights[].origin` и `flights[].destination`
  - `airports` — извлекаются из `flights[].originAirport` и `flights[].destinationAirport`
  - `airlines` — извлекаются из `flights[].airline`
  - `countries` — извлекаются из `cities.docs[].country.isoCode` (после получения городов) + текущая страна страницы
- **Оптимизация:** countryIds формируются из уже полученных cities, устраняя двойной lookup в коллекцию Cities

### Aggregated Flights By Day Of Week [deprecated] ИСКЛЮЧИТЬ ИЗ ВОЗВРАЩАЕМЫХ ДАННЫХ

- массив рейсов агрегированный по дням недели (пт,вт, ср, чт, пт, сб, вс) для отображения в виде списка уникальных рейсов с пометкой дня недели в которые он летает
  - массив формируется на базе рейсов для ближайших 7 дней (Flights)
  - ожидаемый формат данных для каждого рейса в массиве: origin, destination, время вылета, время прибытия, авиакомпания, массив дней недели, в которые летает рейс, минимальная цена билета на этот рейс
  - логика агрегаривания: рейсы с одинаковым origin, destination, временем вылета и авиакомпанией считаются одним рейсом, к которому добавляются дни недели, в которые он летает, и минимальная цена билета на этот рейс
  - если рейсов нет, возвращается пустой массив

### Facts

- факты (агрегированные данные) получить из массива рейсов начиная от текущего месяца без конечной даты отдельным запросом на 200 рейсов для столицы страны (unique=true, direct=true, destination=Countries.capital). после чего данные надо кешировать на длительный период времени (30 дней), чтобы не производить эти расчеты каждый раз.
  - агрегируются следующие факты:
    - количество прямых рейсов в страну (directFlightsCount)
    - количество авиакомпаний, летающих в страну (airlinesCount)
    - количество аэропортов страны (airportsCount)
  - Chose Countries.statistics for facts caching over CMS endpoint or frontend in-memory — facts persist across deploys and are accessible to SEO/other pages

### Direct Flights To Country

- массив прямых рейсов В страну из других стран, формируется на базе запроса Flights
  - данные кешируются на странице страны на тот же период, что и Flights
  - по истечению срока кеширования, данные удаляются из кеша и обновляются на базе новых рейсов (Flights)
  - формат возвращаемых данных должен содержать iata код страны и минимальную стоимость билета в страну, названия возвращаются через `_refs`

### Airlines

- список авиакомпаний летающих из гео пользователя в страну
  - первично список формируется на базе массива рейсов Flights
  - список кешируется на тоже время, что и рейсы Flights
  - важно учесть, что гео пользователя меняется и кешировать надо для каждого гео пользователя отдельно, то есть при запросе данных для страны, если гео пользователя не совпадает с гео для которого они кешированы, то формируются новые данные
  - формат возвращаемых данных содержит `iataCode`, названия возвращаются через `_refs`

### Airports

- массив аэропортов страны с указанием iata кода и минимальной стоимости билета в него
  - массив рейсов для каждого аэропорта фильтруется из массива рейсов Flights
  - массив аэропортов и стоимости билетов к ним, кешируется на странице страны на 24 часа
  - по истечению 24 часов, данные удаляются из кеша и при следующем запросе на странице страны, данные для массива аэропортов и стоимости билетов к ним формируются на базе новых данных для прямых рейсов и кешируются на следующие 24 часа. то есть по сути, данные для аэропортов и стоимости билетов к ним обновляются на основе новых данных для прямых рейсов В страну.
  - если аэропорт есть, но рейсов нет, возвращется null стоимость
  - формат возвращаемых данных должен содержать iata код и минимальную стоимость, названия возвращаются через `_refs`

## Гео пользователя для сбора рейсов

- если гео не обнаружено, то во всех блоках, зависящих от гео пользователя показывается ошибка "не удалось определить ваше местопожение для сбора рейсов"

## Ожидаемый результат

- календарь цен на месяц
- массив рейсов для отображения на странице страны
- факты для отображения на странице страны
- массив прямых рейсов В страну для отображения на странице страны
- список авиакомпаний для отображения на странице страны
- массив аэропортов страны с указанием названия аэропорта и стоимости билета в него для отображения на странице страны
- справочные данные _refs для client-side enrichment (countries/cities/airports/airlines)
- сообщение об ошибке при отсутствии гео пользователя для сбора рейсов
- все данные global коллекции CountriesFlightsPage "как есть" для отображения на странице страны, так как эти данные не зависят от гео пользователя и не требуют дополнительной обработки
- все данные страницы этой страны из коллекции Countries из CMS (они также включают в себя статистические данные), поэтому можно получить их сразу и проверить стат данные на валидность даты expire

```json
{
    calendar: [...],
    
    // ⚡ Flights — RAW, без обогащения
    // Только коды: origin/destination/airline/airports, client-side enrichment через _refs
    flights: [
        {
            "id": "ist-gnj-2026-02-12-19207",
        "origin": "IST",
        "originAirport": "IST",
        "destination": "GNJ",
        "destinationAirport": "GNJ",
        "airline": "DP",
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
    
    facts: {
      directFlightsCount: 0,
        airlinesCount: 0,
        airportsCount: 0
    },
    
    // ⚡ Airlines — RAW (iataCode), обогащение через _refs
    airlines: [
      { "iataCode": "SU" },
      { "iataCode": "S7" }
    ],
    
    // ⚡ DirectFlights — RAW (только IATA коды, названия в _refs)
    directFlightsToCountry: [
        { "iataCode": "RU", "minPrice": 3500 },
        { "iataCode": "TR", "minPrice": 4200 }
    ],
    
    // ⚡ Airports — RAW (только IATA коды, названия в _refs)
    airports: [
        { "iataCode": "IST", "minPrice": 3500 },
        { "iataCode": "SAW", "minPrice": 4100 },
        { "iataCode": "AYT", "minPrice": null }
    ],
    
    // Справочные данные для client-side enrichment (flights/directFlights/airports/airlines)
    _refs: {
      countries: { "RU": "Россия", "TR": "Турция" },
      cities: { "IST": "Стамбул", "GNJ": "Гянджа" },
      airports: { "IST": "Стамбул Новый", "SAW": "Сабиха Гёкчен", "AYT": "Анталья" },
      airlines: { "TK": "Turkish Airlines", "PC": "Pegasus" }
    },
    
    pageData: {...}, //Countries collection item data
    pageGlobalData: {...}, //CountriesFlightsPage collection global data
    userGeo: {success: false, message: "не удалось определить ваше местопожение для сбора рейсов"},
}
```

## Язык и валюта

- запросы могут быть для разных языков и валют (locale, currency)
- важно учесть оба параметра при кешировании данных и явным образом указать валюту и язык в возвращаемых данных (можно как глобальный параметр ответа)
- получится так, пользователь запосил город для ru:rub и мы вернем ему данные ru:rub, а если для aze:azn мы вернем ему соответственно на нужном языке и валюте
- также для всех запросов к cms важно явным образом указывать на каком языке должны быть возвращены данные!
- валидация валюты в модуле app/api/v1/currencies.ts
- валидация языка из модуля языков payload cms

## Архитектура кеширования (как требует проект)

L1: Redis (hot cache) — 24ч/7д/30д TTL, автоматическое истечение
L2: MongoDB Countries.statistics (persistent fallback) — проверка lastUpdated
HTTP Cache-Control — s-maxage + stale-while-revalidate для CDN

**Важно:** Все зависимые слои (DirectFlights, Airports, Calendar, Flights) имеют синхронизированный TTL 24ч для обеспечения консистентности данных

---

## Принятые архитектурные решения

### Единый CMS Endpoint

**Endpoint:** `GET /api/v1/countries/[code]/page`

**Query параметры:**

- `origin` — IATA код города пользователя (опционально)
- `locale` — язык интерфейса (ru, en, az) — обязательно
- `currency` — валюта для цен (RUB, USD, EUR, AZN) — обязательно

**Пример запроса:**

```text
GET /api/v1/countries/rus/page?origin=LED&locale=ru&currency=RUB
```

### Структура кеширования (6 независимых слоев)

#### 1. Static Data (pageData + pageGlobalData)

**Redis Key:** `country-page-static:${countryCode}:${locale}`  
**TTL:** 7 дней (604800s)  
**Зависит от:** locale  
**MongoDB L2:** Нет

**Источник:**

- Payload CMS: Countries collection + CountriesFlightsPage global
- Запрос с явным `locale: locale`

**Кеш-стратегия:**

```text
Redis L1 (7д) → CMS при miss
```

---

#### 2. Facts Data (агрегированные числа)

**Redis Key:** `country-facts:${countryCode}`  
**TTL:** 30 дней (2592000s)  
**Зависит от:** НЕТ (универсальные числа)  
**MongoDB L2:** ✅ Countries.statistics (factsLastUpdated)

**Источник:**

- Travelpayouts API: `getPricesForDates()`

```javascript
{
  destination: capitalCode,  // Countries.capital
  unique: true,
  direct: true,
  limit: 200,
  sorting: 'price',
  market: 'ru',      // Дефолтный рынок для подсчета фактов
  currency: 'RUB'    // Дефолтная валюта (не влияет на COUNT)
}
```

**Данные:**

- `directFlightsCount` (number) — количество прямых рейсов в страну
- `airlinesCount` (number) — количество авиакомпаний, летающих в страну
- `airportsCount` (number) — количество аэропортов в стране

**Кеш-стратегия:**

```text
1. Redis L1 (30д) → HIT? return
2. MongoDB L2: Countries.statistics.factsLastUpdated
   - Fresh (< 30 дней)? → Restore to Redis → return
   - Stale/empty? → API
3. API → Aggregate COUNT → Update Countries.statistics + Redis → return
```

**Обоснование:** Факты — это числа (счетчики), не зависят от locale/currency. Одинаковы для всех рынков.

---

#### 3. Direct Flights To Country (страны с прямыми рейсами)

**Redis Key:** `country-direct-flights:${countryCode}:${locale}:${currency}`  
**TTL:** 24 часа (86400s)  
**Зависит от:** locale + currency  
**MongoDB L2:** Нет

**Источник:**

- Формируется из массива рейсов слоя Flights (ближайшие 7 дней)
- Названия стран возвращаются через `_refs` (enrichment на клиенте)

**Данные:**

- `directFlightsToCountry[]` — страны с прямыми рейсами (IATA код, минимальная цена)

**Кеш-стратегия:**

```text
1. Redis L1 (24ч) → HIT? return
2. Redis MISS → Агрегация из Flights слоя
3. Set Redis (raw) → return
```

**Обоснование:** Данные формируются на базе Flights, TTL синхронизирован с источником (24ч) для консистентности. Названия возвращаются через `_refs` и зависят от locale, цены — от currency.

---

#### 4. Airports Data (аэропорты страны с ценами)

**Redis Key:** `country-airports:${countryCode}:${origin}:${locale}:${currency}`  
**TTL:** 24 часа (86400s)  
**Зависит от:** origin, locale, currency  
**MongoDB L2:** Нет

**Источник:**

- Фильтруется из массива рейсов слоя Flights
- Названия аэропортов возвращаются через `_refs` (enrichment на клиенте)

**Данные:**

- `airports[]` — аэропорты страны (IATA, минимальная цена или null)

**Кеш-стратегия:**

```text
1. Redis L1 (24ч) → HIT? return
2. Redis MISS → Фильтрация из Flights слоя
3. Set Redis (raw) → return
```

**Обоснование:** Данные формируются из Flights, TTL синхронизирован с источником (24ч) для консистентности. Если аэропорт есть в стране, но рейсов нет — возвращается null для цены. Названия возвращаются через `_refs`.

---

#### 5. Flights Data (flights + airlines)

**Redis Key:** `country-flights:${countryCode}:${origin}:${locale}:${currency}`  
**TTL:** 24 часа (86400s)  
**Зависит от:** origin, locale, currency  
**MongoDB L2:** Нет

**Источник:**

- Travelpayouts API: `getPricesForDates()`
- Для множественных destinations (Countries.airports до 5 или Countries.capital)

```javascript
// Для каждого аэропорта из Countries.airports (max 5)
// или для Countries.capital если airports пусто
{
  origin: userGeo,
  destination: airportCode,  // Каждый из Countries.airports или Countries.capital
  departure_at: "YYYY-MM",   // Весь месяц для эффективности (один запрос)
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

1. Запрос месяца от API для каждого destination (максимум 5 запросов)
2. Агрегация всех рейсов в единый массив
3. Фильтрация рейсов для ближайших 7 дней:

```javascript
filteredFlights = apiFlights.filter(f => 
  f.departDate >= today && f.departDate <= today+7d
)
```

1. **RAW DATA** (без обогащения)
2. Возврат **сырого массива** `Flight[]` с полями:

- ✅ `id` — уникальный идентификатор рейса
- ✅ `origin/destination/airline` — IATA коды (строки)
- ✅ `originAirport/destinationAirport` — IATA коды (строки)
- ✅ `bookingUrl` — прямая ссылка на бронирование
- ✅ `badges` — массив меток (пустой или заполненный)
- ✅ `fetchedAt` — timestamp получения данных
- ✅ Все остальные поля (price, currency, transfers, departDate, duration, etc.)

**ВАЖНО:** После получения flights фронтенд обогащает данные через `_refs` и использует их в UI.

**Фильтрация/сортировка на клиенте (фронтенд):**
Классификация через `$derived` в зависимости от режима `currentMode`:

```javascript
// Используем готовые данные БЕЗ маппинга
const filteredFlights = $derived.by(() => {
  switch (currentMode) {
    case 'upcoming':   // Фильтр сегодня/завтра, сортировка по дате
    case 'cheapest':   // Сортировка по цене
    case 'transfers':  // Фильтр transfers > 0, сортировка по цене
    case 'direct':     // Фильтр transfers === 0, сортировка по цене
  }
});
```

**Данные:**

- `flights[]` — **сырой массив** Flight[] (IATA коды без названий)
- `airlines[]` — список `{ iataCode }` без названий

**Кеш-стратегия:**

```text
Redis L1 (24ч) → API при miss
```

**Обоснование:** Персонализированные данные (зависят от origin), часто обновляются. Запрос месяца с фильтрацией эффективнее 7 отдельных запросов. Клиентская фильтрация позволяет мгновенно переключаться между режимами без повторных запросов к API.

**Enrichment Strategy:**

- ⚡ **Flights, DirectFlights, Airports, Airlines** — RAW (только IATA коды)
- ✅ **Refs** — бэкенд формирует `_refs` для стран/городов/аэропортов/авиалиний на текущем `locale`
- 📊 **Источники для _refs:** cities/airports/airlines извлекаются из `flights[]`, countries — из `cities.docs[].country` (один lookup вместо двух)

---

#### 6. Calendar Data

**Redis Key:** `country-calendar:${countryCode}:${origin}:${locale}:${currency}`  
**TTL:** 24 часа (86400s)  
**Зависит от:** origin, locale, currency  
**MongoDB L2:** Нет

**Источник:**

- Travelpayouts API: `getGroupedPrices()`
- Для множественных destinations (Countries.airports до 5 или Countries.capital)

```javascript
// Для каждого аэропорта из Countries.airports (max 5)
// или для Countries.capital если airports пусто
{
  origin: userGeo,
  destination: airportCode,  // Каждый из Countries.airports или Countries.capital
  departure_at: month,       // Текущий месяц
  group_by: 'departure_at',
  direct: false,             // Включаем все рейсы
  unique: false,
  market: locale,            // Из запроса
  currency: currency         // Из запроса
}
```

**Обработка на бэкенде:**

1. Запрос календаря для каждого destination (максимум 5 запросов)
2. Агрегация всех календарей:
   - Для каждой даты выбирается рейс с минимальной ценой
   - Расчет статистики: minPrice, maxPrice, avgPrice, daysWithPrices

**Кеш-стратегия:**

```text
Redis L1 (24ч) → API при miss
```

**Формат данных:**

```typescript
{
  data: CalendarPrice[],      // Массив цен по дням (агрегированный)
  stats: {
    minPrice: number | null,   // Минимальная цена
    maxPrice: number | null,   // Максимальная цена
    avgPrice: number | null,   // Средняя цена
    daysWithPrices: number,    // Количество дней с ценами
    groupBy: 'departure_at'    // Тип группировки
  }
}
```

**Обоснование:** Календарь для страны формируется из нескольких аэропортов, требует агрегации. TTL синхронизирован с Flights (24ч) для консистентности данных.

---

### Итоговая таблица кеширования

| Слой | Redis Key | TTL | Зависит от | MongoDB L2 | API market | API currency |
|------|-----------|-----|------------|------------|------------|--------------|
| Static | `country-page-static:{code}:{locale}` | 7д | locale | ❌ | - | - |
| Facts | `country-facts:{code}` | 30д | ❌ | ✅ | ru (default) | RUB (default) |
| DirectFlights | `country-direct-flights:{code}:{locale}:{currency}` | **24ч*** | locale + currency | ❌ | - | - |
| Airports | `country-airports:{code}:{origin}:{locale}:{currency}` | **24ч*** | origin + locale + currency | ❌ | - | - |
| Flights | `country-flights:{code}:{origin}:{locale}:{currency}` | 24ч | origin + locale + currency | ❌ | locale | currency |
| Calendar | `country-calendar:{code}:{origin}:{locale}:{currency}` | 24ч | origin + locale + currency | ❌ | locale | currency |

**Примечания:**

- **\*Синхронизация TTL:** DirectFlights и Airports изменены с 48ч/7д на 24ч для соответствия источнику (Flights) — см. [Техническая реализация синхронизации TTL](#ключевые-решения)
- DirectFlights и Airports формируются из слоя Flights, не требуют API запросов
- Calendar и Flights запрашивают множественные destinations (Countries.airports до 5 или Countries.capital)
- **Все запросы выполняются параллельно** через Promise.all для минимизации времени загрузки

### Countries.statistics Schema (MongoDB L2)

```typescript
{
  statistics: {
    // Только для Facts (универсальные числа)
    directFlightsCount: number,
    airlinesCount: number,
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
    "cacheStatus": "static:HIT|facts:HIT|directFlights:HIT|airports:MISS|flights:HIT|calendar:HIT"
  },
  "pageData": { /* Countries collection */ },
  "pageGlobalData": { /* CountriesFlightsPage global */ },
  "facts": {
    "directFlightsCount": 45,
    "airlinesCount": 28,
    "airportsCount": 4
  },
  "directFlightsToCountry": [
    { "iataCode": "RU", "minPrice": 3500 },
    { "iataCode": "TR", "minPrice": 4200 }
  ],
  "airports": [
    { "iataCode": "IST", "minPrice": 3500 },
    { "iataCode": "SAW", "minPrice": 4100 },
    { "iataCode": "AYT", "minPrice": null }
  ],
  "flights": [
    /* Массив Flight[] с IATA кодами - все рейсы за 7 дней во все аэропорты страны */
    /* Клиент обогащает через _refs и фильтрует/сортирует в зависимости от режима */
  ],
  "airlines": [
    { "iataCode": "TK" },
    { "iataCode": "SU" },
    { "iataCode": "PC" }
  ],
  "_refs": {
    "countries": { "RU": "Россия", "TR": "Турция" },
    "cities": { "IST": "Стамбул", "GNJ": "Гянджа" },
    "airports": { "IST": "Ататюрк", "SAW": "Сабиха Гёкчен", "AYT": "Анталья" },
    "airlines": { "TK": "Turkish Airlines", "SU": "Аэрофлот", "PC": "Pegasus Airlines" }
  },
  "calendar": {
    "data": [
      {
        "date": "2026-02-10",
        "price": 3500,
        "currency": "RUB",
        "origin": "LED",
        "destination": "IST",
        "airline": "TK",
        "transfers": 0,
        "duration": 230,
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
X-Cache-Status: static:HIT|facts:HIT|directFlights:HIT|airports:MISS|flights:HIT|calendar:HIT
```

**TTL:** Минимальный из всех слоев = 24 часа (flights/calendar/directFlights/airports)

### Ключевые решения

✅ **Facts универсальны** — не зависят от locale/currency, один кеш для всех  
✅ **MongoDB L2 для facts** — персистентность через Countries.statistics  
✅ **DirectFlights и Airports из Flights слоя** — нет доп. API запросов, формируются из уже полученных данных  
✅ **Множественные destinations** — Countries.airports (до 5) или Countries.capital, агрегация результатов  
✅ **Calendar агрегация** — для каждой даты выбирается рейс с минимальной ценой из всех аэропортов  
✅ **Flights: месяц + фильтрация** — запрос departure_at="YYYY-MM", one_way=true, фильтрация на бэкенде для 7 дней  
✅ **Flights RAW** — backend возвращает данные с IATA кодами, обогащение выполняется на клиенте через `_refs`  
✅ **Классификация на клиенте** — frontend фильтрует/сортирует готовые данные (upcoming/cheapest/transfers/direct) локально  
✅ **Мгновенное переключение** — режимы фильтрации без повторных API запросов, без маппинга данных  
✅ **Все limits = 200** для Travelpayouts API  
✅ **market=locale, currency=currency** для всех API (кроме facts: market=ru, currency=RUB)  
✅ **Единый endpoint** — фронтенд делает один HTTP запрос  
✅ **TTL синхронизация зависимых слоев** — все производные слои (DirectFlights, Airports) имеют TTL ≤ TTL источника (Flights) для предотвращения несогласованности данных  
✅ **Параллельное выполнение API запросов** — все запросы к множественным destinations (до 5 аэропортов) выполняются параллельно через Promise.all для минимизации времени загрузки  
✅ **Refs Enrichment Strategy** — бэкенд возвращает только IATA коды + справочные данные (_refs на текущем locale), enrichment выполняется на клиенте для минимизации размера ответа  
✅ **Клиентская агрегация по дням недели** — бэкенд возвращает сырой массив flights[], агрегация по дням недели (aggregatedFlightsByDayOfWeek) вычисляется на клиенте через $derived для уменьшения размера ответа и возможности пересчета при фильтрации  
✅ **Database Bulk Fetch** — предотвращение N+1 запросов через единичный WHERE IN query вместо циклических findByID, используется универсальный паттерн bulkFetch<T>()  
✅ **Оптимизация _refs построения** — countryIds извлекаются из cities.docs[].country после получения городов, устраняя двойной lookup в Cities (DirectFlights не участвует в buildRefs)  
✅ **Redis Pipeline** — группировка множественных GET/SET операций в один roundtrip через ioredis pipeline(), сокращение сетевых обращений от 12 до 2

**Техническая реализация клиентской агрегации по дням недели:**

```typescript
// Проблема: бэкенд выполняет группировку для каждого запроса и увеличивает размер ответа
// aggregatedFlightsByDayOfWeek добавляет 10-15% к размеру JSON

// ❌ НЕПРАВИЛЬНО: бэкенд возвращает готовую агрегацию
interface CountryPageResponse {
  flights: Flight[];               // Сырые данные (IATA коды)
  aggregatedFlightsByDayOfWeek: AggregatedFlight[];  // Дублирование логики
  // Проблема: данные дублируются, размер ответа увеличивается
  // Невозможность пересчета при изменении фильтров на клиенте
}

// ✅ ПРАВИЛЬНО: бэкенд возвращает только сырые данные
interface CountryPageResponse {
  flights: Flight[];  // Только сырой массив (IATA коды)
  // aggregatedFlightsByDayOfWeek удален из ответа
}

// Клиент: агрегация через $derived (Svelte 5 runes)
const aggregatedFlightsByDayOfWeek = $derived.by(() => {
  // Группировка рейсов по уникальным комбинациям:
  // origin + destination + departureTime + airline
  const grouped = new Map<string, {
    route: string;
    airline: string;
    departureTime: string;
    arrivalTime: string;
    days: string[];       // ['пн', 'ср', 'пт']
    minPrice: number;
  }>();

  // Предполагается, что flights уже обогащены на клиенте через _refs
  flights.forEach(flight => {
    const key = `${flight.origin}-${flight.destination}-${flight.departureTime}-${flight.airline}`;
    const dayOfWeek = getDayOfWeek(flight.departureAt, locale);  // 'пн', 'вт', ...
    
    const existing = grouped.get(key);
    if (existing) {
      // Добавить день недели, если еще нет
      if (!existing.days.includes(dayOfWeek)) {
        existing.days.push(dayOfWeek);
      }
      // Обновить минимальную цену
      existing.minPrice = Math.min(existing.minPrice, flight.price);
    } else {
      grouped.set(key, {
        route: `${flight.originName} → ${flight.destinationName}`,
        airline: flight.airlineCode,
        departureTime: flight.departureTime,
        arrivalTime: flight.arrivalTime,
        days: [dayOfWeek],
        minPrice: flight.price
      });
    }
  });

  return Array.from(grouped.values())
    .sort((a, b) => a.minPrice - b.minPrice);  // Сортировка по цене
});

// Использование в компоненте
{#each aggregatedFlightsByDayOfWeek as flight}
  <div class="flight-card">
    <span>{flight.route}</span>
    <span>{flight.days.join(', ')}</span>
    <span>{flight.minPrice} {currency}</span>
  </div>
{/each}
```

**Преимущества клиентской агрегации:**

```typescript
// 1. Реактивность при фильтрации
const filteredFlights = $derived.by(() => {
  switch (currentMode) {
    case 'direct':
      return flights.filter(f => f.transfers === 0);
    case 'cheapest':
      return flights.sort((a, b) => a.price - b.price);
    default:
      return flights;
  }
});

// aggregatedFlightsByDayOfWeek автоматически пересчитывается
// при изменении filteredFlights благодаря $derived
const aggregatedFlightsByDayOfWeek = $derived.by(() => {
  return groupByWeekday(filteredFlights);  // Использует отфильтрованные данные
});

// 2. Мгновенное обновление UI без запросов к серверу
// При переключении режима фильтрации:
// - НЕТ повторного запроса к API
// - НЕТ ожидания ответа сервера
// - Мгновенное обновление aggregatedFlightsByDayOfWeek
```

**Эффект:**

- Размер ответа: -10-15% (удалена дублированная агрегация)
- Бэкенд: меньше вычислений при каждом запросе
- Клиент: автоматический пересчет при изменении фильтров
- UX: мгновенное обновление списка рейсов по дням недели при фильтрации

---

**Техническая реализация Refs Enrichment Strategy:**

```typescript
// Проблема: enrichment на бэкенде увеличивает размер ответа и дублирует данные для разных locale
// Flights, DirectFlights, Airports, Airlines содержат полные названия для каждого запроса

// ❌ НЕПРАВИЛЬНО: enrichment на бэкенде для каждого locale
interface DirectFlightCountry {
  name: string;  // "Россия" для ru, "Russia" для en → дублирование в кеше
  iataCode: string;
  minPrice: number;
}
// Проблема: для каждого locale нужен отдельный кеш-ключ
// Redis: country-direct-flights:rus:ru:RUB → {name: "Россия"}
// Redis: country-direct-flights:rus:en:RUB → {name: "Russia"}

// ✅ ПРАВИЛЬНО: бэкенд возвращает IATA коды + справочник
interface CountryPageResponse {
  flights: Flight[];           // Только коды
  directFlightsToCountry: {
    iataCode: string;      // Только код
    minPrice: number;
  }[];
  
  _refs: {                 // Справочные данные для текущего locale
    countries: { [code: string]: Record<string, string> };
    cities: { [code: string]: Record<string, string> };
    airports: { [code: string]: Record<string, string> };
    airlines: { [code: string]: Record<string, string> };
  }
}

// Клиент: enrichment локально
const enrichedCountries = directFlightsToCountry.map(item => ({
  ...item,
  name: _refs.countries[item.iataCode]  // Название уже на нужном locale
}));
```

**Структура _refs в ответе:**

```typescript
{
  _refs: {
    // Только для ТЕКУЩЕГО locale (из query параметра запроса)
    countries: {
      "RU": "Россия",        // для locale=ru
      "TR": "Турция"
    },
    cities: {
      "IST": "Стамбул",
      "GNJ": "Гянджа"
    },
    airports: {
      "IST": "Стамбул",
      "SAW": "Сабиха Гёкчен"
    },
    airlines: {
      "SU": "Аэрофлот",
      "TK": "Turkish Airlines"
    }
  }
}
```

**Пример для locale=en:**

```typescript
{
  _refs: {
    countries: {
      "RU": "Russia",
      "TR": "Turkey"
    },
    cities: {
      "IST": "Istanbul",
      "GNJ": "Ganja"
    },
    airports: {
      "IST": "Istanbul",
      "SAW": "Sabiha Gokcen"
    },
    airlines: {
      "SU": "Aeroflot",
      "TK": "Turkish Airlines"
    }
  }
}
```

**Эффект:**

- Размер ответа: -40% (IATA коды вместо полных названий)
- Database queries: 4 запроса вместо 6+ (cities/airports/airlines/countries в одном цикле, countryIds из cities.docs)
- Кеширование: один Redis ключ на locale (добавлен locale в ключ)
- Логика: запросил locale=ru → получил данные на русском (принцип единственной истины)
- Масштабируемость: поддержка любого количества локалей без изменений кода
- При переключении языка: новый запрос к API с другим locale → новый _refs
- Оптимизация: countryIds извлекаются из cities.docs[].country (устранён двойной lookup в Cities)

---

**Техническая реализация синхронизации TTL:**

```typescript
// Проблема: производные слои не должны жить дольше источника данных
// DirectFlights и Airports формируются из Flights (TTL 24ч)

// ❌ НЕПРАВИЛЬНО: производные данные живут дольше источника
DirectFlights TTL: 48ч  // Может содержать устаревшие данные после обновления Flights
Airports TTL: 7д        // Может содержать устаревшие данные после обновления Flights

// ✅ ПРАВИЛЬНО: TTL производных ≤ TTL источника
const FLIGHTS_TTL = 86400;        // 24 часа
const DIRECT_FLIGHTS_TTL = 86400; // 24 часа (= источник)
const AIRPORTS_TTL = 86400;       // 24 часа (= источник)
const CALENDAR_TTL = 86400;       // 24 часа (= источник)

// Все слои истекают одновременно → гарантия консистентности
// При обновлении Flights автоматически обновятся DirectFlights и Airports
```

**Сценарий защиты от несогласованности:**

```
T=0:    Flights создан (TTL 24ч) → origin=LED, destinations=['IST','SAW']
T=0:    DirectFlights создан из Flights (TTL 24ч) → ['TR', 'RU']
T=24ч:  Flights истек → новый запрос → destinations=['IST','AYT'] (SAW заменен на AYT)
T=24ч:  DirectFlights истек → пересоздается из новых Flights → ['TR', 'RU'] (актуальные данные)

Без синхронизации (старая схема):
T=0:    Flights (TTL 24ч), DirectFlights (TTL 48ч)
T=25ч:  Flights обновлен, DirectFlights еще валиден → НЕСОГЛАСОВАННОСТЬ!
```

**Эффект:** Гарантия консистентности производных данных без ручной инвалидации кеша

---

**Техническая реализация параллельных запросов:**

```typescript
// Формирование списка destinations (до 5 аэропортов или столица)
const destinations = country.airports?.slice(0, 5) || [country.capital];

// Параллельное выполнение всех запросов для Flights и Calendar
const [flightsResults, calendarResults] = await Promise.all([
  // Все запросы для Flights параллельно
  Promise.all(
    destinations.map(dest => 
      aviasalesProvider.getPricesForDates({ 
        origin, 
        destination: dest, 
        departure_at: "YYYY-MM",
        one_way: true,
        direct: false,
        limit: 200,
        sorting: 'price',
        unique: false,
        market: locale,
        currency: currency
      })
    )
  ),
  // Все запросы для Calendar параллельно
  Promise.all(
    destinations.map(dest => 
      aviasalesProvider.getGroupedPrices({ 
        origin, 
        destination: dest,
        departure_at: month,
        group_by: 'departure_at',
        direct: false,
        unique: false,
        market: locale,
        currency: currency
      })
    )
  )
]);

// Агрегация результатов
const aggregatedFlights = aggregateFlights(flightsResults);
const aggregatedCalendar = aggregateCalendar(calendarResults);
```

**Эффект:** Время выполнения 10 запросов сокращается с 10×500ms = 5s до ~1s (longest request)

---

**Техническая реализация Database Bulk Fetch:**

```typescript
// Проблема: N+1 query при формировании _refs из IATA кодов
// Для каждого аэропорта/авиакомпании/города выполняется отдельный запрос к MongoDB

// ❌ НЕПРАВИЛЬНО: N+1 запросов в цикле
async function buildRefsSlow(flights: Flight[]) {
  const refs = { countries: {}, cities: {}, airports: {}, airlines: {} };

  for (const flight of flights) {
    const originAirport = await payload.find({
      collection: 'airports',
      where: { iataCode: { equals: flight.originAirport } },
      limit: 1
    });
    const destinationAirport = await payload.find({
      collection: 'airports',
      where: { iataCode: { equals: flight.destinationAirport } },
      limit: 1
    });
    const airline = await payload.find({
      collection: 'airlines',
      where: { iataCode: { equals: flight.airline } },
      limit: 1
    });

    refs.airports[flight.originAirport] = originAirport.docs[0]?.name || flight.originAirport;
    refs.airports[flight.destinationAirport] = destinationAirport.docs[0]?.name || flight.destinationAirport;
    refs.airlines[flight.airline] = airline.docs[0]?.name || flight.airline;
  }

  return refs;
}
// Проблема: 200 рейсов × 3 запроса = 600 MongoDB queries!

// ✅ ПРАВИЛЬНО: Bulk fetch через WHERE IN
async function buildRefs(flights: Flight[], countryIsoCode: string, locale: string) {
  // 1. Собираем уникальные IATA из flights
  const airportCodes = new Set<string>();
  const airlineCodes = new Set<string>();
  const cityCodes = new Set<string>();

  flights.forEach(flight => {
    airportCodes.add(flight.originAirport);
    airportCodes.add(flight.destinationAirport);
    airlineCodes.add(flight.airline);
    cityCodes.add(flight.origin);
    cityCodes.add(flight.destination);
  });

  // 2. Bulk fetch cities/airports/airlines (3 параллельных запроса)
  const [airportsData, airlinesData, citiesData] = await Promise.all([
    payload.find({
      collection: 'airports',
      where: { iataCode: { in: Array.from(airportCodes) } },
      locale,
      limit: 1000
    }),
    payload.find({
      collection: 'airlines',
      where: { iataCode: { in: Array.from(airlineCodes) } },
      locale,
      limit: 500
    }),
    payload.find({
      collection: 'cities',
      where: { iataCode: { in: Array.from(cityCodes) } },
      locale,
      limit: 2000
    })
  ]);

  // 3. Извлекаем страны ИЗ CITIES (не из DirectFlights!)
  const countryIds = new Set<string>();
  countryIds.add(countryIsoCode);  // Текущая страна страницы
  citiesData.docs.forEach(city => {
    if (city.country) countryIds.add(city.country.isoCode);
  });

  // 4. Fetch countries (4-й запрос)
  const countriesData = await payload.find({
    collection: 'countries',
    where: { isoCode: { in: Array.from(countryIds) } },
    locale,
    limit: 500
  });

  return {
    airports: Object.fromEntries(airportsData.docs.map(a => [a.iataCode, a.name])),
    airlines: Object.fromEntries(airlinesData.docs.map(a => [a.iataCode, a.name])),
    cities: Object.fromEntries(citiesData.docs.map(c => [c.iataCode, c.name])),
    countries: Object.fromEntries(countriesData.docs.map(c => [c.isoCode, c.name]))
  };
}
// Результат: 600 запросов → 4 запроса (150x улучшение!)
// Ключевое отличие: countryIds извлекаются из cities.docs[].country,
// а НЕ из directFlights (избегаем двойного lookup в Cities)
```

**Универсальный паттерн bulkFetch:**

```typescript
// Обобщенная утилита для bulk fetch
async function bulkFetch<T>(
  collection: string,
  ids: string[],
  idField: string = 'iataCode'
): Promise<Map<string, T>> {
  if (ids.length === 0) return new Map();
  
  const { docs } = await payload.find({
    collection,
    where: {
      [idField]: { in: ids }
    },
    limit: Math.max(ids.length, 1000)
  });
  
  return new Map(docs.map(doc => [doc[idField], doc as T]));
}

// Использование:
const airportsMap = await bulkFetch<Airport>('airports', Array.from(airportIds));
const airlinesMap = await bulkFetch<Airline>('airlines', Array.from(airlineIds));

// Страны извлекаются из cities.docs[].country после получения городов:
const countryIds = new Set<string>([countryIsoCode]);
citiesData.docs.forEach(city => {
  if (city.country) countryIds.add(city.country.isoCode);
});
const countriesMap = await bulkFetch<Country>('countries', Array.from(countryIds), 'isoCode');
```

**Эффект:**

- MongoDB queries: 400-600 → 4 (100x улучшение)
- Время enrichment: 3-5s → 50-100ms (50x улучшение)
- Нагрузка на БД: критически снижена
- Устранён двойной lookup в Cities: countryIds извлекаются из уже полученных cities.docs
- DirectFlights больше не участвует в buildRefs (формируется независимо на бэкенде/клиенте)
- Применимо для всех endpoints с enrichment

---

**Техническая реализация Redis Pipeline:**

**Проблема:** При загрузке данных страницы страны выполняется 6 независимых GET операций к Redis (static, facts, flights, calendar, directFlights, airports) последовательно. Каждая команда требует отдельного network roundtrip — при latency ~1ms общее время составляет 6-12ms, а при высокой нагрузке может достигать 12-20ms.

**Решение:** Использовать `redis.pipeline()` из библиотеки `ioredis` для группировки множественных команд в один roundtrip.

**Ключевые рекомендации:**

1. **GET операции:** Группировать все `redis.get()` через `pipeline.get()`, выполнять `pipeline.exec()`, обрабатывать результаты `results.map(([err, result]) => ...)`
2. **SET операции:** Аналогично группировать все `redis.setex()` для записи кеша в один roundtrip
3. **Обработка ошибок:** Результат `pipeline.exec()` возвращает массив `[err, result]` для каждой команды — проверять `err` для индивидуальной обработки
4. **Применимость:** Использовать для всех endpoints с множественными Redis операциями (country-page, city-page, airport-page)

**Эффект:**

- Network roundtrips: 12 (6 GET + 6 SET) → 2 (1 GET pipeline + 1 SET pipeline)
- Latency при cache miss: -10-15ms  
- Пропускная способность: +6x для операций кеширования
- При масштабировании критически важно для снижения нагрузки на Redis cluster

---

### Рекомендуемые улучшения архитектуры

#### 1. **Background Cache Warming для популярных маршрутов**

**Проблема:** При первом запросе пользователя endpoint выполняет множественные API запросы к Travelpayouts (до 10 запросов для Flights+Calendar), что приводит к задержке 3-5 секунд для холодного кеша.

**Решение:** Реализовать фоновый процесс (cron job), который периодически (каждые 6-12 часов) запрашивает данные для топ-20 популярных стран из топ-10 городов-источников, предварительно заполняя Redis кеш.

**Обоснование:**

- 80-90% трафика приходится на популярные направления (анализ по метрикам)
- TTL кеша 24ч означает, что предзагрузка действует на протяжении дня
- Rate limiting между запросами предотвращает перегрузку Travelpayouts API

**Критерии приоритизации:**

- Статистика посещаемости страниц стран (Countries.visitCount)
- Количество поисковых запросов по городу-источнику
- Коммерческая важность направления (партнерские соглашения)

**Эффект:** 80-90% пользователей получают мгновенный ответ из горячего кеша вместо ожидания 3-5 секунд.

---

#### 2. **Incremental Static Regeneration (ISR) на фронтенде**

**Проблема:** SSR для каждого запроса нагружает CMS endpoint и требует полной генерации HTML, даже для страниц с редко меняющимися данными (static, facts). CDN не может полноценно кешировать динамический контент с учетом personalization (origin, locale).

**Решение:** Использовать ISR паттерн (SvelteKit Adapter, Next.js, или аналогичный механизм) для pre-rendering популярных страниц с автоматической фоновой регенерацией при истечении TTL.

**Механизм работы:**

- **Популярные страницы:** Pre-rendered в билд-тайм или при первом запросе, кешируются на CDN с TTL 1-6 часов
- **Редкие страницы:** Генерируются по требованию (SSR), затем кешируются
- **stale-while-revalidate:** Пользователь получает устаревший контент мгновенно, фоновая регенерация обновляет кеш

**Конфигурация HTTP кеша:**

- `s-maxage` для CDN — 1-6 часов (зависит от частоты обновления данных)
- `stale-while-revalidate` — 24-48 часов (допустимо отдавать устаревший контент при регенерации)
- `Vary: Accept-Language, X-User-Geo` — сегментация кеша по locale и origin

**Эффект:**

- Популярные страницы: мгновенная загрузка (TTFB < 50ms) из CDN edge
- Редкие страницы: первый запрос = SSR (~500-1000ms), последующие из кеша
- Снижение нагрузки на CMS API на 70-90%

---

#### 3. **Versioned Static Cache с immutable Cache-Control**

**Проблема:** Статические данные (pageData, pageGlobalData из CMS) имеют TTL 7 дней, но при обновлении контента через Payload Admin пользователи продолжают видеть устаревшую версию до истечения кеша.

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

---

#### 4. **HTTP/2 Server Push для критических ресурсов**

**Проблема:** После получения HTML страницы страны браузер последовательно запрашивает критические ресурсы (CSS, JS, шрифты), что добавляет 2-4 roundtrip'а к времени загрузки.

**Решение:** Использовать HTTP/2 Server Push для pre-loading критических ресурсов параллельно с HTML ответом.

**Критические ресурсы для push:**

- `app.css` — стили для первого рендера
- `entry.js` — бандл для гидратации SvelteKit
- WOFF2 шрифты для основного текста (variable fonts)
- Sprite с иконками (если используется)

**Альтернативы:**

- `<link rel="preload">` в `<head>` для браузерной приоритизации
- `103 Early Hints` для ранней передачи заголовков (если CDN поддерживает)

**Ограничения:**

- Push актуален только для некешированных ресурсов (cold cache)
- CDN должен поддерживать HTTP/2 Push или Early Hints
- Необходим мониторинг для предотвращения over-pushing (waste bandwidth)

**Эффект:** Сокращение времени до First Contentful Paint (FCP) на 200-500ms для холодного кеша.
