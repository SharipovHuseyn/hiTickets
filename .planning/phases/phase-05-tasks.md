# Phase 5 Tasks: Full Hotel Dump Import + Reviews + POI

**Phase:** [Phase 5: Full Hotel Dump Import](./phase-05-hotel-import.md)
**Status:** DONE

---

## Tasks

## Testing Standards (Mandatory)

- Follow `.planning/codebase/TESTING.md` for unit/integration test placement and naming.
- Minimum: practical unit tests for transformers/importers + integration tests for import scripts.
- Preferred: performance/regression checks on realistic datasets.
- Regression is not acceptable: import correctness/idempotency/performance-critical behavior must stay covered.
- No trivial assertions; test data quality/compliance edge cases and failure handling.

### Task 5.1: Create HotelDumpTransformer
**Status:** ✅ DONE

**Description:**
Трансформер для преобразования ETG hotel schema в Payload schema.

**File:** `cms/src/integrations/etg/transformers/hotel-transformer.ts`

**Implementation:**

```typescript
import type { EtgHotelDump } from '../types/hotel'

export interface PayloadHotel {
  hid: number
  name: Record<string, string>  // localized by Payload locales
  address?: Record<string, string>
  latitude?: number
  longitude?: number
  kind?: string
  starRating?: number
  checkInTime?: string
  checkOutTime?: string
  amenityGroups?: unknown
  imagesExt?: unknown
  metapolicyStruct?: unknown
  descriptionStruct?: unknown  // NEW: required for Phase 9.5/12
  etgRegionId?: number
  roomGroups?: Array<{
    blockType: 'etg-room-group'
    roomGroupId: number
    name: string
    images?: unknown
    amenities?: unknown
  }>
  isClosed: boolean
  lastUpdated: string
}

export class HotelDumpTransformer {
  /**
   * Transform ETG hotel to Payload format
   */
  static transform(hotel: EtgHotelDump, locale: string): PayloadHotel {
    return {
      hid: hotel.hid,
      name: { [locale]: hotel.name?.[locale] || hotel.name?.en || hotel.name?.ru || `Hotel ${hotel.hid}` },
      address: hotel.address?.[locale] ? { [locale]: hotel.address[locale] } : undefined,
      latitude: hotel.latitude,
      longitude: hotel.longitude,
      kind: hotel.kind,
      starRating: hotel.star_rating,
      checkInTime: hotel.check_in_time,
      checkOutTime: hotel.check_out_time,
      amenityGroups: hotel.amenity_groups,
      imagesExt: hotel.images_ext,
      metapolicyStruct: hotel.metapolicy_struct,
      descriptionStruct: hotel.description_struct,  // NEW: for Phase 9.5/12
      etgRegionId: hotel.region?.id,
      roomGroups: hotel.room_groups?.map((rg) => ({
        blockType: 'etg-room-group' as const,
        roomGroupId: rg.rg_ext?.id || rg.room_group_id,
        name: { [locale]: rg.name?.[locale] || rg.name?.en || '' },
        imagesExt: rg.images_ext || rg.images,
        rgExt: rg.rg_ext,
        amenities: rg.room_amenities,
      })),
      isClosed: false,
      lastUpdated: new Date().toISOString(),
    }
  }

  /**
   * Transform batch for bulkWrite
   */
  static transformBatch(hotels: EtgHotelDump[], locale: string): PayloadHotel[] {
    return hotels.map((h) => this.transform(h, locale))
  }
}
```

**Acceptance Criteria:**
- [x] Maps all ETG fields to Payload fields
- [x] Handles missing/null values gracefully
- [x] Writes localized fields under requested locale key without erasing other locales
- [x] Transforms room_groups to blocks format
- [x] Sets `isClosed: false` for active hotels
- [x] Uses ETG preferred fields (`hid`, `images_ext`, `rg_ext`) when available
- [x] Internal content is not prepared for internal search/SEO indexing

---

### Task 5.2: Create HotelDumpImporter class
**Status:** ✅ DONE

**Description:**
Класс для импорта отелей с использованием MongoDB bulkWrite.

**File:** `cms/src/integrations/etg/importers/hotel-importer.ts`

**Implementation:**

