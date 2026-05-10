import re, sys

path = '/home/asafeeson/development/ramis/docs/hotels/HOTELS_PAGE_ENDPOINT_PLAN.md'
with open(path, 'r') as f:
    content = f.read()

results = []

# ── 1. Shared pipeline note in section 4 source ───────────────────────────────
old1 = (
    "## 4. `popularHotelsByCity`\n\n"
    "Это блок `Популярные отели в <страна>`.\n\n"
    "Источник:\n\n"
    "- `country.etgRegionId`\n"
    "- ETG `searchByRegion`\n"
    "- `HotelEnricher`\n"
    "- CMS `cities` текущей страны\n\n"
    "Алгоритм:\n\n"
    "1. Собрать массив `etgRegionId` для текущей страны через `etg-regions`.\n"
    "2. Если по стране массив пуст, попробовать собрать массив через `city.iataCode` и `etg-regions`.\n"
    "3. Если массив все еще пуст, вернуть явную ошибку или пустой результат по существующему error contract.\n"
    "4. Построить дефолтные даты:\n"
    "   - `checkin = завтра`\n"
    "   - `checkout = завтра + 2 ночи`\n"
    "5. Один раз вызвать `hotelProvider.searchByRegion(...)` с `region_id` массивом.\n"
    "6. Обогатить весь country-wide SERP через `HotelEnricher`.\n"
    "7. Для каждого enriched hotel определить город по `hotel.hotel.etgRegionId` через сопоставление с CMS `cities.etgRegionId`.\n"
    "8. Исключить отели:\n"
    "    - без `reviews.averageRating`\n"
    "    - без city match\n"
    "9. Отсортировать весь country-wide список:\n"
    "    - `reviews.averageRating` по убыванию\n"
    "    - при равном рейтинге `reviews.reviewCount` по убыванию\n"
    "    - при полном равенстве `hid` по возрастанию\n"
    "10. Ограничить выборку после фильтрации и сортировки: не более `50` отелей на всю страну.\n"
    "11. Сгруппировать top-50 отели в `city -> hotels` согласно существующему контракту ответа.\n"
    "12. Не включать города, в которых после top-50 grouping не осталось отелей.\n"
    "13. Если после обработки не осталось ни одного города с отелями, endpoint должен вернуть явную ошибку, чтобы frontend мог показать состояние `отели не найдены`.\n"
    "14. Чипы городов на frontend должны строиться из фактических `popularHotelsByCity`, полученных после grouping.\n\n"
    "Важно:\n\n"
    "- делать один country-wide search по массиву `region_id`, собранному через `etg-regions`\n"
    "- если country lookup не дал `etgRegionId`, пробовать city `iataCode` fallback\n"
    "- city groups должны строиться по схеме `hotel-get-city`, а не `city-get-hotel`\n"
    "- UI-чипы и карточки должны опираться на один и тот же набор фактически получившихся city groups\n"
    "- отели без рейтинга не должны попадать в ответ\n"
    "- лимит `50` применяется только после country-wide фильтрации и сортировки и до группировки\n"
    "- `discoverCountry` не является source of truth для `popularHotelsByCity`\n\n"
    "Параметры запроса в ETG:\n\n"
    "```ts\n"
    "{\n"
    "  region_id: country.etgRegionId,\n"
    "  checkin,\n"
    "  checkout,\n"
    "  currency,\n"
    "  language: locale,\n"
    "  residency: country.toLowerCase(),\n"
    "  guests: [{ adults: 2, children: [] }]\n"
    "}\n"
    "```\n\n"
    "Маппинг полей:\n\n"
    "- `hid` -> `hid`\n"
    "- `hotel.name` -> `hotel_info.name`\n"
    "- `hotel.starRating` -> `hotel_info.starRating`\n"
    "- `hotel.amenities` -> `hotel_info.amenities`\n"
    "- `reviews.averageRating` -> `reviews.averageRating`\n"
    "- `reviews.reviewCount` -> `reviews.reviewCount`\n"
    "- `rate.price` + `rate.currency` -> `pricePerNight`\n\n"
    "Для `reviewTitle` нужен helper маппинга:\n\n"
    "```ts\n"
    'if avg >= 9 -> "Превосходно"\n'
    'if avg >= 8 -> "Очень хорошо"\n'
    'if avg >= 7 -> "Хорошо"\n'
    'if avg >= 6 -> "Неплохо"\n'
    'else -> "Удовлетворительно"\n'
    "```\n\n"
    "Кеш:\n\n"
    "- ключ: `hotels-popular:{country}:{origin}:{locale}:{currency}`\n"
    "- TTL: `PAGE_CACHE_TTL.POPULAR_ROUTES`"
)
new1 = (
    "## 4. `popularHotelsByCity`\n\n"
    "Это блок `Популярные отели в <страна>`.\n\n"
    "Источник:\n\n"
    "- shared ETG SERP (тот же pipeline, что и для `bestHotelDestinations`)\n\n"
    "Алгоритм:\n\n"
    "1. Взять отсортированный enriched SERP (готовый из shared pipeline).\n"
    "2. Сгруппировать отели по resolved city в порядке их появления в отсортированном списке.\n"
    "3. Ограничить выборку первыми `10` городами (по порядку появления лучших отелей).\n"
    "4. Для каждого из 10 городов включить все его отели из SERP.\n"
    "5. Не включать города без отелей.\n"
    "6. Если после обработки нет ни одного города с отелями, endpoint должен вернуть явную ошибку.\n"
    "7. Чипы городов на frontend строятся из фактических `popularHotelsByCity` после grouping.\n\n"
    "Важно:\n\n"
    "- city groups строятся по схеме `hotel-get-city`, а не `city-get-hotel`\n"
    "- лимит `10 городов` применяется после сортировки отелей: берутся города, чьи лучшие отели встречаются первыми\n"
    "- в выборку попадают только лучшие отели (отсортированные по рейтингу)\n"
    "- UI-чипы и карточки опираются на один и тот же набор фактически получившихся city groups\n"
    "- отели без рейтинга не попадают в ответ\n"
    "- `discoverCountry` не является source of truth для `popularHotelsByCity`\n\n"
    "Параметры запроса в ETG (shared pipeline):\n\n"
    "```ts\n"
    "{\n"
    "  region_id: etgRegionIds,  // массив, собранный через etg-regions\n"
    "  checkin,\n"
    "  checkout,\n"
    "  currency,\n"
    "  language: locale,\n"
    "  residency: country.toLowerCase(),\n"
    "  guests: [{ adults: 2, children: [] }]\n"
    "}\n"
    "```\n\n"
    "Маппинг полей:\n\n"
    "- `hid` -> `hid`\n"
    "- `hotel.name` -> `hotel_info.name`\n"
    "- `hotel.starRating` -> `hotel_info.starRating`\n"
    "- `hotel.amenities` -> `hotel_info.amenities`\n"
    "- `reviews.averageRating` -> `reviews.averageRating`\n"
    "- `reviews.reviewCount` -> `reviews.reviewCount`\n"
    "- `rate.price` + `rate.currency` -> `pricePerNight`\n\n"
    "Для `reviewTitle` нужен helper маппинга:\n\n"
    "```ts\n"
    'if avg >= 9 -> "Превосходно"\n'
    'if avg >= 8 -> "Очень хорошо"\n'
    'if avg >= 7 -> "Хорошо"\n'
    'if avg >= 6 -> "Неплохо"\n'
    'else -> "Удовлетворительно"\n'
    "```\n\n"
    "Кеш:\n\n"
    "- shared SERP cache: `hotels-serp:{country}:{locale}:{currency}`\n"
    "- TTL: `PAGE_CACHE_TTL.POPULAR_ROUTES`"
)

