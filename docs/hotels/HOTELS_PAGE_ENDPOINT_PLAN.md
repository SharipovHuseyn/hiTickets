# План реализации endpoint `GET /api/v1/hotels/page`

## Цель

Реализовать CMS endpoint `GET /api/v1/hotels/page`, который возвращает данные для страницы `/hotels` на frontend.

Endpoint должен возвращать данные для следующих блоков:

1. `Откройте для себя <страна пользователя>`
2. `Откройте для себя лучшие отели`
3. `Популярные отели в <страна>`
4. `Отзывы об отелях`
5. `Журнал путешествий` как временный placeholder

## Подтвержденные решения

1. `origin` обязателен для endpoint.
2. `country` передается явно из frontend в query param.
3. Для идентификации отеля используется только `hid`.
4. Блок `bestHotelDestinations` является обязательным элементом страницы.
5. Для блока `discoverCountry` нужны только города, без аэропортов.
6. Блоки `bestHotelDestinations`, `popularHotelsByCity` и `hotelReviews` строятся из одного shared ETG SERP pipeline — отдельные источники данных для них не используются.
7. Чипы городов для `popularHotelsByCity` строятся из фактических city groups после группировки отсортированных SERP-отелей с лимитом 10 городов.

## Что уже подтверждено в кодовой базе

### Geo и frontend

- `frontend/src/hooks.server.ts` сохраняет в `locals.userGeo` поля:
  - `iataCode`
  - `city`
  - `country`
- `locals.userPrefs` уже содержит:
  - `locale`
  - `currency`
- frontend должен передавать в CMS `origin`, `country`, `locale`, `currency`.

### CMS данные

- В `countries` есть поля:
  - `slug`
  - `isoCode`
  - `name`
  - `etgRegionId`
- В `cities` есть поля:
  - `slug`
  - `name`
  - `iataCode`
  - `country`
  - `etgRegionId`
- В `etg-hotels` есть поля:
  - `hid`
  - `name`
  - `starRating`
  - `amenityGroups`
  - `etgRegionId`
- В `etg-hotels` нет поля `slug`.
- В `etg-reviews` есть поля:
  - `hid`
  - `reviews`
  - `reviewCount`
  - `averageRating`
- В `etg-regions` есть поля:
  - etgRegionId
  - displayName
  - type
  - countryCode
  - iata
  - latitude
  - longitude
  - hotelCount
  - name (локализованное имя)

#### Типы регионов в ETG (поле type):
| Значение | Описание
| -------- | --------
| Airport | Аэропорт
| Bus Station | Автовокзал
| City | Город
| Continent | Континент
| Country | Страна
| Multi-City (Vicinity) | Мульти-город (окрестности)
| Multi-Railway Station | Мульти-ж/д станция
| Multi-Region (within a country) | Мульти-регион (внутри страны)
| Neighborhood | Район
| Point of Interest | Достопримечательность
| Province (State) | Провинция / Штат
| Railway Station | Ж/д станция
| Street | Улица
| Subway (Entrance) | Метро (вход)


### Поведение интеграций

- Для популярных flight directions уже есть логика на базе `aviasalesProvider.getCityDirections(...)`.
- Для countries-by-directions уже существует паттерн в `travelpayouts/country-cards`.
- Для поиска отелей уже есть `hotelProvider.searchByRegion(...)`.
- Для enrichment SERP результатов уже есть `HotelEnricher`.
- Для country/city hotel search одна привязка может давать несколько `etgRegionId`, поэтому дальше используется массив id.

## Endpoint

Файл:

- `cms/src/app/api/v1/hotels/page/route.ts`

Паттерн реализации:

- `export const dynamic = 'force-dynamic'`
- использовать `parseAndValidatePageRequest(...)` для `origin`, `locale`, `currency`
- отдельно валидировать `country`
- использовать `getCachedOrBuild(...)`
- использовать `pageSuccessResponse(...)`
- использовать `pageErrorResponse(...)`

