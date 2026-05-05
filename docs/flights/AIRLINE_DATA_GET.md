# Load функция авиалинии должна получить и передать на страницу следующие данные

## Действует для страницы

- airlines/[slug]/flights

## Ендпоинт для получения данных страницы авиакомпании

```text
GET /api/v1/airlines/[code]/page?origin={origin}&locale={locale}&currency={currency}
```

## Правила запроса данных из Payload CMS

- все данные из cms запрашиваются с указанием локали (locale) в виде параметра запроса, если локаль не указана, использовать дефолтную (ru)

## Язык и валюта

- запросы с клиента могут быть для разных языков и валют (locale, currency)
- важно учесть оба параметра при кешировании данных и явным образом указать валюту и язык в возвращаемых данных (как глобальный мета параметр ответа)
- получится так, пользователь запосил город для ru:rub и мы вернем ему данные ru:rub, а если для aze:azn мы вернем ему соответственно на нужном языке и валюте
- также для всех запросов к cms важно явным образом указывать на каком языке должны быть возвращены данные

## Архитектура кеширования (как требует проект)

L1: Redis (hot cache) — только динамические слои (Flights/Routes/Cities/Countries/Airports), TTL 48ч  
Static слой авиалинии — без Redis, прямое чтение из CMS на каждый запрос  
HTTP Cache-Control — s-maxage + stale-while-revalidate

**Важно:** Все зависимые слои имеют синхронизированный TTL 48ч для обеспечения консистентности данных. Зависимыми слоями считаются слои, когда один слой агрегирует свои данные на базе другого слоя. Например, слой Popular Routes зависит от данных Flights, поэтому их TTL синхронизированы.

## Гео пользователя для сбора рейсов

- если гео не было передано как параметр, используется default гео `MOW`
- если гео было передано, используется переданный `origin`

## Правила получения данных для страницы авиалинии

### Flights

- массив рейсов отфильтрованный по авиакомпании на базе запроса цен рейсов по ендпоинту prices_for_dates
  - параметры запроса:
    - `origin=user-geo-iataCode` — код аэропорта пользователя
    - `departure_at=requested_month or current_month` — месяц и год в формате YYYY-MM
    - `unique=false` — возвращать все рейсы
    - `sorting=price` — сортировка по цене
    - `direct=false` — включать рейсы с пересадками
    - `cy=usd` — валюта результата (usd, eur, rub и т.д.)
    - `limit=200` — максимальное количество результатов
    - `market=ru` — код рынка (ru, ua, kz и т.д.)
  - если рейсов нет, пустой массив
  - **классификация выполняется на клиенте** (фронтенд) в зависимости от режима фильтрации:
    - `direct` (default) — прямые рейсы (фильтр: transfers === 0, сортировка по цене)
    - `transfers` — с пересадкой (фильтр: transfers > 0, сортировка по цене)
  - рейсы обогащаются на бэкенде данными CMS:
    - origin и destination: название города
    - originAirport, destinationAirport: название аэропорта
    - airline: название авиакомпании, slug для ссылки на страницу авиакомпании
  - данные кешируются на 48 часов

### Popular routes

- массив формируется на основе данных о рейсах (Flights)
  - рейсы группируются по городам назначения, сортируются по минимальной цене, от большего к меньшему количеству рейсов в город
  - формат данных для каждого направления:

    ```json
    {
      "origin": {
        "iataCode": "MOW",
        "name": "Москва"
      },
      "destination": {
        "iataCode": "LED",
        "name": "Санкт-Петербург"
      },
      "minPrice": 123,
      "currency": "RUB",
      "flightsCount": 10
    }
    ```

### Cities

- массив городов, в которые летают рейсы авиакомпании (на основе данных о рейсах (Flights))
  - для каждого города возвращать: slug, код, название, минимальную цену рейса в город, общее количество городов

    ```json
    [
      {
        "slug": "sankt-peterburg",
        "iataCode": "LED",
        "name": "Санкт-Петербург",
        "minPrice": 123
      }
    ]
    ```

  - данные дожны быть обогащены данными из cms (название страны, slug)
  - если городов нет, пустой массив
  - данные кешируются на 48 часов

### Countries

