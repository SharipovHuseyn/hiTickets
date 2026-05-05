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
6. `discoverCountry` и `popularHotelsByCity` должны использовать один и тот же список популярных городов как source of truth.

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

### Поведение интеграций

- Для популярных flight directions уже есть логика на базе `aviasalesProvider.getCityDirections(...)`.
- Для countries-by-directions уже существует паттерн в `travelpayouts/country-cards`.
- Для поиска отелей уже есть `hotelProvider.searchByRegion(...)`.
- Для enrichment SERP результатов уже есть `HotelEnricher`.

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

## Общий source of truth для популярных городов

Для `discoverCountry` и `popularHotelsByCity` нельзя использовать полный список городов страны из CMS.

Нужен единый источник:

1. взять popular directions по `origin` через flights/travelpayouts логику
2. сопоставить destination IATA с CMS `cities`
3. оставить только города из текущей `country`
4. отсортировать по релевантности исходного directions source
5. использовать этот список как source of truth для двух блоков:
   - `discoverCountry.cities`
   - `popularHotelsByCity`

Аэропорты в этот виджет не входят.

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
- список городов должен совпадать с source of truth для `popularHotelsByCity`

Кеш:

- ключ: `hotels-discover-country:{country}:{origin}:{locale}:{currency}`
- TTL: `PAGE_CACHE_TTL.POPULAR_ROUTES`

## 3. `bestHotelDestinations`

Это блок `Откройте для себя лучшие отели`.

Источник:

- `origin`
- popular directions по пользователю
- `countries` и `cities` из CMS

Алгоритм:

1. Получить popular directions по `origin`.
2. Определить уникальные страны по destination cities.
3. Для каждой страны найти документ в `countries`.
4. Для каждой найденной страны загрузить ее города.
5. Вернуть массив стран с `cities[]`.

Важно:

- блок обязателен для страницы
- отсутствие `origin` считается ошибкой запроса
- внутри блока нужны только страны и города
- аэропорты не возвращаются

Кеш:

- ключ: `hotels-best-destinations:{origin}:{locale}:{currency}`
- TTL: `PAGE_CACHE_TTL.POPULAR_ROUTES`

## 4. `popularHotelsByCity`

Это блок `Популярные отели в <страна>`.

Источник:

- source of truth cities из `discoverCountry`
- ETG `searchByRegion`
- `HotelEnricher`

Алгоритм:

1. Взять popular cities для текущей страны из общего source of truth.
2. Отфильтровать города без `etgRegionId`.
3. Для каждого города построить дефолтные даты:
   - `checkin = завтра`
   - `checkout = завтра + 2 ночи`
4. Для каждого города вызвать `hotelProvider.searchByRegion(...)` с `region_id = city.etgRegionId`.
5. Обогатить результаты через `HotelEnricher`.
6. Исключить отели без `reviews.averageRating`.
7. Отсортировать оставшиеся отели внутри каждого города:
   - `reviews.averageRating` по убыванию
   - при равном рейтинге `reviews.reviewCount` по убыванию
   - при полном равенстве `hid` по возрастанию
8. Ограничить выборку после фильтрации и сортировки: не более `50` отелей на город.
9. Если после фильтрации у города не осталось отелей, не включать этот город в `popularHotelsByCity`.
10. Если после обработки не осталось ни одного города с отелями, endpoint должен вернуть явную ошибку, чтобы frontend мог показать состояние `отели не найдены`.
11. Вернуть группы уже по тем городам, которые были выбраны в source of truth.

Важно:

- не делать country-wide search с последующим сопоставлением `hotel.etgRegionId -> city.etgRegionId`
- city groups должны строиться по заранее выбранным popular cities
- UI-чипы и карточки должны опираться на один и тот же набор городов
- отели без рейтинга не должны попадать в ответ
- лимит `50` применяется только после фильтрации и сортировки

Параметры запроса в ETG:

```ts
{
  region_id: city.etgRegionId,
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

- ключ: `hotels-popular:{country}:{origin}:{locale}:{currency}`
- TTL: `PAGE_CACHE_TTL.POPULAR_ROUTES`

## 5. `hotelReviews`

Это блок `Отзывы об отелях`.

Источник:

- коллекция `etg-reviews`
- коллекция `etg-hotels`

Алгоритм:

1. Найти top review documents в `etg-reviews`.
2. Из каждого документа взять один отзыв из массива `reviews`.
3. По `hid` подтянуть название отеля из `etg-hotels`.
4. Вернуть:
   - `hid`
   - `hotelName`
   - `author`
   - `rating`
   - `text`
   - `date`

Важно:

- использовать только `hid`
- не добавлять hotel `slug`

Кеш:

- ключ: `hotels-reviews:{country}:{locale}`
- TTL: `PAGE_CACHE_TTL.FACTS`

## 6. `travelJournal`

Пока возвращается:

```ts
travelJournal: null
```

## Слои кеширования

### POPULAR ROUTES

- `hotels-discover-country:{country}:{origin}:{locale}:{currency}`
- `hotels-best-destinations:{origin}:{locale}:{currency}`
- `hotels-popular:{country}:{origin}:{locale}:{currency}`

TTL:

- `PAGE_CACHE_TTL.POPULAR_ROUTES`

### FACTS

- `hotels-reviews:{country}:{locale}`

TTL:

- `PAGE_CACHE_TTL.FACTS`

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
   - `popularHotelsByCity = []`
5. У popular city нет `etgRegionId`.
   - пропустить такой город в hotel search
6. У popular city есть `etgRegionId`, но после enrichment не осталось rated hotels.
   - не включать такой город в `popularHotelsByCity`
7. После обработки `popularHotelsByCity` пуст.
   - вернуть явную ошибку для frontend, чтобы можно было показать состояние `отели не найдены`
8. Upstream popular directions завершился ошибкой.
   - endpoint должен вернуть ошибку, потому что `bestHotelDestinations` обязательный блок
9. В `bestHotelDestinations` могут встретиться страны, которых нет в CMS.
   - пропускать их
10. В `etg-reviews` могут быть пустые массивы `reviews`.
   - фильтровать безопасно

## Тестовое покрытие

Файл: `cms/tests/int/hotels-page.int.spec.ts`

Ключевые сценарии:

1. `400` при отсутствии `origin`
2. `400` при отсутствии `country`
3. `404` если страна не найдена
4. `discoverCountry` возвращает только popular cities текущей страны
5. `discoverCountry` не содержит аэропорты и не возвращает полный список всех городов страны
6. `bestHotelDestinations` строится по popular directions и содержит страны с городами
7. `popularHotelsByCity` строится только по тем же popular cities
8. `popularHotelsByCity` не зависит от country-wide grouping по `hotel.etgRegionId`
9. `popularHotelsByCity` сортирует отели по рейтингу от лучших к худшим
10. `popularHotelsByCity` исключает отели без рейтинга
11. `popularHotelsByCity` применяет лимит `50` после фильтрации и сортировки
12. endpoint возвращает явную ошибку, если после обработки нет ни одного города с отелями
13. `hotelReviews` возвращает только `hid` и review fields
14. Happy path возвращает все блоки и `travelJournal: null`

## Проверка реализации

1. Запрос без `origin` возвращает `400`.
2. Запрос с валидными `origin`, `country`, `locale`, `currency` возвращает все блоки.
3. `discoverCountry` строится из popular directions, а не из полного списка городов страны.
4. `bestHotelDestinations` строится из того же directions source.
5. `popularHotelsByCity` использует тот же список городов, что и `discoverCountry`.
6. `popularHotelsByCity` отдает только rated hotels в порядке `rating desc`, `reviewCount desc`, `hid asc`.
7. Лимит `50` применяется после фильтрации и сортировки.
8. Если hotel groups пусты, endpoint возвращает явную ошибку для frontend.
9. Во всех отелях используется только `hid`.
10. В response нет hotel `slug`.
11. Ключи кеша и TTL соответствуют новому контракту.