## Query params

### Ожидаемые параметры

- `origin`: IATA код города пользователя, например `MOW`
- `country`: ISO alpha-2 код страны пользователя, например `RU`
- `locale`: например `ru`, `en`
- `currency`: например `RUB`, `USD`, `EUR`

### Валидация

- `origin` обязателен для endpoint.
- Если `origin` отсутствует, endpoint должен вернуть `400`.
- `country` обязателен для endpoint.
- Если `country` отсутствует, endpoint должен вернуть `400`.
- Если страна не найдена в CMS, endpoint должен вернуть `404`.

## Структура ответа

```ts
{
  success: true,
  meta: {
    locale: string;
    currency: string;
    origin: string;
    country: string;
    cacheStatus: string;
  },
  data: {
    pageGlobalData: HotelsPage | null;

    discoverCountry: {
      isoCode: string;
      slug: string;
      name: string;
      etgRegionId: number | null;
      cities: Array<{
        slug: string;
        name: string;
        iataCode: string;
        etgRegionId: number | null;
      }>;
    } | null;

    bestHotelDestinations: Array<{
      isoCode: string;
      slug: string;
      name: string;
      etgRegionId: number | null;
      cities: Array<{
        slug: string;
        name: string;
        iataCode: string;
        etgRegionId: number | null;
      }>;
    }>;

    popularHotelsByCity: Array<{
      citySlug: string;
      cityName: string;
      iataCode: string;
      etgRegionId: number | null;
      countrySlug: string;
      countryName: string;
      isoCode: string;
      hotels: Array<{
        hid: number;
        hotel_info: {
          name: string | null;
          starRating: number | null;
          amenities: string[];
          cityName: string;
          citySlug: string;
          countryName: string;
          countrySlug: string;
          isoCode: string;
        };
        reviews: {
          averageRating: number | null;
          reviewTitle: string | null;
          reviewCount: number | null;
        };
        pricePerNight: {
          value: number;
          currency: string;
        } | null;
      }>;
    }>;

    hotelReviews: Array<{
      hid: number;
      hotelName: string | null;
      author: string | null;
      rating: number | null;
      text: string | null;
      date: string | null;
    }>;

    travelJournal: null;
  }
}
```

## Источники данных по блокам

Для разных блоков страницы используются разные source of truth:

1. `discoverCountry` строится из `popular directions` по `origin`.
2. `bestHotelDestinations`, `popularHotelsByCity` и `hotelReviews` строятся из одного shared ETG SERP pipeline по стране пользователя.
3. Shared SERP pipeline: собрать массив `etgRegionId` → один вызов `searchByRegion` → обогатить через `HotelEnricher` → отфильтровать → отсортировать.
4. Из отсортированного shared SERP каждый блок делает свою агрегацию независимо.
5. Source of truth для чипов и hotel groups: итоговые city groups после пайплайна `get hotels → resolve city → group by city → limit 10 cities`.

## Блоки ответа

## 1. `pageGlobalData`

Источник:

- Payload global `hotels-page`

Загрузка:

- через `findPageGlobal(payload, 'hotels-page', locale)`

Отдельный кеш-слой не обязателен.

## 2. `discoverCountry`

Это блок `Откройте для себя <страна пользователя>`.

Источник:

- `origin`
- `country`
- popular city directions из flights/travelpayouts логики
- коллекция `cities`

Алгоритм:

1. Получить popular directions по `origin`.
2. Загрузить CMS города по destination `iataCode`.
3. Отфильтровать только города, относящиеся к `country`.
4. Вернуть объект страны:
   - `isoCode`
   - `slug`
   - `name`
   - `etgRegionId`
   - `cities[]` только из популярных направлений этой страны

Важно:

- не возвращать все города страны
- не возвращать аэропорты
- блок независим от `popularHotelsByCity`

Кеш:

- ключ: `hotels-discover-country:{country}:{origin}:{locale}:{currency}`
- TTL: `PAGE_CACHE_TTL.POPULAR_ROUTES`

## Shared ETG SERP Pipeline

Единый pipeline, результаты которого используют блоки `bestHotelDestinations`, `popularHotelsByCity` и `hotelReviews`.

### Входные данные

- `country` — ISO-код страны
- `locale`, `currency`

### Алгоритм

1. **Собрать `etgRegionId[]`**:
   1. Найти в `etg-regions` записи, привязанные к стране (`country` поле): каждый `etgRegionId` из этих записей добавить в массив.
   2. Если массив пуст, взять все города страны из CMS (`cities` коллекция), и для каждого города по `city.iataCode` найти запись в `etg-regions` — добавить найденные `etgRegionId` в массив.
   3. Если массив по-прежнему пуст — SERP невозможен, все три блока недоступны.
2. **Построить даты**: сегодня + 7 дней (стандартные даты поиска).
3. **Вызвать ETG `searchByRegion`** с массивом `etgRegionId[]`, датами, `locale`, `currency`.
4. **Обогатить через `HotelEnricher`**: для каждого отеля разрешить его `etgRegionId` в CMS-город (`city`).
5. **Фильтровать**:
   - исключить отели без `averageRating`
   - исключить отели без resolved CMS-города (`hotel.hotel.etgRegionId → city.etgRegionId` не найден)
6. **Сортировать**: `averageRating desc`, `reviewCount desc`, `hid asc`

### Кеш

- ключ: `hotels-serp:{country}:{locale}:{currency}`
- TTL: `PAGE_CACHE_TTL.POPULAR_ROUTES`

### Результат

Отсортированный массив обогащённых отелей с resolved CMS-городом. Используется напрямую в блоках 3, 4, 5.

## 3. `bestHotelDestinations`

Это блок `Откройте для себя лучшие отели`.

Источник:

- shared ETG SERP (тот же pipeline, что и для `popularHotelsByCity`)
- CMS `countries` для обогащения данных страны

Алгоритм:

1. Взять отсортированный enriched SERP (готовый из shared pipeline).
2. Из каждого отеля взять resolved city и её страну.
3. Агрегировать уникальные страны с уникальными городами, которые встречаются в SERP-отелях.
4. Для каждой страны подтянуть `slug`, `isoCode`, `name` из CMS `countries`.
5. Для каждого города подтянуть `slug`, `name`, `iataCode`, `etgRegionId` из CMS `cities`.
6. Вернуть массив стран с `cities[]`.

Важно:

- блок обязателен для страницы
- блок не зависит от `origin` и popular directions
- источник — исключительно SERP-отели с resolved city
- страны без ни одного SERP-отеля не включаются
- аэропорты не возвращаются

Кеш:

- shared SERP cache: `hotels-serp:{country}:{locale}:{currency}`
- TTL: `PAGE_CACHE_TTL.POPULAR_ROUTES`

## 4. `popularHotelsByCity`

Это блок `Популярные отели в <страна>`.

Источник:

- shared ETG SERP (тот же pipeline, что и для `bestHotelDestinations`)

Алгоритм:

1. Взять отсортированный enriched SERP (готовый из shared pipeline).
2. Сгруппировать отели по resolved city в порядке их появления в отсортированном списке.
3. Ограничить выборку первыми `10` городами (по порядку появления лучших отелей).
4. Для каждого из 10 городов включить все его отели из SERP.
5. Не включать города без отелей.
6. Если после обработки нет ни одного города с отелями, endpoint должен вернуть явную ошибку.
7. Чипы городов на frontend строятся из фактических `popularHotelsByCity` после grouping.

Важно:

