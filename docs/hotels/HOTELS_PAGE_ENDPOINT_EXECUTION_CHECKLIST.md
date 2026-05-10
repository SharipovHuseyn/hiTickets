# Execution Checklist: `GET /api/v1/hotels/page`

> **TDD-правило**: каждая фаза начинается с одного failing теста (RED), затем минимальная реализация делает его зеленым (GREEN). Двигаться только вертикальными срезами.
>
> Файл тестов: `cms/tests/int/hotels-page.int.spec.ts`
> Паттерн: `vi.mock('payload', ...)` + `vi.mock('@payload-config', ...)` + `vi.mock` внешних провайдеров, затем `GET(req)` напрямую.

---

## Фаза 1. Подготовка frontend запроса

### Цель

Сделать так, чтобы frontend всегда передавал в CMS обязательные параметры: `origin`, `country`, `locale`, `currency`.

### Шаги

1. Обновить `frontend/src/routes/hotels/+page.server.ts`.
2. Читать из `locals`:
   - `userGeo.iataCode`
   - `userGeo.country`
   - `userPrefs.locale`
   - `userPrefs.currency`
3. Формировать запрос в `/api/v1/hotels/page`.
4. Передавать query params:
   - `origin`
   - `country`
   - `locale`
   - `currency`
5. Сохранять безопасную обработку ошибок ответа.

### Критерии готовности

- frontend передает `origin` и `country` явно
- frontend использует `locals.userPrefs`
- ответ endpoint доступен странице `/hotels`

---

## Фаза 2. Валидация endpoint

### RED

```ts
it('returns 400 when origin is missing', async () => {
  const { GET } = await import('@/app/api/v1/hotels/page/route')
  const req = makeRequest('http://localhost/api/v1/hotels/page?country=RU&locale=ru&currency=RUB')
  const res = await GET(req)
  expect(res.status).toBe(400)
})

it('returns 400 when country is missing', async () => {
  const { GET } = await import('@/app/api/v1/hotels/page/route')
  const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&locale=ru&currency=RUB')
  const res = await GET(req)
  expect(res.status).toBe(400)
})
```

### GREEN

1. Убедиться, что `origin` обязателен.
2. Валидировать `country` отдельно.
3. Возвращать `400` через `pageErrorResponse(...)`.
4. Возвращать `404`, если страна не найдена.

### Критерии готовности

- endpoint больше не допускает `origin = undefined`
- ошибки 400/404 оформлены единообразно

---

## Фаза 3. Popular directions для discovery-блоков

### RED

```ts
it('loads popular directions once and uses them as the source of truth', async () => {
  const { GET } = await import('@/app/api/v1/hotels/page/route')
  const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
  const res = await GET(req)
  expect(res.status).toBe(200)
})
```

### GREEN

1. Добавить общий шаг получения popular directions по `origin`.
2. Использовать его как source of truth только для:
   - `discoverCountry`
   - `bestHotelDestinations`
3. Для этого можно вынести helper внутри route или рядом с ним.

### Критерии готовности

- directions не дублируются концептуально в discovery-блоках
- `popularHotelsByCity` не зависит от directions source

---

## Фаза 4. `pageGlobalData`

### RED

```ts
it('returns pageGlobalData on happy path', async () => {
  const { GET } = await import('@/app/api/v1/hotels/page/route')
  const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
  const res = await GET(req)
  const body = await res.json()
  expect(body.data.pageGlobalData).toBeDefined()
})
```

### GREEN

1. Загружать global `hotels-page` через `findPageGlobal(...)`.
2. Возвращать его в `pageGlobalData`.

### Критерии готовности

- `pageGlobalData` доступен в ответе

---

## Фаза 5. `discoverCountry`

### RED

```ts
it('discoverCountry returns only popular cities for the current country', async () => {
  const { GET } = await import('@/app/api/v1/hotels/page/route')
  const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
  const res = await GET(req)
  const body = await res.json()
  expect(body.data.discoverCountry.isoCode).toBe('RU')
  expect(body.data.discoverCountry.cities.every((city: any) => city.iataCode !== 'CDG')).toBe(true)
})
```

### GREEN

1. Получить destination cities из popular directions.
2. Загрузить CMS `cities` по `iataCode`.
3. Отфильтровать только города текущей страны.
4. Вернуть только города, без аэропортов.
5. Добавить кеш:
   - `hotels-discover-country:{country}:{origin}:{locale}:{currency}`
   - `PAGE_CACHE_TTL.POPULAR_ROUTES`

### Критерии готовности

- блок не использует полный список городов страны
- блок не содержит аэропорты
- кеш персонализирован по `origin`

---

## Фаза 6. `bestHotelDestinations`

### RED

```ts
it('bestHotelDestinations returns countries with cities from popular directions', async () => {
  const { GET } = await import('@/app/api/v1/hotels/page/route')
  const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
  const res = await GET(req)
  const body = await res.json()
  expect(body.data.bestHotelDestinations.length).toBeGreaterThan(0)
})
```

### GREEN

1. На основе того же directions source определить страны.
2. Найти CMS `countries`.
3. Для каждой страны загрузить ее города.
4. Возвращать только страны и города.
5. Если upstream directions ломается, не замалчивать ошибку.

### Критерии готовности

- блок обязателен для страницы
- страны без CMS-документа пропускаются
- аэропорты не участвуют

---

## Фаза 7. `popularHotelsByCity`

### RED

```ts
it('popularHotelsByCity builds city groups from country-wide top-50 hotels', async () => {
  const { GET } = await import('@/app/api/v1/hotels/page/route')
  const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
  const res = await GET(req)
  const body = await res.json()
  expect(body.data.popularHotelsByCity.length).toBeGreaterThan(0)
})
```

