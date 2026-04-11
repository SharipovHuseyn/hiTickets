# Phase 2: Payload Collections Schema

**Status:** NOT STARTED
**Estimated:** 1 day
**Depends on:** Nothing (can run parallel to Phase 1)

---

## Goal

CMS has EtgHotels, EtgReviews, EtgPoi collections + расширенные Cities/Countries для отелей.

---

## Context

### Architecture Decision: Единые сущности для Cities/Countries

В системе уже есть коллекции `Cities` и `Countries`, используемые Travelpayouts API и frontend flights routes. ETG regions dump содержит свои города/страны (type: "City", "Country"), но создавать отдельные `EtgRegions`/`EtgCountries` коллекции **НЕ нужно**.

**Принцип:** Расширить существующие сущности, а не плодить дубликаты.

### Текущие поля Cities (для flights)

| Field | Type | Description |
|-------|------|-------------|
| `iataCode` | text | IATA код города (MOW, HKT, JFK) |
| `countryCode` | text | ISO код страны (RU, TH, US) |
| `coordinates.lat/lon` | number | Координаты |
| `timeZone` | text | Часовой пояс |
| `cases` | group | Падежи (русский) |
| `statistics` | group | Статистика рейсов |
| `airports` | relationship | Связь с аэропортами |

### Текущие поля Countries (для flights)

| Field | Type | Description |
|-------|------|-------------|
| `isoCode` | text | ISO 3166-1 alpha-2 код (RU, US) |
| `geography.region/subregion` | text | Регион мира |
| `statistics` | group | Статистика рейсов |
| `cities` | relationship | Связь с городами |
| `airports` | relationship | Связь с аэропортами |

### Поля ETG regions (нужны для hotels)

| Field | Type | Description |
|-------|------|-------------|
| `id` | number | ETG region ID (554, 2011) |
| `iata` | text | Совпадает с нашим iataCode |
| `country_code` | text | Совпадает с нашим isoCode/countryCode |
| `center.latitude/longitude` | number | Координаты |
| `hids[]` | array | Список hotel IDs в регионе |

### Решение

Добавить в Cities/Countries группу `hotels`:
- `etgRegionId` — ETG region ID для маппинга отелей
- `etgHotelCount` — количество отелей (для отображения)

### ETG Content Compliance (обязательно)

- Internal content из ETG (фото, описания и др.) **нельзя индексировать**.
- `description_struct` можно хранить и показывать в UI, но **нельзя использовать для внутреннего поиска и SEO**.
- `metapolicy_struct` нужно хранить и отображать пользователю.

---

## Requirements

| ID | Description |
|----|-------------|
| SCHEMA-01 | EtgHotels collection |
| SCHEMA-02 | hotels.etgRegionId on Cities |
| SCHEMA-03 | hotels.etgRegionId on Countries |
| SCHEMA-04 | ETG content indexing compliance |
| SCHEMA-05 | EtgReviews collection |
| SCHEMA-06 | EtgPoi collection |
| TEST-01 | Unit/integration tests for schema contract and compliance |

---

## Success Criteria

1. `EtgHotels` collection exists with all ETG contract fields
2. `EtgReviews` collection exists for hotel reviews (hid, reviews array, lastUpdated)
3. `EtgPoi` collection exists for points of interest (hid, pois array, lastUpdated)
4. `Cities` collection extended with `hotels` group containing `etgRegionId`, `etgHotelCount`
5. `Countries` collection extended with `hotels` group containing `etgRegionId`, `etgHotelCount`
6. `pnpm generate:types` produces updated `payload-types.ts`
7. All collections visible in Payload Admin UI
8. Admin group "Отели" for EtgHotels, EtgReviews, EtgPoi; Cities/Countries stay in "Авиабилеты"
9. Internal ETG content is stored without search indexing and is not used for SEO
10. Reviews not indexed per ETG compliance (no SEO, no internal search)
11. Unit tests cover schema invariants and compliance flags; integration smoke validates collection registration
12. Regression policy enforced: no schema change without meaningful tests proving non-breaking behavior