- city groups строятся по схеме `hotel-get-city`, а не `city-get-hotel`
- лимит `10 городов` применяется после сортировки отелей: берутся города, чьи лучшие отели встречаются первыми
- в выборку попадают только лучшие отели (отсортированные по рейтингу)
- UI-чипы и карточки опираются на один и тот же набор фактически получившихся city groups
- отели без рейтинга не попадают в ответ
- `discoverCountry` не является source of truth для `popularHotelsByCity`

Параметры запроса в ETG (shared pipeline):

```ts
{
  region_id: etgRegionIds,  // массив, собранный через etg-regions
  checkin,
  checkout,
  currency,
  language: locale,
  residency: country.toLowerCase(),
  guests: [{ adults: 2, children: [] }]
}
```

Маппинг полей:

- `hid` -> `hid`
- `hotel.name` -> `hotel_info.name`
- `hotel.starRating` -> `hotel_info.starRating`
- `hotel.amenities` -> `hotel_info.amenities`
- `reviews.averageRating` -> `reviews.averageRating`
- `reviews.reviewCount` -> `reviews.reviewCount`
- `rate.price` + `rate.currency` -> `pricePerNight`

Для `reviewTitle` нужен helper маппинга:

```ts
if avg >= 9 -> "Превосходно"
if avg >= 8 -> "Очень хорошо"
if avg >= 7 -> "Хорошо"
if avg >= 6 -> "Неплохо"
else -> "Удовлетворительно"
```

Кеш:

- shared SERP cache: `hotels-serp:{country}:{locale}:{currency}`
- TTL: `PAGE_CACHE_TTL.POPULAR_ROUTES`

## 5. `hotelReviews`

Это блок `Отзывы об отелях`.

Источник:

- shared ETG SERP (тот же pipeline, что и для других блоков)
- коллекция `etg-reviews` для получения текстов отзывов по `hid`

Алгоритм:

1. Взять весь отсортированный enriched SERP (без ограничений по городам или количеству отелей).
2. Пройти по отелям в порядке сортировки (лучшие первыми).
3. Для каждого отеля найти документ в `etg-reviews` по `hid`.
4. Из документа взять один отзыв из массива `reviews` (первый непустой).
5. Отфильтровать по уникальности `hid` — не более одного отзыва на отель.
6. Ограничить итоговый список до `17` отзывов (или меньше, если столько не нашлось).
7. Вернуть для каждого:
   - `hid`
   - `hotelName` (из enriched SERP)
   - `author`
   - `rating`
   - `text`
   - `date`

Важно:

- источник отелей — SERP (без ограничений на города или отели)
- порядок обхода — отсортированный SERP (лучшие отели первыми)
- один отзыв на уникальный отель
- максимум 17 отзывов; если меньше — вернуть сколько есть
- использовать только `hid`
- не добавлять hotel `slug`

Кеш:

- shared SERP cache: `hotels-serp:{country}:{locale}:{currency}`
- TTL: `PAGE_CACHE_TTL.POPULAR_ROUTES`

## 6. `travelJournal`

Пока возвращается:

```ts
travelJournal: null
```

## Слои кеширования

### POPULAR ROUTES

- `hotels-discover-country:{country}:{origin}:{locale}:{currency}` — блок `discoverCountry`
- `hotels-serp:{country}:{locale}:{currency}` — shared ETG SERP pipeline (bestHotelDestinations, popularHotelsByCity, hotelReviews)

TTL:

- `PAGE_CACHE_TTL.POPULAR_ROUTES`

## Изменения в frontend

Файл:

- `frontend/src/routes/hotels/+page.server.ts`

Задачи frontend:

1. Читать:
   - `locals.userGeo.iataCode`
   - `locals.userGeo.country`
   - `locals.userPrefs.locale`
   - `locals.userPrefs.currency`
2. Делать запрос в CMS endpoint с параметрами:
   - `origin`
   - `country`
   - `locale`
   - `currency`
3. Не подменять отсутствие `origin` локальной fallback-логикой.
4. Вернуть результат в `+page.svelte`.

