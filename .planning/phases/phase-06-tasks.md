# Phase 6 Tasks: Incremental Dump + Scheduling

**Phase:** [Phase 6: Incremental Dump + Scheduling](./phase-06-incremental-dump.md)
**Status:** NOT STARTED

---

## Tasks

## Testing Standards (Mandatory)

- Follow `.planning/codebase/TESTING.md` conventions for CMS tests.
- Minimum: unit tests for incremental merge logic and error-path handling.
- Preferred: integration tests for script execution + scheduler contract (non-interactive, exit codes, logs).
- Regression is not acceptable: update flows and scheduler wiring must be covered by practical tests.
- No trivial tests; focus on `is_deleted`, merge correctness, and recovery scenarios.

### Task 6.0: Application preparation for Ofelia (Docker)
**Status:** ⬜ NOT STARTED

**Description:**
Явно подготовить приложение к периодическим задачам в container runtime: Ofelia как scheduler, выполнение ETG-команд только внутри контейнера `payload`.

**Files:**
- `devops/backend.compose.yml`
- `devops/ofelia/ofelia.ini`
- `devops/README.md`

**Acceptance Criteria:**
- [ ] В docker-compose добавлен/подключен сервис Ofelia
- [ ] Зафиксировано правило: scheduler запускает команды ETG внутри контейнера `payload`
- [ ] Для ручного запуска используется контейнерный путь (например, `docker compose exec payload pnpm etg:update-hotels`)
- [ ] Описаны базовые operational-команды (start/restart/logs)

---

### Task 6.1: Create IncrementalDumpImporter class
**Status:** ⬜ NOT STARTED

**Description:**
Класс для обработки инкрементальных обновлений.

**File:** `cms/src/integrations/etg/importers/incremental-importer.ts`

**Implementation:**

```typescript
import type { Payload } from 'payload'
import { HotelDumpTransformer } from '../transformers/hotel-transformer'
import type { EtgHotelDump } from '../types/hotel'

export interface IncrementalStats {
  added: number
  updated: number
  closed: number
  errors: number
}

export class IncrementalDumpImporter {
  constructor(
    private payload: Payload,
    private locale: string
  ) {}

  async processHotel(hotel: EtgHotelDump): Promise<'added' | 'updated' | 'closed' | 'error'> {
    const collection = this.payload.db.collections['etg-hotels']

    try {
      if (hotel.is_deleted) {
        // Mark as closed
        const result = await collection.updateOne(
          { hid: hotel.hid },
          { $set: { isClosed: true, lastUpdated: new Date().toISOString() } }
        )
        return result.modifiedCount > 0 ? 'closed' : 'error'
      }

      // Upsert hotel
      const transformed = HotelDumpTransformer.transform(hotel, this.locale)
      const result = await collection.updateOne(
        { hid: hotel.hid },
        { $set: transformed },
        { upsert: true }
      )

      return result.upsertedCount > 0 ? 'added' : 'updated'
    } catch (error) {
      console.error(`Error processing hotel ${hotel.hid}:`, error)
      return 'error'
    }
  }

  async processAll(
    hotels: AsyncIterable<EtgHotelDump>,
    onProgress?: (stats: IncrementalStats) => void
  ): Promise<IncrementalStats> {
    const stats: IncrementalStats = { added: 0, updated: 0, closed: 0, errors: 0 }
    let processed = 0

    for await (const hotel of hotels) {
      const result = await this.processHotel(hotel)
      stats[result]++
      processed++

      if (onProgress && processed % 1000 === 0) {
        onProgress(stats)
      }
    }

    return stats
  }
}
```