### GREEN

1. Использовать `country.etgRegionId` как единственный вход для ETG search.
2. Делать один `hotelProvider.searchByRegion(...)` по стране.
3. Обогащать весь country-wide SERP через `HotelEnricher`.
4. Для каждого отеля резолвить город через `hotel.hotel.etgRegionId -> city.etgRegionId`.
5. Исключать отели без `reviews.averageRating` и без city match.
6. Сортировать весь список отелей до группировки:
   - `averageRating DESC`
   - `reviewCount DESC`
   - `hid ASC`
7. Ограничивать выборку `50` после фильтрации и сортировки, но до группировки.
8. Группировать итоговые отели в `city -> hotels` по существующему контракту.
9. Не возвращать city group, если в нем не осталось отелей.
10. Возвращать явную ошибку, если после обработки не осталось ни одного city group.
11. Добавить кеш:
    - `hotels-popular:{country}:{origin}:{locale}:{currency}`
    - `PAGE_CACHE_TTL.POPULAR_ROUTES`

### Schema cleanup

1. Удалить `countries.hotels` целиком — **ВЫПОЛНЕНО**.
2. Оставить только top-level `countries.etgRegionId` — **ВЫПОЛНЕНО**.
3. Удалить `cities.hotels` group целиком — **ВЫПОЛНЕНО**.
4. Оставить только top-level `cities.etgRegionId` (в ETG collapsible) — **ВЫПОЛНЕНО**.
5. Удалить runtime fallback через ETG dump — **ВЫПОЛНЕНО**.
6. Обновить seed/import scripts на запись только в `countries.etgRegionId` и `cities.etgRegionId` — **ВЫПОЛНЕНО**.

### Критерии готовности

- есть ровно один country-wide SERP по `country.etgRegionId`
- чипы городов и hotel groups синхронизированы
- чипы городов строятся из фактических city groups top-50 отелей
- unrated hotels исключены из ответа
- отели без city match исключены из ответа
- сортировка лучшего к худшему зафиксирована на backend
- лимит `50` применяется после ranking и до grouping
- если города с отелями отсутствуют, endpoint возвращает ошибку для frontend
- в отеле есть `hid`, нет `slug`

### Дополнительные RED/GREEN срезы для `popularHotelsByCity`

#### RED

```ts
it('popularHotelsByCity sorts hotels by averageRating descending', async () => {
  // ...
})
```

#### GREEN

1. Отсортировать весь country-wide enriched list по `averageRating DESC`.

#### RED

```ts
it('popularHotelsByCity uses reviewCount as tie-breaker for equal ratings', async () => {
  // ...
})
```

#### GREEN

1. Добавить secondary sort по `reviewCount DESC`.

#### RED

```ts
it('popularHotelsByCity uses hid as the final tie-breaker before grouping', async () => {
  // ...
})
```

#### GREEN

1. Добавить final sort по `hid ASC`.

#### RED

```ts
it('popularHotelsByCity excludes hotels without averageRating', async () => {
  // ...
})
```

#### GREEN

1. Фильтровать отели без рейтинга до сортировки.

#### RED

```ts
it('popularHotelsByCity excludes hotels that cannot be resolved to a city', async () => {
  // ...
})
```

#### GREEN

1. Исключать отели без city match до группировки.

#### RED

```ts
it('popularHotelsByCity limits country-wide results after filtering and sorting and before grouping', async () => {
  // ...
})
```

#### GREEN

1. Перенести ограничение `50` после filter/sort и до grouping.

#### RED

```ts
it('popularHotelsByCity city chips come only from grouped top-50 hotels', async () => {
  // ...
})
```

#### GREEN

1. Формировать city groups только из фактического top-50 списка.

#### RED

```ts
it('returns explicit error when no rated and mappable hotels remain for popular city groups', async () => {
  // ...
})
```

#### GREEN

1. Возвращать ошибку для frontend, если `popularHotelsByCity` пуст после полной обработки.

---

## Фаза 8. `hotelReviews`

### RED

```ts
it('hotelReviews returns hid-based reviews without hotelSlug', async () => {
  const { GET } = await import('@/app/api/v1/hotels/page/route')
  const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
  const res = await GET(req)
  const body = await res.json()
  expect(body.data.hotelReviews[0]).toHaveProperty('hid')
  expect(body.data.hotelReviews[0]).not.toHaveProperty('hotelSlug')
})
```

### GREEN

1. Загрузить `etg-reviews`.
2. Отфильтровать пустые `reviews`.
3. По `hid` подтянуть имена из `etg-hotels`.
4. Вернуть review block.

### Критерии готовности

- `hotelReviews` стабильно строится по `hid`

---

## Фаза 9. Финальная сборка ответа

### RED

```ts
it('happy path returns all blocks and travelJournal:null', async () => {
  const { GET } = await import('@/app/api/v1/hotels/page/route')
  const req = makeRequest('http://localhost/api/v1/hotels/page?origin=MOW&country=RU&locale=ru&currency=RUB')
  const res = await GET(req)
  const body = await res.json()
  expect(body.success).toBe(true)
  expect(body.data.travelJournal).toBeNull()
  expect(body.meta.origin).toBe('MOW')
})
```

### GREEN

1. Собрать `cacheStatus`.
2. Собрать `meta`.
3. Вернуть `travelJournal: null`.
4. Вернуть response через `pageSuccessResponse(...)`.

### Критерии готовности

- все вертикальные срезы проходят
- response стабилен для frontend
- `Cache-Control` header присутствует
