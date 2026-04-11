# ETG API Integration Review

**Дата анализа:** 2026-04-10  
**Проект:** RAMIS Hotel Integration  
**Источник API документации:** `.firecrawl/` (ETG Affiliate API V3)

---

## Executive Summary

Интеграция с ETG (Emerging Travel Group) API находится на **ранней стадии** — завершена только Фаза 1 из 10 запланированных. Реализованы базовые компоненты (HTTP клиент и конфигурация), но отсутствуют ключевые функциональные модули для работы с отелями.

| Аспект | Статус | Оценка |
|--------|--------|--------|
| Фундамент (HTTP + Config) | ✅ Готово | 100% |
| Provider + Трансформеры | ❌ Не начато | 0% |
| Схема данных отелей | ❌ Не начато | 0% |
| Импорт статических данных | ❌ Не начато | 0% |
| API endpoints поиска | ❌ Не начато | 0% |
| **Общая готовность** | ⚠️ Частичная | ~10% |

---

## 1. Текущая Реализация

### 1.1 Завершенные Компоненты

#### EtgConfig (`cms/src/integrations/etg/config.ts`)
```typescript
export interface EtgConfig {
  keyId: string;    // ETG_KEY_ID
  apiKey: string;   // ETG_API_KEY
  baseUrl: string;  // ETG_BASE_URL (default: sandbox)
  marker: string;   // ETG_MARKER
  timeout: number;  // 120000ms
}
```
**Статус:** ✅ Полностью реализован
- Чтение переменных окружения
- Fail-fast при отсутствии обязательных переменных
- Singleton паттерн

#### EtgHttpClient (`cms/src/integrations/etg/core/http-client.ts`)
```typescript
export class EtgHttpClient {
  request<T>(endpoint: string, options: EtgRequestOptions): Promise<EtgHttpResponse<T>>
}
```
**Статус:** ✅ Полностью реализован
- POST-only (соответствует требованиям ETG API)
- HTTP Basic Auth (`Authorization: Basic base64(keyId:apiKey)`)
- AbortController для таймаутов
- Без retry-логики (по архитектурному решению)

#### Тесты
- `cms/tests/unit/etg/config.spec.ts` — 5 тестов ✅
- `cms/tests/unit/etg/http-client.spec.ts` — 7 тестов ✅

#### Скрипт проверки подключения
- `cms/src/integrations/etg/scripts/test-connection.ts` ✅
- Вызывает `/api/b2b/v3/hotel/info/dump/info/`

### 1.2 Переменные Окружения

Из `.env.example`:
```bash
ETG_KEY_ID=           # Обязательно
ETG_API_KEY=          # Обязательно
ETG_BASE_URL=https://api-sandbox.worldota.net  # Опционально
ETG_MARKER=           # Обязательно
```

⚠️ **Важно:** Production API (`https://api.worldota.net`) требует IP whitelist!

---

## 2. Соответствие ETG API Документации

### 2.1 Поддерживаемые Endpoints (по документации)

| Endpoint | Назначение | Реализован |
|----------|------------|------------|
| `/api/b2b/v3/search/serp/region/` | Поиск отелей по региону | ❌ |
| `/api/b2b/v3/search/hp/` | Страница отеля (live rates) | ❌ |
| `/api/b2b/v3/hotel/info/dump/` | Полный дамп отелей | ❌ |
| `/api/b2b/v3/hotel/info/incremental/` | Инкрементальный дамп | ❌ |
| `/api/b2b/v3/hotel/region/dump/` | Дамп регионов | ❌ |
| `/api/b2b/v3/suggest/` | Автокомплит | ❌ |
| Booking endpoints | Бронирование | N/A (affiliate model) |

### 2.2 Рекомендуемый Workflow ETG

Согласно документации ETG Best Practices:

1. **SERP Search** → Получение списка отелей с ценами
2. **Hotel Page** → Детальная информация при выборе отеля
3. **Prebook** → Актуализация цены перед бронированием
4. **Booking** → Создание бронирования (или редирект на affiliate)

**Текущий проект использует affiliate model** — бронирование происходит на Ostrovok, не через ETG API напрямую.

### 2.3 Требования к Static Content

ETG требует загрузки статических данных:

| Дамп | Частота обновления | Формат | Реализован |
|------|-------------------|--------|------------|
| Hotel Dump | Еженедельно (полный) | Zstd NDJSON | ❌ |
| Incremental Dump | Ежедневно | Zstd NDJSON | ❌ |
| Region Dump | Еженедельно | Zstd NDJSON | ❌ |
| Reviews Dump | По желанию | Zstd NDJSON | ❌ |

**Ключевое решение проекта:** Использовать `fzstd` npm пакет для декомпрессии Zstd (не `node:zlib`).

---

## 3. Gap Analysis — Недостающие Компоненты

### 3.1 Фаза 2: HotelProvider + Трансформеры

**Требуется создать:**

```typescript
// HotelProvider class
class HotelProvider {
  searchSerp(params: SerpSearchParams): Promise<HotelSearchResult[]>
  getHotelPage(hid: number, params: HotelPageParams): Promise<HotelPageResult>
}

// Transformers
function transformSerpResponse(raw: EtgSerpResponse): HotelSearchResult[]
function transformHotelPageResponse(raw: EtgHpResponse): HotelPageResult
```

**Требования к кэшированию:**
- SERP: Redis L1 only, TTL 15 минут
- Hotel Page: Redis L1 only, TTL 10 минут
- Без MongoDB L2 для live data (цены быстро устаревают)

