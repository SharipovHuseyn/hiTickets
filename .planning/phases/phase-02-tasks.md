# Phase 2 Tasks: Payload Collections Schema

**Phase:** [Phase 2: Payload Collections Schema](./phase-02-payload-collections.md)
**Status:** COMPLETED

---

## Tasks

## Testing Standards (Mandatory)

- Follow `.planning/codebase/TESTING.md` patterns (`cms/tests/unit`, `cms/tests/int`).
- Minimum: practical unit tests for collection schema invariants and ETG compliance flags.
- Preferred: integration smoke test that Payload boots with new collections and fields.
- Regression is not acceptable: schema work is done only when tests prove no breaking changes in existing collections.
- Do not add trivial tests; cover validation/compliance/indexing-critical behavior.

### Task 2.1: Create EtgHotels collection config
**Status:** ✅ COMPLETED

**Description:**
Создать Payload collection для хранения статических данных отелей из ETG dump.

**File:** `cms/src/collections/EtgHotels/config.ts`

**Implementation:**

```typescript
import type { CollectionConfig } from 'payload'

export const EtgHotels: CollectionConfig = {
  slug: 'etg-hotels',
  admin: {
    description: 'Отели ETG (статические данные из dump)',
    useAsTitle: 'name',
    group: 'Отели',
    defaultColumns: ['hid', 'name', 'starRating', 'isClosed'],
  },
  access: {
    read: () => true,
  },
  fields: [
    // Core identifiers
    {
      name: 'hid',
      type: 'number',
      required: true,
      unique: true,
      index: true,
      label: 'ETG Hotel ID',
      admin: {
        description: 'Уникальный ID отеля в системе ETG',
      },
    },
    {
      name: 'name',
      type: 'text',
      required: true,
      localized: true,
      label: 'Название отеля',
    },
    // ... остальные поля согласно phase-02-payload-collections.md
  ],
}
```

**Acceptance Criteria:**
- [ ] Collection slug: `etg-hotels`
- [ ] Admin group: "Отели"
- [ ] All fields from EtgHotels Schema table implemented
- [ ] `hid` field is unique and indexed
- [ ] `name` field is localized using Payload-configured locales (no hardcoded locale union)
- [ ] `starRating` and `isClosed` indexed for queries
- [ ] JSON fields for complex data: `amenityGroups`, `imagesExt`, `metapolicyStruct`
- [ ] Internal ETG content fields are not used for internal search/SEO indexing

---

### Task 2.2: Create EtgRoomGroup block type
**Status:** ✅ COMPLETED

**Description:**
Block type для room groups внутри EtgHotels.

**File:** `cms/src/blocks/EtgRoomGroup.ts`

**Structure:**

```typescript
{
  slug: 'etg-room-group',
  fields: [
    { name: 'roomGroupId', type: 'number' },
    { name: 'name', type: 'text', localized: true },
    { name: 'imagesExt', type: 'json' },  // array of image URLs/sizes
    { name: 'amenities', type: 'json' }, // array of amenity codes
    { name: 'rgExt', type: 'json' },      // ETG preferred room-group structure
  ]
}
```

**Acceptance Criteria:**
- [ ] Block type created and exported
- [ ] Used in EtgHotels `roomGroups` field
- [ ] Localized name field

---

### Task 2.3: Add hotels group to Cities collection
**Status:** ✅ COMPLETED

**Description:**
Расширить Cities collection группой полей для отелей.

**File:** `cms/src/collections/Cities/config.ts`

**Changes:**

```typescript
// Add after existing fields
{
  name: 'hotels',
  type: 'group',
  label: 'Отели',
  admin: {
    description: 'Данные для интеграции с ETG Hotels',
  },
  fields: [
    {
      name: 'etgRegionId',
      type: 'number',
      index: true,
      label: 'ETG Region ID',
      admin: {
        description: 'ID региона в системе ETG для поиска отелей',
      },
    },
    {
      name: 'etgHotelCount',
      type: 'number',
      label: 'Количество отелей',
      admin: {
        description: 'Число отелей в городе (обновляется при импорте)',
        readOnly: true,
      },
    },
  ],
},
```