- массив стран, в которые летают рейсы авиакомпании (на основе данных о рейсах (Flights))
  - для каждой страны возвращать: slug, код, название, минимальную цену рейса в страну, общее количество стран

    ```json
    [
      {
        "slug": "russia",
        "iataCode": "RU",
        "name": "Россия",
        "minPrice": 123
      }
    ]
    ```

  - данные дожны быть обогащены данными из cms (название страны, slug)
  - если стран нет, пустой массив
  - данные кешируются на 48 часов

### Airports

- массив аэропортов, в которые летают рейсы авиакомпании (на основе данных о рейсах (Flights))
  - для каждого аэропорта возвращать: slug, код, название, минимальную цену рейса в аэропорт, общее количество аэропортов

    ```json
    [
      {
        "slug": "sankt-peterburg-pulkovo",
        "iataCode": "LED",
        "name": "Пулково",
        "minPrice": 123
      }
    ]
    ```

  - данные дожны быть обогащены данными из cms (название аэропорта, slug)
  - если аэропортов нет, пустой массив
  - данные кешируются на 48 часов

## Airline Page data

- Данные авиакомпании из CMS: факты, SEO блок, контакты, правила перевозки и прочее

## Ожидаемый результат

Ендпоинт возвращает унифицированный wrapper `success/data`:

```json
{
  "success": true,
  "meat": {
    "locale": "ru",
    "currency": "RUB",
    "origin": "MOW",
    "airline": { "iataCode": "SU", "name": "Аэрофлот", "slug": "aeroflot" },
    "cacheStatus": "static:n/a,flights:hit,routes:hit,cities:hit,countries:hit,airports:hit"
  },
  "data": {
    "meta": {
      "locale": "ru",
      "currency": "RUB",
      "origin": "MOW",
      "airline": { "iataCode": "SU", "name": "Аэрофлот", "slug": "aeroflot" },
      "cacheStatus": "static:n/a,flights:hit,routes:hit,cities:hit,countries:hit,airports:hit"
    },
    "airlinePageData": {},
    "pageGlobalData": {},
    "flights": [],
    "popularRoutes": [],
    "cities": [],
    "countries": [],
    "airports": []
  }
}
```

## Принятые архитектурные решения

### Единый CMS endpoint и pipeline

- Request parsing/validation через `parseAndValidatePageRequest`
- Static данные читаются напрямую из CMS (`airlines` + `airlines-flights-page`) без Redis
- Flights: API → фильтрация по airline → enrichment
- Popular Routes/Cities/Countries/Airports строятся из flights
- Ответ формируется через `pageSuccessResponse`

### Структура кеширования (фактическая реализация)

| Слой | Redis Key | TTL | Зависит от | Источник данных |
|------|-----------|-----|------------|-----------------|
| Static (Airline Page) | ❌ | ❌ | locale | CMS (`airlines` + `airlines-flights-page`) |
| Flights | `airline-flights:{code}:{origin}:{locale}:{currency}` | 48ч | origin + locale + currency | ❌ |
| Popular Routes | `airline-routes:{code}:{origin}:{locale}:{currency}` | 48ч | Flights | ❌ |
| Cities | `airline-cities:{code}:{origin}:{locale}:{currency}` | 48ч | Flights | ❌ |
| Countries | `airline-countries:{code}:{origin}:{locale}:{currency}` | 48ч | Flights | ❌ |
| Airports | `airline-airports:{code}:{origin}:{locale}:{currency}` | 48ч | Flights | ❌ |

### HTTP заголовки

- `Cache-Control: public, s-maxage=<ttl>, stale-while-revalidate=<ttl*2>`
- `X-Cache-Status: static:n/a,flights:hit,routes:hit,cities:hit,countries:hit,airports:hit`

**Примечания:**

- `{code}` — IATA код авиакомпании (2-символьный, например: SU, TK, FZ)
- Popular Routes, Cities, Countries, Airports формируются из слоя Flights и имеют синхронизированный TTL 48ч
- Static слой в Redis не используется; данные каждый запрос читаются из CMS
- Все динамические слои зависят от `origin`, `locale` и `currency`
- API `market` и `currency` используются только для построения Flights слоя