### 3.2 Фаза 3: Payload Collection Schema

**Требуется добавить:**

1. Поле `etgRegionId: number` в коллекцию `Cities` (с индексом)
2. Поле `etgRegionId: number` в коллекцию `Countries` (с индексом)
3. Новая коллекция `Hotels`:

```typescript
// Hotels collection schema
{
  etgHotelId: number;      // unique
  name: { ru: string; en: string };
  starRating: number;
  regionId: number;
  countryCode: string;
  coordinates: { lat: number; lng: number };
  photos: string[];
  amenities: string[];
  isClosed: boolean;
}
```

### 3.3 Фаза 4-6: Data Import Scripts

**Region Mapping Script:**
```bash
pnpm tsx src/scripts/etg-region-import.ts
```
- Скачивает `/api/b2b/v3/hotel/region/dump/`
- Декомпрессия Zstd
- Сопоставление с Cities/Countries (exact name → coordinate proximity)
- Заполнение `etgRegionId`

**Hotel Dump Import Script:**
```bash
pnpm tsx src/scripts/etg-hotel-import.ts
```
- Скачивает `/api/b2b/v3/hotel/info/dump/`
- Streaming NDJSON parsing
- MongoDB `bulkWrite` батчами по 500

**Incremental Dump Script:**
```bash
pnpm tsx src/scripts/etg-incremental-import.ts --date 2026-04-10
```
- Ежедневный запуск (cron)
- Upsert изменений
- Установка `isClosed: true` для удаленных отелей

### 3.4 Фаза 7-8: API Routes

**GET /api/v1/hotels/search**
```typescript
// Query params
interface HotelSearchQuery {
  cityCode: string;       // → lookup etgRegionId
  checkin: string;        // YYYY-MM-DD
  checkout: string;       // YYYY-MM-DD
  adults: number;
  children?: number[];
  currency?: string;
  locale?: 'ru' | 'en';
  residency?: string;
}
```

**GET /api/v1/hotels/[hid]/page**
```typescript
// Response includes affiliate URL
{
  hotel: HotelStaticData;
  rates: Rate[];
  affiliateUrl: string;   // Ostrovok deep-link
}
```

---

## 4. Архитектурные Решения (из STATE.md)

| Решение | Обоснование |
|---------|-------------|
| `fzstd` для Zstd | Node.js совместимость |
| MongoDB `bulkWrite` для импорта | 10x быстрее Payload ORM |
| Redis L1 only для live rates | Данные быстро устаревают |
| `match_hash` (не `search_hash`) для HP | Рекомендация ETG |
| EtgHttpClient standalone | Отличается auth + POST-only |
| Без retry в HTTP client | Retry на уровне выше |

---

## 5. Blockers и Открытые Вопросы

### Административные
- [ ] Получить ETG affiliate marker ID от аккаунт-менеджера
- [ ] Подтвердить формат deep-link URL Ostrovok
- [ ] Подать заявку на IP whitelist для production API
- [ ] Выбрать механизм cron для incremental dump

### Технические
- [ ] Верификация sandbox подключения (checkpoint Phase 1)
- [ ] Определить стратегию обработки ошибок `dump_not_ready`
- [ ] Решить обработку отелей без etgRegionId match

---

## 6. Sandbox Limitations (из ETG Docs)

При разработке с sandbox API учитывать:

| Ограничение | Значение |
|-------------|----------|
| Допустимые `region_id` | 2011, 2395, 2734, 6053839 |
| Валюта | Всегда USD/EUR |
| Язык | Всегда `en` |
| Max rates per hotel | 5 |
| Dump items | 1000 |

---

## 7. Рекомендации по Продолжению

### Немедленные действия (Фаза 2)
1. Создать `HotelProvider` class в `cms/src/integrations/etg/`
2. Реализовать `searchSerp()` с вызовом `/api/b2b/v3/search/serp/region/`
3. Добавить Redis кэширование (следовать паттерну Travelpayouts)
4. Unit тесты для трансформеров

### Среднесрочные (Фазы 3-6)
1. Обновить Payload schema (Cities, Countries, Hotels)
2. Реализовать скрипты импорта данных
3. Настроить cron для incremental dumps

### Перед production
1. Получить IP whitelist
2. Переключить `ETG_BASE_URL` на production
3. Полный импорт hotel dump (может занять часы)
4. Верификация данных

---

## 8. Ссылки на Документацию ETG

Локальные копии в `.firecrawl/`:
- `etg-integration-guide.json` — Общее руководство
- `etg-best-practices.json` — Лучшие практики
- `docs.emergingtravel.com-docs-affiliate-api-hotel-search-search-by-region.md` — SERP API
- `docs.emergingtravel.com-docs-affiliate-api-hotel-search-retrieve-hotelpage.md` — Hotel Page API
- `docs.emergingtravel.com-docs-affiliate-api-static-content-retrieve-hotel-dump.md` — Hotel Dump
- `docs.emergingtravel.com-docs-affiliate-api-static-content-retrieve-regions-dump.md` — Regions Dump

---

## Заключение

**Готовность к интеграции с ETG API: ~10%**

Фундамент заложен правильно (HTTP клиент, конфигурация, тесты), но основная работа по интеграции ещё не выполнена. Требуется реализация:
- Provider с бизнес-логикой
- Схема данных отелей
- Импорт статических данных
- API endpoints

Оценка времени до production-ready интеграции: **6-8 недель** при одном разработчике.
