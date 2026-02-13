# Load функция авиа маршрута должна получить и передать на фронтенд клиент следующие данные

## Действует для страницы

- `flights/routes/[origin]/[destination]/+page.svelte`
- `flights/routes/[origin]/[destination]/+page.server.ts` // load функция

## Ендпоинт для получения данных страницы маршрута

```text
GET /api/v1/routes/flights/page?origin={origin}&destination={destination}&locale={locale}&currency={currency}
```

описание параметров:

- origin - iata код аэропорта отправления
- destination - iata код аэропорта назначения
- locale - язык данных (ru, en, az и т.д.)
- currency - валюта данных (rub, usd, eur и т.д.)

## Правила запроса данных из Payload CMS

- все данные из cms запрашиваются с указанием локали (locale) в виде параметра запроса, если локаль не указана, использовать дефолтную (ru)

## Язык и валюта

- запросы с клиента могут быть для разных языков и валют (locale, currency)
- важно учесть оба параметра при кешировании данных и явным образом указать валюту и язык в возвращаемых данных (как глобальный мета параметр ответа)
- получится так, пользователь запосил город для ru:rub и мы вернем ему данные ru:rub, а если для aze:azn мы вернем ему соответственно на нужном языке и валюте
- также для всех запросов к cms важно явным образом указывать на каком языке должны быть возвращены данные!
- валидация валюты в модуле app/api/v1/currencies.ts
- валидация языка из модуля языков payload cms

## Архитектура кеширования (как требует проект)

L1: Redis (hot cache) — 24ч/48ч/7д/30д TTL и т.д., автоматическое истечение
L2: MongoDB (persistent fallback) — проверка lastUpdated
HTTP Cache-Control — s-maxage + stale-while-revalidate для CDN

**Важно:** Все зависимые слои имеют синхронизированный TTL 24ч для обеспечения консистентности данных. Зависимыми слоями считаются слои, когда один слой агрегирует свои данные на базе другого слоя. Например, слой Airlines зависит от данных цен рейсов Flights, поэтому их TTL должны быть синхронизированы.

## Гео пользователя для сбора рейсов

- если гео не было передано как параметр, то используется default гео (например, MOW для России)
- если гео было передано, то использовать его для запроса рейсов

## Правила получения данных для страницы страны

### Calendar

- календарь цен рейсов (origin=request-origin, destination=request-destination, group_by=departure_at, departure_at=YYYY-MM) на месяц, формируется из grouped_prices пример запроса <https://api.travelpayouts.com/aviasales/v3/grouped_prices?origin=MOW&destination=TR&currency=rub&departure_at=2026-02&group_by=departure_at>
- данные кешируются на 48 часов
- данные никак НЕ обогащаются, просто отдаются как есть с API Travelpayouts

### Flights

- массив рейсов по заданному маршруту
  - источник данных API Travelpayouts: aviasalesProvider.getPricesForDates
  - параметры запроса:
    - `origin=request-origin` — код аэропорта пользователя
    - `destination=request-destination` — код аэропорта назначения
    - `departure_at=requested_month or current_month` — месяц и год в формате YYYY-MM
    - `unique=false` — возвращать все рейсы
    - `sorting=price` — сортировка по цене
    - `direct=false` — включать рейсы с пересадками
    - `cy=usd` — валюта результата (usd, eur, rub и т.д.)
    - `limit=30` — максимальное количество результатов
    - `market=ru` — код рынка (ru, ua, kz и т.д.)
    - `one_way=true` — билеты в один конец
  - если рейсов нет, пустой массив
  - рейсы должны быть обогащены данными:
    - origin и destination: название города
    - originAirport, destinationAirport: название аэропорта
    - airline: название авиакомпании, slug для ссылки на страницу авиакомпании
  - принудительная фильтрация данных на сервере по дате отправления departure_at
  - данные кешируются на 48 часов

### Flights Aggregated By Days Of Week

- рейсы агрегируются на клиенте
  - сервер ничего не делает и не возвращает специально
  - упомянуто здесь для полноты документации

### Facts

- факты о направлении, первый расчет происходит на базе найденных рейсов, данные сохраняются в CMS и кешируются на 30 дней
  - Среднее время перелета
  - Расстояние
  - Текущая разница во времени
  - Рейсов в неделю
  - Самая низкая цена
  - Средняя цена авиабилетов
  - Самый ранний вылет
  - Самый поздний вылет