**Acceptance Criteria:**
- [ ] `hotels` group added to Cities
- [ ] `etgRegionId` field with index
- [ ] `etgHotelCount` field (readOnly)
- [ ] Existing flights fields unchanged
- [ ] Collection stays in "Авиабилеты" admin group

---

### Task 2.4: Add hotels group to Countries collection
**Status:** ✅ COMPLETED

**Description:**
Расширить Countries collection группой полей для отелей.

**File:** `cms/src/collections/Countries/config.ts`

**Changes:**

```typescript
// Add after existing fields
{
  name: 'hotels',
  type: 'group',
  label: 'Отели',
  admin: {
    description: 'Данные для интеграции с ETG Hotels',
  },
  fields: [
    {
      name: 'etgRegionId',
      type: 'number',
      index: true,
      label: 'ETG Region ID',
      admin: {
        description: 'ID региона-страны в системе ETG',
      },
    },
    {
      name: 'etgHotelCount',
      type: 'number',
      label: 'Количество отелей',
      admin: {
        description: 'Число отелей в стране (обновляется при импорте)',
        readOnly: true,
      },
    },
  ],
},
```

**Acceptance Criteria:**
- [ ] `hotels` group added to Countries
- [ ] `etgRegionId` field with index
- [ ] `etgHotelCount` field (readOnly)
- [ ] Existing flights fields unchanged
- [ ] Collection stays in "Авиабилеты" admin group

---

### Task 2.5: Create MongoDB indexes
**Status:** ✅ COMPLETED

**Description:**
Убедиться что индексы созданы для часто запрашиваемых полей.

**Indexes to verify:**

| Collection | Field | Type |
|------------|-------|------|
| etg-hotels | hid | unique |
| etg-hotels | etgRegionId | regular |
| etg-hotels | starRating | regular |
| etg-hotels | isClosed | regular |
| cities | hotels.etgRegionId | regular |
| countries | hotels.etgRegionId | regular |

**Acceptance Criteria:**
- [ ] All indexes created via Payload `index: true`
- [ ] Verified in MongoDB shell/compass after collection creation

---

### Task 2.6: Generate types
**Status:** ✅ COMPLETED

**Description:**
Перегенерировать TypeScript типы после изменения схем.

**Command:**
```bash
cd cms && pnpm generate:types
```

**Acceptance Criteria:**
- [ ] `payload-types.ts` contains `EtgHotel` type
- [ ] `City` type includes `hotels?: { etgRegionId?: number; etgHotelCount?: number }`
- [ ] `Country` type includes `hotels?: { etgRegionId?: number; etgHotelCount?: number }`
- [ ] No TypeScript errors

---

### Task 2.7: Sync types to frontend
**Status:** ✅ COMPLETED

**Description:**
Скопировать обновлённые типы во frontend.

**Command:**
```bash
cd frontend && pnpm sync-cms-types
```

**Acceptance Criteria:**
- [ ] `frontend/src/lib/server/cms/payload-types.ts` updated
- [ ] `pnpm check` passes in frontend

---

### Task 2.8: Create EtgReviews collection config
**Status:** ✅ COMPLETED

**Description:**
Payload collection для хранения отзывов об отелях из ETG reviews dump.

**File:** `cms/src/collections/EtgReviews/config.ts`

**Implementation:**
```typescript
import type { CollectionConfig } from 'payload'

export const EtgReviews: CollectionConfig = {
  slug: 'etg-reviews',
  admin: {
    description: 'Отзывы об отелях ETG (из reviews dump)',
    group: 'Отели',
    defaultColumns: ['hid', 'reviewCount', 'averageRating'],
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'hid',
      type: 'number',
      required: true,
      unique: true,
      index: true,
      label: 'ETG Hotel ID',
    },
    {
      name: 'reviews',
      type: 'json',
      label: 'Отзывы',
      admin: { description: 'Массив отзывов (author, text, rating, dates)' },
    },
    {
      name: 'reviewCount',
      type: 'number',
      label: 'Количество отзывов',
    },
    {
      name: 'averageRating',
      type: 'number',
      index: true,
      label: 'Средний рейтинг',
    },
    {
      name: 'lastUpdated',
      type: 'date',
      label: 'Последнее обновление',
    },
  ],
}
```

