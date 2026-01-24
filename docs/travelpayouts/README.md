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

### Фаза 1: Core Infrastructure ✅ COMPLETED

> **Документ:** [01-CORE-INFRASTRUCTURE.md](01-CORE-INFRASTRUCTURE.md)

**Статус:** Полностью реализовано

**Реализованные компоненты:**
- ✅ Types & Configuration (`types.ts`, `config.ts`)
- ✅ HTTP Client с retry и timeout
- ✅ Rate Limiter (token bucket)
- ✅ Cache Manager (L1 memory + L2 MongoDB)
- ✅ Base Provider (абстрактный класс)
- ✅ Provider Registry
- ✅ Geo Utilities (parseGeoHeaders, getCityFromGeo, getCountryFromGeo)
- ✅ Data Enrichment (enrichment.ts)

---

### Фаза 2: Aviasales Provider ✅ COMPLETED

> **Документ:** [02-AVIASALES-FLIGHTS.md](02-AVIASALES-FLIGHTS.md)

**Статус:** Реализовано (v3 API)

**Реализованные методы:**
- ✅ `getPricesForDates` (v3/prices_for_dates) — основной метод
- ✅ `searchByPriceRange` (v3/search_by_price_range)
- ✅ `getGroupedPrices` (v3/grouped_prices)
- ✅ `getLatestPricesV3` (v3/get_latest_prices)
- ✅ `getSpecialOffers` (v3/get_special_offers)
- ✅ `getPopularDirections` (v3/get_popular_directions)
- ✅ Legacy v2 methods (month-matrix, week-matrix, nearest-places)
- ✅ Legacy v1 methods (city-directions)

**API Routes:**
- ✅ `/api/v1/travelpayouts/flights` — поиск рейсов
- ✅ `/api/v1/travelpayouts/flights/navigation` — навигационное меню с enrichment
- ✅ `/api/v1/travelpayouts/flights/price-range` — поиск по бюджету
- ✅ `/api/v1/travelpayouts/country-cards` — карточки стран

---

### Фаза 3: Tutu Railways Provider ⏸️ PLANNED

> **Документ:** [03-TUTU-RAILWAYS.md](03-TUTU-RAILWAYS.md)

**Статус:** Запланировано, не реализовано

**Примечание:** Конфигурация для Tutu Railways подготовлена в `config.ts`, но провайдер и API роуты ещё не созданы.

---

## ⏱️ Статус реализации

| Фаза | Статус | Примечания |
|------|--------|------------|
| Core Infrastructure | ✅ Завершено | Все компоненты работают |
| Aviasales Flights | ✅ Завершено | v3 API полностью интегрирован |
| Data Enrichment | ✅ Завершено | Автоматическое обогащение данными из Payload |
| Tutu Railways | ⏸️ Запланировано | Конфигурация готова |

---

## 🔧 Архитектура

### Стек технологий

- **Runtime:** Node.js 18+
- **CMS:** Payload CMS 3 + Next.js 15
- **Frontend:** SvelteKit 2 + Svelte 5
- **Database:** MongoDB
- **Cache:** L1 (Memory Map) + L2 (MongoDB TTL via TravelpayoutsCache collection)
- **HTTP:** Native fetch с retry
- **Data Enrichment:** Automatic enrichment with Payload collections (Countries, Cities, Airlines, Airports)

### Структура файлов (CMS)

```
cms/src/integrations/travelpayouts/
├── index.ts                    # Main exports
├── types.ts                    # Base types
├── config.ts                   # Provider configs
├── enrichment.ts               # Data enrichment utilities
├── core/
│   ├── http-client.ts          # HTTP with retry
│   ├── rate-limiter.ts         # Token bucket
│   ├── cache-manager.ts        # L1 + L2 cache
│   └── provider-registry.ts    # Provider registry
├── providers/
│   ├── base-provider.ts        # Abstract base
│   └── aviasales/
│       ├── index.ts            # AviasalesProvider class
│       ├── types.ts            # API types (v1/v2/v3)
│       ├── endpoints.ts        # Endpoint configs
│       └── transformers.ts     # Response transformers
└── utils/
    └── geo.ts                  # Geolocation helpers
```

### API Endpoints

```
/api/v1/travelpayouts/
├── flights/
│   ├── route.ts              # Prices for specific dates (v3/prices_for_dates)
│   ├── navigation/route.ts   # Popular destinations with enrichment
│   └── price-range/route.ts  # Search by price range (v3/search_by_price_range)
└── country-cards/
    └── route.ts              # Country cards with flight prices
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

- `cms/src/integrations/travelpayouts/config.ts` — конфиги провайдеров
- `cms/src/integrations/travelpayouts/types.ts` — базовые типы и CACHE_TTL
- `cms/src/integrations/travelpayouts/enrichment.ts` — обогащение данных
- `cms/src/integrations/travelpayouts/providers/aviasales/types.ts` — типы API v1/v2/v3
- `cms/src/integrations/travelpayouts/providers/aviasales/index.ts` — AviasalesProvider
- `cms/src/app/api/v1/travelpayouts/*/route.ts` — Next.js API routes
- `cms/src/collections/TravelpayoutsCache/config.ts` — L2 cache collection