- Серверный ендпоинт проверяет наличие данных в кеше, если данных нет или они устарели, то происходит расчет фактов на базе найденных рейсов, данные сохраняются в CMS

### Airlines

- массив авиакомпаний, выполняющих рейсы по данному маршруту, формируется на основе данных о рейсах (Flights)
  - данные обогащаются данными из CMS: name, slug
  - формат данных для каждой авиакомпании:

    ```json
    {
      "name": "Аэрофлот",
      "slug": "aeroflot",
      "iataCode": "SU",
      "direct": true/false
    }
    ```

  - данные кешируются на 48 часов

### Airports

- массив аэропортов, из которых выполняются рейсы по данному маршруту, формируется на основе данных о рейсах (Flights)
  - данные обогащаются данными из CMS: airport.name, airport.iataCode, airport.slug, city.name, city.iataCode, city.slug, airport.distanceToCityCenter
  - формат данных для каждого аэропорта:

    ```json
    {
      "name": "Шереметьево",
      "iataCode": "SVO",
      "slug": "svo",
      "distanceToCityCenter": 30,
      "city": {"name": "Москва", "iataCode": "MOW", "slug": "moscow"},
    }
    ```

  - данные кешируются на 48 часов

### Popular routes from origin airport

- массив популярных направлений от данного аэропорта, формируется на основе запроса get_popular_directions. Пример - <http://api.travelpayouts.com/aviasales/v3/get_popular_directions?destination=MOW&locale=ru&currency=RUB&limit=20&page=1>
  - данные обогащаются данными из CMS: cities.slug
  - формат данных для каждого направления:

    ```json
    {
      "city": {"name": "Санкт-Петербург", "iataCode": "LED", "slug": "sankt-peterburg"},
      "minPrice": 123,
      "currency": "rub",
    }
    ```

  - данные кешируются на 48 часов

пример raw ответа на запрос get_popular_directions:

```json
    {"data":{"destination":{"city_name":"Москва","country_name":"Россия","declension":"Москву"},"origin":[{"declensions":{"2":"Санкт-Петербурга","3":"Санкт-Петербургу","4":"Санкт-Петербург","6":"Санкт-Петербурге","7":"в Санкт-Петербург"},"city_name":"Санкт-Петербург","city_iata":"LED","departure_at":"2026-02-16","return_at":"","price":2460},{"declensions":{"2":"Махачкалы","3":"Махачкале","4":"Махачкалу","6":"Махачкале","7":"в Махачкалу"},"city_name":"Махачкала","city_iata":"MCX","departure_at":"2026-03-17","return_at":"","price":3463},{"declensions":{"2":"Еревана","3":"Еревану","4":"Ереван","6":"Ереване","7":"в Ереван"},"city_name":"Ереван","city_iata":"EVN","departure_at":"2026-03-04","return_at":"","price":8333}]},"currency":"rub","success":true}
```

## Ожидаемый результат

Ендпоинт возвращает следующие данные:

```json
{
  "meta": {
    "locale": "ru",
    "currency": "rub",
    "origin": "MOW",
    "destination": "LED"
  },
  "calendar": [ ... ],
  "flights": [ ... ],
  "facts": { ... },
  "airlines": [ ... ],
  "airports": [ ... ],
  "popularRoutes": [ ... ]
}
```

## Итоговая таблица кеширования

Пример запроса: `origin=MOW`, `destination=LED`, `locale=ru`, `currency=rub`

| Слой | Redis Key | TTL | Зависит от | MongoDB L2 | API market | API currency |
|------|-----------|-----|------------|------------|------------|--------------|
| Calendar | `route-calendar:MOW:LED:ru:rub` | 48ч | origin + destination + locale + currency | ❌ | ru | rub |
| Flights | `route-flights:MOW:LED:ru:rub` | 48ч | origin + destination + locale + currency | ❌ | ru | rub |
| Facts | `route-facts:MOW:LED:ru:rub` | 30д | Flights | ✅ | - | - |
| Airlines | `route-airlines:MOW:LED:ru:rub` | 48ч | Flights | ❌ | - | - |
| Airports | `route-airports:MOW:LED:ru:rub` | 48ч | Flights | ❌ | - | - |
| Popular Routes | `route-popular-routes:MOW:ru:rub` | 48ч | origin + locale + currency | ❌ | ru | rub |