**Acceptance Criteria:**
- [ ] Collection slug: `etg-reviews`
- [ ] Admin group: "Отели"
- [ ] `hid` field is unique and indexed
- [ ] `reviews` JSON field stores array of review objects
- [ ] `averageRating` indexed for sorting
- [ ] TripAdvisor reviews excluded at import level (not stored)
- [ ] Content not used for internal search/SEO indexing

---

### Task 2.9: Create EtgPoi collection config
**Status:** ✅ COMPLETED

**Description:**
Payload collection для хранения точек интереса (POI) рядом с отелями из ETG POI dump.

**File:** `cms/src/collections/EtgPoi/config.ts`

**Implementation:**
```typescript
import type { CollectionConfig } from 'payload'

export const EtgPoi: CollectionConfig = {
  slug: 'etg-poi',
  admin: {
    description: 'Точки интереса рядом с отелями (из ETG POI dump)',
    group: 'Отели',
    defaultColumns: ['hid'],
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'hid',
      type: 'number',
      required: true,
      unique: true,
      index: true,
      label: 'ETG Hotel ID',
    },
    {
      name: 'pois',
      type: 'json',
      label: 'Точки интереса',
      admin: {
        description: 'Массив POI (poi_name, poi_name_en, poi_type, poi_subtype, distance)',
      },
    },
    {
      name: 'lastUpdated',
      type: 'date',
      label: 'Последнее обновление',
    },
  ],
}
```

**Acceptance Criteria:**
- [ ] Collection slug: `etg-poi`
- [ ] Admin group: "Отели"
- [ ] `hid` field is unique and indexed
- [ ] `pois` JSON field stores array of POI objects
- [ ] Content not used for SEO indexing

---

### Task 2.10: Add schema unit tests
**Status:** ✅ COMPLETED

**Description:**
Покрыть тестами критичные инварианты новых коллекций и расширений Cities/Countries.

**Files:**
- `cms/tests/unit/etg/collections.spec.ts`

**Acceptance Criteria:**
- [ ] Проверяются ключевые поля/индексы (`hid`, `hotels.etgRegionId`, compliance-related поля)
- [ ] Проверяется, что существующие flight-поля не ломаются после расширения схем
- [ ] Тесты не дублируют очевидное поведение TypeScript/JS

---

### Task 2.11: Add integration smoke test for Payload schema
**Status:** ✅ COMPLETED

**Description:**
Проверить, что Payload инициализируется с новыми коллекциями/группами и базовые CRUD-операции работают.

**Files:**
- `cms/tests/int/etg/schema.int.spec.ts`

**Acceptance Criteria:**
- [ ] Инициализация Payload проходит с EtgHotels/EtgReviews/EtgPoi
- [ ] Базовый create/find для `etg-hotels` проходит
- [ ] Регресс-проверка: текущие интеграционные тесты CMS не деградируют

---

## Summary

| Task | Status | File(s) |
|------|--------|---------|
| 2.1 | ✅ | `cms/src/collections/EtgHotels/config.ts` |
| 2.2 | ✅ | `cms/src/blocks/EtgRoomGroup.ts` |
| 2.3 | ✅ | `cms/src/collections/Cities/config.ts` |
| 2.4 | ✅ | `cms/src/collections/Countries/config.ts` |
| 2.5 | ✅ | MongoDB indexes |
| 2.6 | ✅ | `cms/src/payload-types.ts` |
| 2.7 | ✅ | `frontend/src/lib/server/cms/payload-types.ts` |
| 2.8 | ✅ | `cms/src/collections/EtgReviews/config.ts` |
| 2.9 | ✅ | `cms/src/collections/EtgPoi/config.ts` |
| 2.10 | ✅ | `cms/tests/unit/etg/collections.spec.ts` |
| 2.11 | ✅ | `cms/tests/int/etg/schema.int.spec.ts` |

**Phase 2 Progress:** 11/11 tasks
