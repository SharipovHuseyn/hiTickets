# ETG Hotel Integration — Phase Documentation

All phases for ETG Hotel Integration project.

---

## Phases Overview

| Phase | Name | Status | Estimated | Docs |
|-------|------|--------|-----------|------|
| 1 | ETG Core Setup | ✅ COMPLETED | - | [Phase](./phase-01-etg-core-setup.md) / [Tasks](./phase-01-tasks.md) |
| 2 | Payload Collections Schema | ✅ COMPLETED | - | [Phase](./phase-02-payload-collections.md) / [Tasks](./phase-02-tasks.md) |
| 3 | Zstd Decompression Infrastructure | 🟡 In progress | 1 day | [Phase](./phase-03-zstd-infrastructure.md) / [Tasks](./phase-03-tasks.md) |
| 4 | Region Dump Import | 🟡 In progress | 1 day | [Phase](./phase-04-region-import.md) / [Tasks](./phase-04-tasks.md) |
| 5 | Full Hotel Dump Import | ⬜ Not started | 2 days | [Phase](./phase-05-hotel-import.md) / [Tasks](./phase-05-tasks.md) |
| 6 | Incremental Dump + Scheduling | ⬜ Not started | 1 day | [Phase](./phase-06-incremental-dump.md) / [Tasks](./phase-06-tasks.md) |
| 7 | ETG Provider + Transformers | ⬜ Not started | 2 days | [Phase](./phase-07-etg-provider.md) / [Tasks](./phase-07-tasks.md) |
| 8 | Hotel Search API Route | ⬜ Not started | 1.5 days | [Phase](./phase-08-search-api.md) / [Tasks](./phase-08-tasks.md) |
| 9 | Hotel Page API Route | ✅ DONE | 1 day | [Phase](./phase-09-hotel-page-api.md) / [Tasks](./phase-09-tasks.md) |
| **9.5** | **Backend API Enrichment** | ⬜ Not started | 1 day | [Phase](./phase-09.5-backend-enrichment.md) / [Tasks](./phase-09.5-tasks.md) |
| 10 | Frontend Hotel Service | ⬜ Not started | 1 day | [Phase](./phase-10-frontend-service.md) / [Tasks](./phase-10-tasks.md) |
| 11 | Frontend Hotel Search Page | ⬜ Not started | 2 days | [Phase](./phase-11-search-page.md) / [Tasks](./phase-11-tasks.md) |
| 12 | Frontend Hotel Detail Page | ⬜ Not started | 2 days | [Phase](./phase-12-hotel-detail.md) / [Tasks](./phase-12-tasks.md) |

**Total estimated:** ~18 working days

---

## Phase Groups

### Data Layer (Phases 2-6)
После завершения этих фаз:
- MongoDB заполнена данными отелей (~2M)
- pnpm команды для импорта готовы
- Данные доступны в Payload Admin
- Периодические ETG обновления запускаются через Ofelia в Docker (внутри контейнера `payload`)

### API Layer (Phases 7-9.5)
После завершения:
- REST endpoints для поиска и страницы отеля
- Live rates из ETG
- Affiliate ссылки
- **Полные данные для UI: images[], amenities[], reviews[], POI[] (Phase 9.5)**

### UI Layer (Phases 10-12)
После завершения:
- Полный user journey: поиск → результаты → детали → переход на Ostrovok для бронирования
- Production-ready hotel vertical

---

## Phase Dependencies

```
Phases 1-6 (Data) ──┐
                    ├── Phase 7 (Provider) ──┬── Phase 8 (Search API) ──┐
                    │                        │                          │
                    │                        └── Phase 9 (Page API) ────┼── Phase 9.5 (Enrichment)
                    │                                                   │
                    └───────────────────────────────────────────────────┴── Phase 10 (Frontend Service)
                                                                                      │
                                                                        Phase 11 (Search Page) ──┐
                                                                                                 │
                                                                        Phase 12 (Detail Page) ──┘
```

---

## Key Decision: Room Details in Search

**Problem:** ETG SERP API does not return room-level details (room type, bed type, meal, cancellation) — only the cheapest rate price.

**Decision:** Search cards show "от X₽" without room specifics. Full room details available only on hotel detail page where Hotel Page API provides complete rate information.

See [Phase 11 docs](./phase-11-search-page.md) for UI adaptation details.

---

## Quick Links

- [ROADMAP.md](../ROADMAP.md) — Main roadmap with all phases
- [STATE.md](../STATE.md) — Current progress state

---

## Cross-phase Testing Policy

- Every phase must include practical test coverage aligned with `.planning/codebase/TESTING.md`.
- Minimum per phase: unit tests for critical business logic and contract behavior.
- Preferred where feasible: integration and E2E tests for user/business flows.
- Regression is not acceptable: phase is considered complete only with relevant tests green.
- Avoid trivial tests (e.g. checks of obvious language/runtime behavior); prioritize meaningful failure-prone scenarios.
