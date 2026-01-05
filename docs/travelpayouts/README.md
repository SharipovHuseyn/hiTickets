# Travelpayouts Integration — Документация

**Версия архитектуры:** A1  
**Статус:** В разработке

---

## 📁 Структура документации

```
docs/travelpayouts/
├── README.md                        # ← Этот файл (индекс)
├── 01-CORE-INFRASTRUCTURE.md        # Базовая инфраструктура (10 задач)
├── 02-AVIASALES-FLIGHTS.md          # Авиабилеты (11 задач)
├── 03-TUTU-RAILWAYS.md              # ЖД билеты (11 задач)
└── archive/
    └── HOTELLOOK_INTEGRATION.md     # Отели (отложено)
```

---

## 🎯 Обзор проекта

Интеграция с **Travelpayouts Data API** для получения:

| Модуль | Провайдер | Функции |
|--------|-----------|---------|
| ✈️ Авиабилеты | Aviasales | Популярные направления, календарь цен, дешёвые билеты |
| 🚂 ЖД билеты | Tutu.ru | Популярные направления, расписание, поиск станций |
| 🏨 Отели | Hotellook | *Отложено* |

---

## 📋 Порядок выполнения

### Фаза 1: Core Infrastructure (10 задач)

> **Документ:** [01-CORE-INFRASTRUCTURE.md](01-CORE-INFRASTRUCTURE.md)

| ID | Задача | Зависимости |
|----|--------|-------------|
| CORE-1 | Типы и конфигурация | — |
| CORE-2 | HTTP Client | CORE-1 |
| CORE-3 | Rate Limiter | CORE-1 |
| CORE-4 | Cache Manager | CORE-1 |
| CORE-5 | Base Provider | CORE-2, CORE-3, CORE-4 |
| CORE-6 | Provider Registry | CORE-5 |
| CORE-7 | Geo Utilities | CORE-1 |
| CORE-8 | Main Exports | CORE-6, CORE-7 |
| CORE-9 | Payload Integration | CORE-4 |
| CORE-10 | Unit Tests | CORE-8 |

**Оценка:** 4-5 дней

---

### Фаза 2: Aviasales Provider (11 задач)

> **Документ:** [02-AVIASALES-FLIGHTS.md](02-AVIASALES-FLIGHTS.md)

| ID | Задача | Зависимости |
|----|--------|-------------|
| AVIA-1 | Типы Aviasales | CORE-10 |
| AVIA-2 | Endpoints | AVIA-1 |
| AVIA-3 | Transformers | AVIA-1, AVIA-2 |
| AVIA-4 | Provider | AVIA-3 |
| AVIA-5 | API /flights | AVIA-4 |
| AVIA-6 | API /flights/directions | AVIA-4 |
| AVIA-7 | API /flights/calendar | AVIA-4 |
| AVIA-8 | API /flights/cheap | AVIA-4 |
| AVIA-9 | Register Provider | AVIA-4 |
| AVIA-10 | Unit Tests | AVIA-9 |
| AVIA-11 | Frontend Client | AVIA-5–AVIA-8 |

**Оценка:** 5-6 дней

---

### Фаза 3: Tutu Railways Provider (11 задач)

> **Документ:** [03-TUTU-RAILWAYS.md](03-TUTU-RAILWAYS.md)

| ID | Задача | Зависимости |
|----|--------|-------------|
| RAIL-1 | Типы Railways | CORE-10 |
| RAIL-2 | Endpoints | RAIL-1 |
| RAIL-3 | Transformers | RAIL-1, RAIL-2 |
| RAIL-4 | Provider | RAIL-3 |
| RAIL-5 | API /railways/directions | RAIL-4 |
| RAIL-6 | API /railways/schedule | RAIL-4 |
| RAIL-7 | API /railways/stations | RAIL-4 |
| RAIL-8 | API /railways (info) | RAIL-5–RAIL-7 |
| RAIL-9 | Register Provider | RAIL-4 |
| RAIL-10 | Unit Tests | RAIL-9 |
| RAIL-11 | Frontend Client | RAIL-5–RAIL-8 |

**Оценка:** 4-5 дней

---

## ⏱️ Общая оценка

| Фаза | Задачи | Дни |
|------|--------|-----|
| Core Infrastructure | 10 | 4-5 |
| Aviasales Flights | 11 | 5-6 |
| Tutu Railways | 11 | 4-5 |
| **Итого** | **32** | **13-16** |

---

## 🔧 Архитектура

### Стек технологий

- **Runtime:** Node.js 18+
- **CMS:** Payload CMS 3 + Next.js 15
- **Frontend:** SvelteKit 2 + Svelte 5
- **Database:** MongoDB
- **Cache:** L1 (Memory Map) + L2 (MongoDB TTL)
- **HTTP:** Native fetch с retry

### Структура файлов (CMS)

```
cms/src/integrations/travelpayouts/
├── index.ts                    # Main exports
├── types.ts                    # Base types
├── config.ts                   # Provider configs
├── core/
│   ├── http-client.ts          # HTTP with retry
│   ├── rate-limiter.ts         # Token bucket
│   ├── cache-manager.ts        # L1 + L2 cache
│   └── provider-registry.ts    # Provider registry
├── providers/
│   ├── base-provider.ts        # Abstract base
│   ├── aviasales/
│   │   ├── index.ts
│   │   ├── types.ts
│   │   ├── endpoints.ts
│   │   └── transformers.ts
│   └── tutu/
│       ├── index.ts
│       ├── types.ts
│       ├── endpoints.ts
│       └── transformers.ts
└── utils/
    └── geo.ts                  # Geolocation helpers
```

### API Endpoints

```
/api/travelpayouts/
├── flights/
│   ├── route.ts              # Info
│   ├── directions/route.ts   # Popular (geo-based)
│   ├── calendar/route.ts     # Price calendar
│   └── cheap/route.ts        # Cheapest tickets
└── railways/
    ├── route.ts              # Info
    ├── directions/route.ts   # Popular (geo-based)
    ├── schedule/route.ts     # Train schedule
    └── stations/route.ts     # Autocomplete
```

---

## 📦 Environment Variables

```env
# Travelpayouts
TRAVELPAYOUTS_TOKEN=your_token
TRAVELPAYOUTS_MARKER=your_marker

# Redis (optional)
REDIS_URL=redis://localhost:6379

# Cache TTL (optional, defaults in code)
CACHE_TTL_FLIGHT_PRICES=3600
CACHE_TTL_DIRECTIONS=43200
```

---

## 🧪 Тестирование

```bash
# Unit tests
cd cms && pnpm test

# Lint
cd cms && pnpm run lint

# Type check
cd frontend && pnpm run check
```

---

## 📖 Архив

Документация для отложенных модулей:

- [Hotellook (Отели)](archive/HOTELLOOK_INTEGRATION.md) — запланировано на будущее

---

## 👤 Для супервизора

### Workflow

1. Агент берёт задачу → помечает `in-progress`
2. Выполняет → коммит
3. Lint + tests → fix if needed
4. Супервизор — code review
5. Задача → `completed`

### Ключевые файлы для review

- `cms/src/integrations/travelpayouts/config.ts` — конфиги и TTL
- `cms/src/integrations/travelpayouts/providers/*/types.ts` — типы API
- `cms/src/app/api/travelpayouts/*/route.ts` — API endpoints
- `frontend/src/lib/api/*.ts` — frontend клиенты
