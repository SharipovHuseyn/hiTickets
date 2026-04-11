# Phase 6: Incremental Dump + Scheduling

**Status:** NOT STARTED
**Estimated:** 1 day
**Depends on:** Phase 5

---

## Goal

Hotel data and reviews stay current via daily/weekly incremental updates triggered by Ofelia in Docker.

---

## Context

ETG предоставляет ежедневные инкрементальные дампы через `/api/b2b/v3/hotel/info/incremental_dump/`. Дамп содержит только изменённые/добавленные/удалённые отели за последние 24 часа.

### Incremental Dump Contents

- **Added:** Новые отели (full data)
- **Updated:** Изменённые отели (full data)
- **Deleted:** Удалённые отели (только `hid`, marked `is_deleted: true`)

### Update Frequency

ETG рекомендует запускать обновление ежедневно. Дампы доступны за последние 7 дней для recovery.

> Примечание: в официальной документации `retrieve-hotel-incremental-dump` явно документирован previous-day dump. Если требуется выбор даты/ретро-окно, это нужно валидировать через поддержку ETG и реализовывать как best-effort fallback.

### Runtime Model (Docker-first)

- Интеграция разворачивается в Docker.
- Планировщик задач: **Ofelia**.
- Команды обновления ETG запускаются **внутри контейнера `payload`**, а не на хосте.
- Логи/статус задач должны быть доступны через контейнерные логи.

---

## Requirements

| ID | Description |
|----|-------------|
| DATA-03 | Incremental dump processing |
| DATA-04 | Ofelia scheduler job for updates |
| DATA-09 | Incremental reviews dump processing |
| TEST-01 | Incremental update regression tests (hotels/reviews/scheduler wiring) |

---

## Success Criteria

1. Script downloads incremental dump via `/api/b2b/v3/hotel/info/incremental_dump/`
2. Changed hotels upserted, deleted hotels marked `isClosed: true`
3. Script supports previous-day run by default; explicit date mode is optional and guarded by ETG capability check
4. Script logs counts: `added: N, updated: N, closed: N`
5. Exit code 0 on success (scheduler-compatible)
6. Script exposed as `pnpm etg:update-hotels`
7. Daily schedule configured in Ofelia and executes command inside `payload` container
8. Application preparation explicitly includes Docker/Ofelia runtime wiring and operational docs
9. Incremental reviews dump imported via `/api/b2b/v3/hotel/incremental_reviews/dump/`
10. Weekly reviews update scheduled in Ofelia
11. Unit tests cover added/updated/closed flows, merge rules, and date-capability validation paths
12. Integration tests validate scripted update flow and non-breaking scheduler execution contract

---

## Deliverables

| File | Description |
|------|-------------|
| `cms/src/integrations/etg/importers/incremental-importer.ts` | Incremental import logic |
| `cms/src/integrations/etg/importers/incremental-review-importer.ts` | Incremental reviews import logic |
| `cms/src/integrations/etg/scripts/update-hotels.ts` | Update script |
| `cms/src/integrations/etg/scripts/update-reviews.ts` | Reviews update script |
| `devops/ofelia/ofelia.ini` | Ofelia jobs configuration |
| `devops/backend.compose.yml` | Ofelia service and labels/wiring |

---

## Dependencies

- Phase 5: HotelDumpImporter, HotelDumpTransformer

---

## Execution Workflow (Mandatory)

- Base branch for this phase: `development`.
- Create a dedicated branch from `development`: `phase-06-incremental-dump`.
- Switch to that branch and do all phase work there.
- After completing the full phase, make a phase commit.
- Merge the phase branch back into `development`.

```bash
git checkout development
git pull
git checkout -b phase-06-incremental-dump
# phase work
git add <files>
git commit -m "phase 06: incremental dump and scheduling"
git checkout development
git merge --no-ff phase-06-incremental-dump
```

---

## Related

- [Tasks: Phase 6](./phase-06-tasks.md)
- [Phase 5: Full Hotel Dump Import](./phase-05-hotel-import.md)