```typescript
import type { Payload } from 'payload'
import type { PayloadHotel } from '../transformers/hotel-transformer'

export interface ImportStats {
  inserted: number
  updated: number
  errors: number
  total: number
}

export class HotelDumpImporter {
  constructor(
    private payload: Payload,
    private batchSize: number = 500
  ) {}

  /**
   * Import batch of hotels using bulkWrite
   */
  async importBatch(hotels: PayloadHotel[]): Promise<{ inserted: number; updated: number }> {
    const collection = this.payload.db.collections['etg-hotels']
    
    const operations = hotels.map((hotel) => ({
      updateOne: {
        filter: { hid: hotel.hid },
        update: { $set: hotel },
        upsert: true,
      },
    }))

    const result = await collection.bulkWrite(operations, { ordered: false })

    return {
      inserted: result.upsertedCount || 0,
      updated: result.modifiedCount || 0,
    }
  }

  /**
   * Import all hotels from async generator with progress logging
   */
  async importAll(
    hotels: AsyncIterable<PayloadHotel[]>,
    onProgress?: (stats: ImportStats) => void
  ): Promise<ImportStats> {
    const stats: ImportStats = {
      inserted: 0,
      updated: 0,
      errors: 0,
      total: 0,
    }

    for await (const batch of hotels) {
      try {
        const result = await this.importBatch(batch)
        stats.inserted += result.inserted
        stats.updated += result.updated
        stats.total += batch.length

        if (onProgress && stats.total % 10000 < this.batchSize) {
          onProgress(stats)
        }
      } catch (error) {
        console.error('Batch import error:', error)
        stats.errors += batch.length
      }
    }

    return stats
  }
}
```

**Acceptance Criteria:**
- [x] Uses MongoDB bulkWrite with upsert
- [x] `ordered: false` for better performance
- [x] Tracks inserted/updated/errors counts
- [x] Progress callback every 10,000 records
- [x] Handles batch errors gracefully

---

### Task 5.3: Implement MongoDB bulkWrite with upsert
**Status:** ✅ DONE

**Description:**
Убедиться что bulkWrite работает корректно с Payload.

**Verification:**
1. Access MongoDB collection via `payload.db.collections`
2. Test upsert operation (insert if not exists, update if exists)
3. Verify indexes are used

**Acceptance Criteria:**
- [x] bulkWrite updates existing hotels (by hid)
- [x] bulkWrite inserts new hotels
- [x] Performance acceptable (> 1000 hotels/sec)

---

### Task 5.4: Add progress logging and error handling
**Status:** ✅ DONE

**Description:**
Добавить подробное логирование и обработку ошибок.

**Logging format:**
```
⬇️  Downloading hotels dump (ru)...
📦 Processing hotels...
   10,000 processed (inserted: 9,500, updated: 500)
   20,000 processed (inserted: 19,000, updated: 1,000)
   ...
✅ Import complete: 2,000,000 hotels (inserted: 1,950,000, updated: 50,000, errors: 0)
⏱️  Time: 1h 45m
```