## Риски и edge cases

1. `origin` отсутствует.
   - вернуть `400`
2. `country` отсутствует.
   - вернуть `400`
3. Страна не существует в CMS.
   - вернуть `404`
4. Popular directions не дают городов текущей страны.
   - `discoverCountry.cities = []`
5. Массив `etgRegionId` пуст (ни у страны, ни у городов страны нет etgRegionId в `etg-regions`).
   - SERP-запрос невозможен → все три блока (`bestHotelDestinations`, `popularHotelsByCity`, `hotelReviews`) недоступны → вернуть явную ошибку
6. У отеля из SERP нет city match по `hotel.hotel.etgRegionId → city.etgRegionId`.
   - исключить такой отель из всех блоков
7. После обработки `popularHotelsByCity` пуст.
   - вернуть явную ошибку для frontend, чтобы можно было показать состояние `отели не найдены`
8. ETG SERP вернул пустой список отелей.
   - все три блока (`bestHotelDestinations`, `popularHotelsByCity`, `hotelReviews`) пусты / явная ошибка
9. В `etg-reviews` могут быть пустые массивы `reviews`.
   - фильтровать безопасно

## Тестовое покрытие

Файл: `cms/tests/int/hotels-page.int.spec.ts`

Ключевые сценарии:

1. `400` при отсутствии `origin`
2. `400` при отсутствии `country`
3. `404` если страна не найдена
4. `discoverCountry` возвращает только popular cities текущей страны
5. `discoverCountry` не содержит аэропорты и не возвращает полный список всех городов страны
6. Shared SERP pipeline собирает `etgRegionId[]`: сначала через `country → etg-regions`, затем fallback через `city.iataCode → etg-regions`
7. Shared SERP pipeline выполняет один country-wide ETG search по массиву `region_id`
8. Shared SERP pipeline фильтрует отели без рейтинга и без city match
9. Shared SERP pipeline сортирует отели: `averageRating desc`, `reviewCount desc`, `hid asc`
10. `bestHotelDestinations` строится из shared SERP: уникальные страны и города из отсортированных отелей
11. `popularHotelsByCity` группирует отели shared SERP по resolved city
12. `popularHotelsByCity` ограничивает выдачу первыми 10 городами (по порядку лучших отелей)
13. `popularHotelsByCity` включает все отели найденного города (не обрезая внутри города)
14. `hotelReviews` берёт ВСЕ отели shared SERP (без лимита по городам/количеству)
15. `hotelReviews` дедуплицирует по `hid` и ограничивает 17 отзывами
16. endpoint возвращает явную ошибку, если после обработки нет ни одного города с отелями
17. Happy path возвращает все блоки и `travelJournal: null`

## Проверка реализации

1. Запрос без `origin` возвращает `400`.
2. Запрос с валидными `origin`, `country`, `locale`, `currency` возвращает все блоки.
3. `discoverCountry` строится из popular directions, а не из полного списка городов страны.
4. `bestHotelDestinations` строится из shared ETG SERP, а не из popular directions.
5. Shared SERP pipeline выполняет один ETG search по массиву `etgRegionId` (country → etg-regions, fallback city iataCode).
6. Shared SERP pipeline отдает только rated hotels с city match в порядке `averageRating desc`, `reviewCount desc`, `hid asc`.
7. `popularHotelsByCity` ограничен первыми 10 городами (по порядку лучших отелей после сортировки).
8. `hotelReviews` использует все отели SERP (без лимита по городам), дедуплицирует по `hid`, возвращает не более 17.
9. Чипы городов формируются из фактических city groups (не более 10).
10. Если hotel groups пусты, endpoint возвращает явную ошибку для frontend.
11. Во всех отелях используется только `hid`.
12. В response нет hotel `slug`.
13. Ключи кеша и TTL соответствуют новому контракту (`hotels-serp:{country}:{locale}:{currency}`).