**Acceptance Criteria:**
- [ ] Handles added hotels (upsert)
- [ ] Handles updated hotels (update)
- [ ] Handles deleted hotels (`isClosed: true`)
- [ ] Progress callback support
- [ ] Error handling per hotel (doesn't stop processing)

---

### Task 6.2: Implement isClosed field handling
**Status:** ⬜ NOT STARTED

**Description:**
Реализовать логику для закрытых/удалённых отелей.

**ETG delete format:**
```json
{
  "hid": 12345,
  "is_deleted": true
}
```

**Our handling:**
- Set `isClosed: true`
- Keep hotel data (don't delete from DB)
- Update `lastUpdated` timestamp

**Acceptance Criteria:**
- [ ] Deleted hotels marked as `isClosed: true`
- [ ] Hotel data preserved
- [ ] `isClosed` hotels filtered in search queries

---

### Task 6.3: Add --date argument parsing
**Status:** ⬜ NOT STARTED

**Description:**
Добавить поддержку даты для recovery.

**CLI usage:**
```bash
pnpm etg:update-hotels                    # Today's incremental
pnpm etg:update-hotels --date 2026-04-01  # Specific date
pnpm etg:update-hotels --days 3           # Last 3 days
```

**Acceptance Criteria:**
- [ ] Default: yesterday's dump
- [ ] `--date YYYY-MM-DD` is marked as optional capability (only if ETG confirms support)
- [ ] `--days N` only for supported capabilities, otherwise clear validation error
- [ ] Validates date format

---

### Task 6.4: Create update script
**Status:** ⬜ NOT STARTED

**Description:**
Основной скрипт для запуска инкрементального обновления.

**File:** `cms/src/integrations/etg/scripts/update-hotels.ts`

**Output format:**
```
🔄 ETG Hotel Update (2026-04-10)
================================

⬇️  Downloading incremental dump...
📦 Processing updates...
   1,000 processed (added: 50, updated: 940, closed: 10)

✅ Update complete!
   Added:   50
   Updated: 940
   Closed:  10
   Errors:  0
   
⏱️  Time: 2m 30s
```

**Acceptance Criteria:**
- [ ] Clear output with emoji indicators
- [ ] Detailed statistics
- [ ] Exit code 0 on success, 1 on failure
- [ ] Suitable for scheduler execution (no interactive prompts)

---

### Task 6.5: Add pnpm script
**Status:** ⬜ NOT STARTED

**Description:**
Добавить npm script.

**File:** `cms/package.json`

**Script:**
```json
{
  "scripts": {
    "etg:update-hotels": "tsx src/integrations/etg/scripts/update-hotels.ts"
  }
}
```

**Acceptance Criteria:**
- [ ] Script added
- [ ] Works with arguments (`pnpm etg:update-hotels -- --date 2026-04-01`)

---

### Task 6.6: Configure Ofelia scheduler
**Status:** ⬜ NOT STARTED

**Description:**
Настроить Ofelia для автоматического ежедневного запуска ETG update внутри Docker-контейнера.

**Files:**
- `devops/ofelia/ofelia.ini`
- `devops/backend.compose.yml`

**Content:**
```ini
[global]
save-folder = /tmp/ofelia

[job-exec "etg-daily-update"]
schedule = 0 3 * * *
container = payload
command = pnpm etg:update-hotels
```

**Acceptance Criteria:**
- [ ] Ofelia service добавлен в docker-compose
- [ ] Job запускает команду внутри контейнера `payload`
- [ ] Расписание и логирование настроены

---

### Task 6.7: Document recovery procedure
**Status:** ⬜ NOT STARTED

**Description:**
Документация для восстановления после пропущенных обновлений.

**File:** `cms/src/integrations/etg/README.md` (add section)

**Content:**
- How to recover missed days
- Maximum recovery window (7 days)
- Full re-import as last resort
- Monitoring recommendations

**Acceptance Criteria:**
- [ ] Clear step-by-step recovery instructions
- [ ] Edge cases documented
- [ ] Monitoring recommendations

---

### Task 6.8: Document Docker/Ofelia operations
**Status:** ⬜ NOT STARTED

**Description:**
Документировать как запускать/проверять планировщик в Docker и как вручную триггерить update в контейнере.

**Acceptance Criteria:**
- [ ] Описаны команды запуска Ofelia стека
- [ ] Описано, как смотреть логи job
- [ ] Описан manual run внутри контейнера `payload`

---

### Task 6.9: Create incremental reviews update
**Status:** ⬜ NOT STARTED

**Description:**
Скрипт для инкрементального обновления отзывов из ETG incremental reviews dump (`/api/b2b/v3/hotel/incremental_reviews/dump/`).

**Files:**
- `cms/src/integrations/etg/importers/incremental-review-importer.ts`
- `cms/src/integrations/etg/scripts/update-reviews.ts`

**Implementation notes:**
- Дамп содержит только отзывы, добавленные с момента последнего обновления
- Обновляется еженедельно (weekly)
- Формат: JSONL + Zstd, по языку
- TripAdvisor reviews отфильтровать
- Upsert по `hid` — добавить новые отзывы к существующему документу в EtgReviews
- Пересчитать `reviewCount` и `averageRating`
- Команда: `pnpm etg:update-reviews`
- Ofelia job: weekly (раз в неделю, например воскресенье 4:00 AM)

**Acceptance Criteria:**
- [ ] Script downloads incremental reviews dump
- [ ] New reviews merged into existing EtgReviews documents
- [ ] `reviewCount` и `averageRating` пересчитаны
- [ ] TripAdvisor reviews excluded
- [ ] Script exposed as `pnpm etg:update-reviews`
- [ ] Ofelia weekly job configured

---

### Task 6.10: Add unit tests for incremental importers
**Status:** ⬜ NOT STARTED

**Description:**
Покрыть unit-тестами `IncrementalDumpImporter` и `incremental-review-importer` на неочевидных кейсах.

**Files:**
- `cms/tests/unit/etg/incremental-importer.spec.ts`
- `cms/tests/unit/etg/incremental-review-importer.spec.ts`

**Acceptance Criteria:**
- [ ] Проверены added/updated/closed сценарии и merge reviews
- [ ] Проверены ошибки отдельных записей без остановки всего процесса
- [ ] Проверены ветки capability-gated `--date/--days` валидации

---

### Task 6.11: Add integration tests for update scripts and scheduler contract
**Status:** ⬜ NOT STARTED

**Description:**
Интеграционные тесты на `update-hotels`/`update-reviews` и контракт запуска из Ofelia.

**Files:**
- `cms/tests/int/etg/update-hotels.int.spec.ts`
- `cms/tests/int/etg/update-reviews.int.spec.ts`

**Acceptance Criteria:**
- [ ] Проверен non-interactive запуск и корректные exit codes
- [ ] Проверен ожидаемый формат логов статистики
- [ ] Проверена идемпотентность повторного запуска

---

## Summary

| Task | Status | File(s) |
|------|--------|---------|
| 6.0 | ⬜ | `devops/backend.compose.yml`, `devops/ofelia/ofelia.ini`, `devops/README.md` |
| 6.1 | ⬜ | `importers/incremental-importer.ts` |
| 6.2 | ⬜ | isClosed handling |
| 6.3 | ⬜ | --date argument |
| 6.4 | ⬜ | `scripts/update-hotels.ts` |
| 6.5 | ⬜ | `package.json` |
| 6.6 | ⬜ | `devops/ofelia/ofelia.ini`, `devops/backend.compose.yml` |
| 6.7 | ⬜ | Documentation |
| 6.8 | ⬜ | Docker/Ofelia docs |
| 6.9 | ⬜ | `importers/incremental-review-importer.ts`, `scripts/update-reviews.ts` |
| 6.10 | ⬜ | `cms/tests/unit/etg/incremental-*.spec.ts` |
| 6.11 | ⬜ | `cms/tests/int/etg/update-*.int.spec.ts` |

**Phase 6 Progress:** 0/12 tasks