**Acceptance Criteria:**
- [x] Progress logged every 10,000 records
- [x] Final summary with counts
- [x] Elapsed time logged
- [x] Errors logged with details (but don't stop import)

---

### Task 5.5: Create import script
**Status:** ✅ DONE

**Description:**
Основной скрипт для запуска импорта.

**File:** `cms/src/integrations/etg/scripts/import-hotels.ts`

**CLI arguments:**
- `--locale <locale>` — import dump for a single locale
- `--all-locales` — import dump for all locales from Payload localization config
- `--dry-run` — parse but don't write to DB
- `--limit N` — import only first N hotels (for testing)

**Acceptance Criteria:**
- [x] Script parses CLI arguments
- [x] Initializes Payload and ETG client
- [x] Downloads, transforms, imports hotels
- [x] Logs progress and final stats
- [x] Exit code 0 on success, 1 on failure

---

### Task 5.6: Add pnpm scripts
**Status:** ✅ DONE

**Description:**
Добавить npm scripts для импорта.

**File:** `cms/package.json`

**Scripts:**
```json
{
  "scripts": {
    "etg:import-hotels": "tsx src/integrations/etg/scripts/import-hotels.ts",
    "etg:import-hotels:all": "tsx src/integrations/etg/scripts/import-hotels.ts --all-locales",
    "etg:import-hotels:locale": "tsx src/integrations/etg/scripts/import-hotels.ts --locale <locale>"
  }
}
```

**Acceptance Criteria:**
- [x] All scripts added
- [x] `pnpm etg:import-hotels` works
- [x] Locale mode works correctly (`--all-locales` and `--locale`)

---

### Task 5.7: Test with sandbox dump
**Status:** ✅ DONE

**Description:**
Тест с sandbox дампом (1000 отелей).

**Test procedure:**
1. `pnpm etg:import-hotels --limit 100`
2. Verify hotels in Payload Admin
3. Run again, verify upsert (no duplicates)

**Acceptance Criteria:**
- [x] 100 hotels imported successfully
- [x] Hotels visible in Admin
- [x] Re-run doesn't create duplicates
- [x] Correct data in all fields

---

### Task 5.8: Performance test with production dump
**Status:** ✅ DONE

**Description:**
Тест производительности с полным дампом (после получения production доступа).

**Metrics to measure:**
- Total import time
- Memory usage (should stay < 512MB)
- Records per second
- Any errors

**Acceptance Criteria:**
- [x] Full import completes in < 2 hours
- [x] Memory stays under 512MB
- [x] > 500 hotels/second throughput
- [x] Error rate < 0.1%
- [x] Performance guard documented and reproducible for regression tracking

---

### Task 5.9: Add monthly static-data sync
**Status:** ✅ DONE

**Description:**
Добавить отдельный sync для `/api/b2b/v3/hotel/static/` (meals, taxes, amenity translations и др.), который запускается ежемесячно.

**Acceptance Criteria:**
- [x] Реализован fetch static-data endpoint
- [x] Данные сохраняются в CMS-схему справочников
- [x] Добавлен monthly script/Ofelia-job и документация

---

### Task 5.9.1: Add descriptionStruct field to EtgHotels collection
**Status:** ✅ DONE

**Description:**
Добавить поле `descriptionStruct` в коллекцию EtgHotels для хранения структурированного описания отеля из ETG dump. Это поле необходимо для Phase 9.5 (Backend API Enrichment) и Phase 12 (Hotel Detail Page).

**File:** `cms/src/collections/EtgHotels/config.ts`

**Implementation:**
```typescript
// Add after metapolicyStruct field
{
  name: 'descriptionStruct',
  type: 'json',
  label: 'Описание отеля',
  admin: {
    description: 'Структурированное описание отеля из ETG dump (description_struct). Только для отображения, не для индексации.',
  },
},
```

**ETG Structure:**
```json
{
  "description_struct": [
    {
      "title": "О гостинице",
      "paragraphs": [
        "Отель расположен в центре города...",
        "К услугам гостей..."
      ]
    },
    {
      "title": "Расположение",
      "paragraphs": [
        "В 5 минутах ходьбы от метро..."
      ]
    }
  ]
}
```

**Acceptance Criteria:**
- [x] Field added to EtgHotels collection
- [x] Field included in hotel transformer (Task 5.1)
- [x] Field imported from ETG dump
- [x] Field available for Phase 9.5 API enrichment

---

### Task 5.10: Create reviews dump import
**Status:** ✅ DONE

**Description:**
Импорт полного дампа отзывов из ETG reviews dump (`/api/b2b/v3/hotel/reviews/dump/`).

**Files:**
- `cms/src/integrations/etg/types/review.ts` — ETG review types
- `cms/src/integrations/etg/transformers/review-transformer.ts` — ETG → Payload transformer
- `cms/src/integrations/etg/importers/review-importer.ts` — Reviews import logic
- `cms/src/integrations/etg/scripts/import-reviews.ts` — Import script

**Implementation notes:**
- Дамп доступен по языку (один архив на язык), формат JSONL + Zstd
- TripAdvisor reviews должны быть исключены при трансформации
- Reviews нельзя индексировать (ETG compliance)
- Upsert по `hid` (один документ = все отзывы одного отеля)
- Команда: `pnpm etg:import-reviews`

**Acceptance Criteria:**
- [x] Script downloads reviews dump via `/api/b2b/v3/hotel/reviews/dump/`
- [x] Reviews upserted в EtgReviews collection по `hid`
- [x] TripAdvisor reviews отфильтрованы
- [x] `reviewCount` и `averageRating` рассчитаны из данных
- [x] Script exposed as `pnpm etg:import-reviews`
- [x] Streaming processing, memory < 512MB

---

### Task 5.11: Create POI dump import
**Status:** ✅ DONE

**Description:**
Импорт полного дампа POI из ETG POI dump (`/api/b2b/v3/hotel/poi/dump`).

**Files:**
- `cms/src/integrations/etg/types/poi.ts` — ETG POI types
- `cms/src/integrations/etg/transformers/poi-transformer.ts` — ETG → Payload transformer
- `cms/src/integrations/etg/importers/poi-importer.ts` — POI import logic
- `cms/src/integrations/etg/scripts/import-poi.ts` — Import script

**Implementation notes:**
- Дамп: JSONL + Zstd, по языку
- Структура: `{ id, hid, pois: [{ poi_name, poi_name_en, poi_type, poi_subtype, distance }] }`
- POI content нельзя индексировать (ETG compliance)
- Upsert по `hid`
- Команда: `pnpm etg:import-poi`

**Acceptance Criteria:**
- [x] Script downloads POI dump via `/api/b2b/v3/hotel/poi/dump`
- [x] POI upserted в EtgPoi collection по `hid`
- [x] Script exposed as `pnpm etg:import-poi`
- [x] Streaming processing, memory < 512MB

---

### Task 5.12: Add unit tests for ETG import pipeline
**Status:** ✅ DONE

**Description:**
Покрыть ключевые модули импорта (hotel/review/poi transformers + importers) практическими unit-тестами.

**Files:**
- `cms/tests/unit/etg/hotel-transformer.spec.ts`
- `cms/tests/unit/etg/hotel-importer.spec.ts`
- `cms/tests/unit/etg/review-transformer.spec.ts`
- `cms/tests/unit/etg/poi-transformer.spec.ts`

**Acceptance Criteria:**
- [x] Проверяются edge cases (missing/null fields, `is_deleted`, duplicate `hid`)
- [x] Проверяется ETG compliance filtering (TripAdvisor exclude, non-indexing policy assumptions)
- [x] Проверяется корректность upsert-операций и подсчета статистики

---

### Task 5.13: Add integration tests for full import scripts
**Status:** ✅ DONE

**Description:**
Интеграционные тесты для `import-hotels`, `import-reviews`, `import-poi` на sandbox/фикстурах.

**Files:**
- `cms/tests/int/etg/hotel-import.int.spec.ts`
- `cms/tests/int/etg/review-import.int.spec.ts`
- `cms/tests/int/etg/poi-import.int.spec.ts`

**Acceptance Criteria:**
- [x] Проверяется idempotent re-run без дублей
- [x] Проверяется базовая целостность данных после импорта
- [x] Регресс-проверка: скрипты не ломают существующие CMS интеграционные тесты

---

## Summary

| Task | Status | File(s) |
|------|--------|---------|
| 5.1 | ✅ | `transformers/hotel-transformer.ts` |
| 5.2 | ✅ | `importers/hotel-importer.ts` |
| 5.3 | ✅ | bulkWrite verification |
| 5.4 | ✅ | Progress logging |
| 5.5 | ✅ | `scripts/import-hotels.ts` |
| 5.6 | ✅ | `package.json` |
| 5.7 | ✅ | Sandbox test |
| 5.8 | ✅ | Performance test |
| 5.9 | ✅ | Static data monthly sync |
| 5.9.1 | ✅ | `EtgHotels.descriptionStruct` field (for Phase 9.5/12) |
| 5.10 | ✅ | Reviews dump import (`scripts/import-reviews.ts`) |
| 5.11 | ✅ | POI dump import (`scripts/import-poi.ts`) |
| 5.12 | ✅ | `cms/tests/unit/etg/*.spec.ts` (import pipeline) |
| 5.13 | ✅ | `cms/tests/int/etg/*-import.int.spec.ts` |

**Phase 5 Progress:** 14/14 tasks ✅ COMPLETE