old2 = (
    "## 5. `hotelReviews`\n\n"
    "Это блок `Отзывы об отелях`.\n\n"
    "Источник:\n\n"
    "- коллекция `etg-reviews`\n"
    "- коллекция `etg-hotels`\n\n"
    "Алгоритм:\n\n"
    "1. Найти top review documents в `etg-reviews`.\n"
    "2. Из каждого документа взять один отзыв из массива `reviews`.\n"
    "3. По `hid` подтянуть название отеля из `etg-hotels`.\n"
    "4. Вернуть:\n"
    "   - `hid`\n"
    "   - `hotelName`\n"
    "   - `author`\n"
    "   - `rating`\n"
    "   - `text`\n"
    "   - `date`\n\n"
    "Важно:\n\n"
    "- использовать только `hid`\n"
    "- не добавлять hotel `slug`\n\n"
    "Кеш:\n\n"
    "- ключ: `hotels-reviews:{country}:{locale}`\n"
    "- TTL: `PAGE_CACHE_TTL.FACTS`"
)
new2 = (
    "## 5. `hotelReviews`\n\n"
    "Это блок `Отзывы об отелях`.\n\n"
    "Источник:\n\n"
    "- shared ETG SERP (тот же pipeline, что и для других блоков)\n"
    "- коллекция `etg-reviews` для получения текстов отзывов по `hid`\n\n"
    "Алгоритм:\n\n"
    "1. Взять весь отсортированный enriched SERP (без ограничений по городам или количеству отелей).\n"
    "2. Пройти по отелям в порядке сортировки (лучшие первыми).\n"
    "3. Для каждого отеля найти документ в `etg-reviews` по `hid`.\n"
    "4. Из документа взять один отзыв из массива `reviews` (первый непустой).\n"
    "5. Отфильтровать по уникальности `hid` — не более одного отзыва на отель.\n"
    "6. Ограничить итоговый список до `17` отзывов (или меньше, если столько не нашлось).\n"
    "7. Вернуть для каждого:\n"
    "   - `hid`\n"
    "   - `hotelName` (из enriched SERP)\n"
    "   - `author`\n"
    "   - `rating`\n"
    "   - `text`\n"
    "   - `date`\n\n"
    "Важно:\n\n"
    "- источник отелей — SERP (без ограничений на города или отели)\n"
    "- порядок обхода — отсортированный SERP (лучшие отели первыми)\n"
    "- один отзыв на уникальный отель\n"
    "- максимум 17 отзывов; если меньше — вернуть сколько есть\n"
    "- использовать только `hid`\n"
    "- не добавлять hotel `slug`\n\n"
    "Кеш:\n\n"
    "- shared SERP cache: `hotels-serp:{country}:{locale}:{currency}`\n"
    "- TTL: `PAGE_CACHE_TTL.POPULAR_ROUTES`"
)

if old1 in content:
    content = content.replace(old1, new1, 1)
    results.append("OK popularHotelsByCity")
else:
    results.append("NOT FOUND popularHotelsByCity")

if old2 in content:
    content = content.replace(old2, new2, 1)
    results.append("OK hotelReviews")
else:
    results.append("NOT FOUND hotelReviews")

with open(path, 'w') as f:
    f.write(content)

print('\n'.join(results))
