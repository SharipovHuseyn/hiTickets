# Phase 4: Region Mapping - Context

**Gathered:** 2026-03-08
**Status:** Ready for planning

<domain>
## Phase Boundary

Одноразовый (но повторяемый) tsx-скрипт, который скачивает каталог регионов ETG (Zstd-сжатый NDJSON через `POST /api/b2b/v3/region/dump/`), декомпрессирует его, сопоставляет каждый ETG-регион с записями Cities и Countries в MongoDB, и записывает `etgRegionId` на совпавшие записи.

Вне скопа: Hotel dump import (Phase 5), API-маршруты, фронтенд.

</domain>

<decisions>
## Implementation Decisions

### Порядок сопоставления (matching)
- Шаг 1: точное совпадение по имени (case-insensitive)
- Шаг 2: если не нашли — haversine-расстояние < 15km (только для Cities — у Countries нет координат)
- Шаг 3: если не нашли — чтение JSON-файла ручных переопределений (`region-overrides.json`) если он существует; если нет — пропуск
- Непоставленные регионы — логируются для ручной обработки

### Поведение при повторном запуске
- **Всегда перезаписывать** `etgRegionId` при повторном запуске — детерминированное поведение, никакого скрытого устаревшего состояния
- Скрипт идемпотентен: безопасно запускать повторно после обновления `region-overrides.json`

### Сопоставление стран (Countries)
- Countries не имеют координат в CMS — только сопоставление по имени (шаг 1)
- Haversine-шаг пропускается для Countries — страновые регионы ETG однозначны по названию

### Вывод непоставленных регионов
- Claude's Discretion — формат и место вывода (stdout / файл)

### Claude's Discretion
- Формат вывода непоставленных регионов (stdout JSONL, файл или оба)
- Имплементация haversine (инлайн-формула или библиотека)
- Батчинг `payload.update()` вызовов
- Детали логирования прогресса (счётчики, verbose-режим)
- Структура файла ручных переопределений `region-overrides.json`

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `cms/src/integrations/etg/core/http-client.ts`: `EtgHttpClient` — для скачивания дампа регионов через `POST /api/b2b/v3/region/dump/`
- `cms/src/integrations/etg/config.ts`: `etgConfig` singleton — готовые credentials
- `cms/src/scripts/migrate-airport-relations.ts`: эталонный паттерн скрипта с Payload (`import 'dotenv/config'` → `getPayload({ config })` → `payload.find()` / `payload.update()`)
- `cms/src/seed/run.ts`: паттерн парсинга CLI-аргументов

### Established Patterns
- Скрипты инициализируют Payload через `getPayload({ config })` из `payload.config`
- `import 'dotenv/config'` **первой строкой** — до любого импорта, использующего env vars
- Запуск: `pnpm --filter cms tsx src/integrations/etg/scripts/<script>.ts`
- Логирование: `console.log` с префиксом `[ScriptName]`, emoji для статуса (✅ ⚠️ ✗)

### Integration Points
- Cities: `coordinates.lat` / `coordinates.lon` (не `lng` — важно!)
- ETG group field: `etgRegionId` хранится внутри collapsible-группы "ETG" в Cities и Countries — при `payload.update()` передавать как корневое поле `etgRegionId` (коллапсибл хранится на корне документа согласно [03-02])
- `fzstd` — **ещё не установлен** в `cms/package.json`, Phase 4 должна его добавить

</code_context>

<specifics>
## Specific Ideas

- Скрипт кладётся в `cms/src/integrations/etg/scripts/map-regions.ts` — рядом с `test-connection.ts`
- `region-overrides.json` кладётся рядом со скриптом или в корень `cms/` — Claude решает по удобству
- Запуск: `pnpm --filter cms tsx src/integrations/etg/scripts/map-regions.ts`

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 04-region-mapping*
*Context gathered: 2026-03-08*
