# ETG Integration

Интеграция с Emerging Travel Group (ETG) API для поиска и бронирования отелей.

## Структура

```
etg/
├── core/
│   └── http-client.ts    # HTTP клиент с авторизацией
├── matchers/
│   └── region-matcher.ts # Сопоставление регионов ETG с Cities/Countries
├── scripts/
│   └── import-regions.ts # Скрипт импорта регионов
├── types/
│   └── region.ts         # Типы для region dump
├── utils/
│   ├── batch-processor.ts   # Пакетная обработка
│   ├── dump-downloader.ts   # Загрузка дампов
│   ├── jsonl-parser.ts      # Парсер JSONL
│   └── zstd-decompressor.ts # Декомпрессия zstd
├── config.ts             # Конфигурация ETG
├── index.ts              # Публичный API
└── types.ts              # Общие типы
```

## Импорт регионов

### Запуск

```bash
cd cms
pnpm etg:import-regions
```

### Логика сопоставления (Matching)

ETG regions dump содержит ~50K регионов. Мы сопоставляем только типы `City` и `Country`.

#### Cities (приоритет сопоставления)

1. **IATA код** (primary): ETG `region.iata` → Cities `iataCode`
2. **Имя + страна** (fallback): ETG `region.name.ru` + `region.country_code` → Cities `name` + `countryCode`

Все сравнения регистронезависимые.

#### Countries

- **ISO код**: ETG `region.country_code` → Countries `isoCode`

#### Пропускаемые типы

- Airport
- Neighborhood  
- Point of Interest
- Province (State)
- Multi-City (Vicinity)
- Любые неизвестные типы

### Результат импорта

После успешного импорта:
- Поле `hotels.etgRegionId` заполняется в Cities и Countries
- Несопоставленные регионы сохраняются в `cms/logs/unmatched-etg-regions.json`

### Идемпотентность

Скрипт идемпотентен — повторный запуск обновляет существующие записи без дублирования.

### Обработка несопоставленных регионов

Если город из ETG не сопоставился:

1. Проверьте `cms/logs/unmatched-etg-regions.json`
2. Возможные причины:
   - Город отсутствует в нашей базе Cities
   - Нет IATA кода и имя не совпадает (разное написание)
   - Неверный `countryCode` в нашей базе

Для добавления недостающих городов:
1. Добавьте город в коллекцию Cities через Payload Admin
2. Перезапустите `pnpm etg:import-regions`

## Конфигурация

Переменные окружения (`.env`):

```env
ETG_KEY_ID=your_key_id
ETG_API_KEY=your_api_key
ETG_BASE_URL=https://api.worldota.net  # Production (Test key works here, not on sandbox)
ETG_MARKER=your_affiliate_marker       # Optional for dump imports, required for affiliate URLs
```

## API Endpoints

- **Production:** `https://api.worldota.net` (Test key type works here)
- **Sandbox:** `https://api-sandbox.worldota.net` (Only for Sandbox key type)

> Note: Despite the name "Test key", it only works on the production endpoint.
> The sandbox endpoint requires a separate "Sandbox" key type.

## API Reference

### DumpDownloader

```typescript
import { DumpDownloader } from './utils/dump-downloader'
import { EtgHttpClient } from './core/http-client'

const client = new EtgHttpClient(config)
const downloader = new DumpDownloader(client)

// Скачать регионы
for await (const region of downloader.downloadRegions()) {
  console.log(region.id, region.name.ru)
}

// Скачать отели (с локалью)
for await (const hotel of downloader.downloadHotels('ru')) {
  console.log(hotel.id, hotel.name)
}
```

### RegionMatcher

```typescript
import { RegionMatcher } from './matchers/region-matcher'

const matcher = new RegionMatcher(cities, countries)
const result = matcher.matchAll(regions)

console.log(result.matched.cities.length)    // сопоставленные города
console.log(result.unmatched.cities.length)  // несопоставленные
```