---

## EtgHotels Collection Schema

Based on ETG hotel dump structure:

| Field | Type | Required | Indexed | Description |
|-------|------|----------|---------|-------------|
| `hid` | number | yes | unique | ETG hotel ID |
| `name` | text (localized) | yes | - | Hotel name (Payload locales) |
| `address` | text (localized) | no | - | Full address |
| `latitude` | number | no | - | Geo latitude |
| `longitude` | number | no | - | Geo longitude |
| `kind` | text | no | - | Hotel type (hotel, hostel, apartment) |
| `starRating` | number | no | yes | Star rating (0-5) |
| `checkInTime` | text | no | - | Check-in time (HH:MM) |
| `checkOutTime` | text | no | - | Check-out time (HH:MM) |
| `amenityGroups` | json | no | - | Amenities by category |
| `imagesExt` | json | no | - | Photo URLs with sizes |
| `metapolicyStruct` | json | no | - | Cancellation policies |
| `etgRegionId` | number | no | yes | ETG region ID |
| `roomGroups` | blocks | no | - | Room types (`rg_ext`, images_ext, room amenities) |
| `isClosed` | checkbox | no | yes | Hotel closed/deleted |
| `lastUpdated` | date | no | - | Last ETG update |

---

## EtgReviews Collection Schema

Based on ETG reviews dump structure:

| Field | Type | Required | Indexed | Description |
|-------|------|----------|---------|-------------|
| `hid` | number | yes | unique | ETG hotel ID (links to EtgHotels) |
| `reviews` | json | no | - | Array of review objects (author, text, rating, dates) |
| `reviewCount` | number | no | - | Total number of reviews |
| `averageRating` | number | no | yes | Average review rating |
| `lastUpdated` | date | no | - | Last ETG update |

> ⚠️ **ETG Compliance:** TripAdvisor reviews cannot be shared. Reviews cannot be indexed (no SEO, no internal search).

---

## EtgPoi Collection Schema

Based on ETG POI dump structure:

| Field | Type | Required | Indexed | Description |
|-------|------|----------|---------|-------------|
| `hid` | number | yes | unique | ETG hotel ID (links to EtgHotels) |
| `pois` | json | no | - | Array of POI objects (`poi_name`, `poi_name_en`, `poi_type`, `poi_subtype`, `distance`) |
| `lastUpdated` | date | no | - | Last ETG update |

> ⚠️ **ETG Compliance:** POI content cannot be indexed.

---

## Deliverables

| File | Description |
|------|-------------|
| `cms/src/collections/EtgHotels/config.ts` | EtgHotels collection config |
| `cms/src/blocks/EtgRoomGroup.ts` | Room group block type |
| `cms/src/collections/EtgReviews/config.ts` | EtgReviews collection config |
| `cms/src/collections/EtgPoi/config.ts` | EtgPoi collection config |
| `cms/src/collections/Cities/config.ts` | Updated with hotels group |
| `cms/src/collections/Countries/config.ts` | Updated with hotels group |
| `cms/src/payload-types.ts` | Regenerated types |

---

## Dependencies

None — this phase can run in parallel with Phase 1.

---

## Execution Workflow (Mandatory)

- Base branch for this phase: `development`.
- Create a dedicated branch from `development`: `phase-02-payload-collections`.
- Switch to that branch and do all phase work there.
- After completing the full phase, make a phase commit.
- Merge the phase branch back into `development`.

```bash
git checkout development
git pull
git checkout -b phase-02-payload-collections
# phase work
git add <files>
git commit -m "phase 02: payload collections"
git checkout development
git merge --no-ff phase-02-payload-collections
```

---

## Related

- [Tasks: Phase 2](./phase-02-tasks.md)
- [Phase 1: ETG Core Setup](./phase-01-etg-core-setup.md)
