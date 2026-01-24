# Tutu.ru Railways Integration (ЖД билеты)

**Версия архитектуры:** A1  
**Модуль:** Tutu Provider (Railways)  
**Дата:** 2026-01-24  
**Статус:** ⏸️ PLANNED (не реализовано)

---

## ⚠️ ВАЖНО: Этот модуль ещё не реализован

**Статус:** Запланировано, конфигурация подготовлена

### Подготовленная инфраструктура

- ✅ `tutuConfig` в `cms/src/integrations/travelpayouts/config.ts`
- ✅ Базовая инфраструктура (HttpClient, CacheManager, RateLimiter) готова к использованию
- ❌ `TutuProvider` класс не создан
- ❌ API routes не реализованы
- ❌ Types для Railways API не определены

### Что нужно сделать

1. Создать `cms/src/integrations/travelpayouts/providers/tutu/`
   - `index.ts` — TutuProvider класс
   - `types.ts` — типы API
   - `endpoints.ts` — конфигурация эндпоинтов
   - `transformers.ts` — трансформеры ответов

2. Создать API routes в `cms/src/app/api/v1/travelpayouts/railways/`
   - `route.ts` — список направлений
   - `schedule/route.ts` — расписание
   - `stations/route.ts` — автокомплит станций

3. Зарегистрировать провайдер в `cms/src/integrations/travelpayouts/index.ts`

---

## 0. Инструкции для AI-агентов

> **ВАЖНО:** Выполнять после завершения всех задач из `01-CORE-INFRASTRUCTURE.md`

### Зависимости
- ✅ Core инфраструктура (задачи CORE-1 — CORE-10)

### Правила
1. Одна задача = один коммит
2. TypeScript strict mode
3. Тесты обязательны
4. После каждой задачи: `cd cms && pnpm run lint && pnpm test`

---

## 1. Обзор

Интеграция с **Tutu.ru API через Travelpayouts** для получения данных по железнодорожным билетам:

| Функция | Описание |
|---------|----------|
| Популярные направления | ЖД маршруты на основе геолокации |
| Расписание поездов | Актуальное расписание между станциями |
| Поиск станций | Автодополнение названий станций |

---

## 2. API Endpoints

### 2.1 Travelpayouts Trains API

Base URL: `https://suggest.travelpayouts.com` (для autocomplete)  
Base URL: `https://api.travelpayouts.com` (для данных)

| Endpoint | Описание | Rate Limit |
|----------|----------|------------|
| `GET /places2` | Автодополнение станций | 60/мин |
| `GET /v1/railways/directions` | Популярные ЖД направления | 60/мин |
| `GET /v1/railways/schedule` | Расписание поездов | 60/мин |

### 2.2 Альтернативные API (если Travelpayouts ограничен)

> **Примечание:** Если Travelpayouts не предоставляет полный доступ к ЖД данным,
> можно использовать:
> - Tutu.ru Partner API (требует отдельной интеграции)
> - РЖД API (ограниченный доступ)
> - Scraping (не рекомендуется)

### 2.3 Параметры запросов

**Поиск станций:**
- `term` — поисковый запрос
- `locale` — ru, en
- `types[]` — train_station

**Расписание:**
- `origin` — код станции отправления
- `destination` — код станции прибытия
- `date` — дата (YYYY-MM-DD)

---

## 3. Структура файлов

```
cms/src/integrations/travelpayouts/providers/tutu/
├── index.ts            # Основной провайдер
├── types.ts            # Типы API и нормализованные
├── endpoints.ts        # Константы эндпоинтов
└── transformers.ts     # Преобразование ответов API

cms/src/app/api/travelpayouts/railways/
├── route.ts            # GET /api/travelpayouts/railways (общий)
├── directions/
│   └── route.ts        # GET /api/travelpayouts/railways/directions
├── schedule/
│   └── route.ts        # GET /api/travelpayouts/railways/schedule
└── stations/
    └── route.ts        # GET /api/travelpayouts/railways/stations (autocomplete)
```

---

## 4. Задачи

### Задача RAIL-1: Определить типы Tutu/Railways API

**🔗 Зависимости:** Core инфраструктура

**📁 Создать файл:** `cms/src/integrations/travelpayouts/providers/tutu/types.ts`

**📋 Требования:**

```typescript
// cms/src/integrations/travelpayouts/providers/tutu/types.ts

// ============================================
// RAW API RESPONSES
// ============================================

/**
 * Ответ автодополнения станций /places2
 */
export interface StationSuggestResponse {
  results: RawStation[];
}

export interface RawStation {
  id: string;              // Внутренний ID
  type: string;            // train_station, city, etc.
  name: string;            // Название станции
  city_name: string;       // Город
  country_name: string;    // Страна
  code: string;            // Код станции (для запросов)
  coordinates?: {
    lat: number;
    lon: number;
  };
}

/**
 * Ответ популярных направлений
 */
export interface PopularDirectionsResponse {
  success: boolean;
  data: RawRailwayDirection[];
}

export interface RawRailwayDirection {
  origin: string;
  origin_name: string;
  destination: string;
  destination_name: string;
  popularity: number;
  min_price?: number;
  currency?: string;
  duration_avg?: number;   // Средняя продолжительность (минуты)
}

/**
 * Ответ расписания поездов
 */
export interface ScheduleResponse {
  success: boolean;
  data: RawTrain[];
  meta?: {
    origin: string;
    destination: string;
    date: string;
  };
}

export interface RawTrain {
  train_number: string;
  train_name?: string;
  train_type: string;      // Скорый, Фирменный, etc.
  carrier: string;         // Перевозчик
  
  origin: string;
  origin_name: string;
  departure_time: string;  // HH:mm
  departure_date: string;  // YYYY-MM-DD
  
  destination: string;
  destination_name: string;
  arrival_time: string;    // HH:mm
  arrival_date: string;    // YYYY-MM-DD
  
  duration: number;        // Минуты
  
  // Наличие мест и цены
  seats?: RawSeatInfo[];
}

export interface RawSeatInfo {
  carriage_type: string;   // platzkart, kupe, sv, sitting
  carriage_name: string;   // Плацкарт, Купе, СВ, Сидячий
  price: number;
  currency: string;
  seats_available: number;
}

// ============================================
// ПАРАМЕТРЫ ЗАПРОСОВ
// ============================================

/**
 * Параметры поиска станций
 */
export interface StationSearchParams {
  query: string;           // Поисковый запрос
  limit?: number;          // Лимит результатов (default: 10)
}

/**
 * Параметры расписания
 */
export interface ScheduleSearchParams {
  origin: string;          // Код станции отправления
  destination: string;     // Код станции прибытия
  date: string;            // YYYY-MM-DD
  currency?: string;       // RUB (default)
}

/**
 * Параметры популярных направлений
 */
export interface RailwayDirectionsParams {
  origin?: string;         // Код станции/города (опционально, по гео)
  limit?: number;          // default: 10
}

/**
 * Контекст геолокации
 */
export interface GeoContext {
  visitorCity?: string;    // IATA код города посетителя
  visitorCountry?: string; // ISO код страны
}

// ============================================
// НОРМАЛИЗОВАННЫЕ ТИПЫ (для Frontend)
// ============================================

/**
 * Нормализованная станция
 */
export interface NormalizedStation {
  id: string;
  code: string;
  name: string;
  city: string;
  country: string;
  type: 'station' | 'city';
  coordinates?: {
    lat: number;
    lng: number;
  };
}

/**
 * Нормализованное ЖД направление
 */
export interface NormalizedRailwayDirection {
  id: string;
  origin: string;
  originName: string;
  destination: string;
  destinationName: string;
  popularity: number;
  minPrice: number | null;
  currency: string;
  avgDuration: number | null;  // Минуты
  bookingUrl: string;
  fetchedAt: Date;
}

/**
 * Нормализованный поезд
 */
export interface NormalizedTrain {
  id: string;
  
  // Информация о поезде
  trainNumber: string;
  trainName: string | null;
  trainType: string;
  carrier: string;
  
  // Маршрут
  origin: string;
  originName: string;
  destination: string;
  destinationName: string;
  
  // Время
  departureTime: string;    // ISO datetime
  arrivalTime: string;      // ISO datetime
  duration: number;         // Минуты
  
  // Места и цены
  seats: NormalizedSeatInfo[];
  minPrice: number | null;
  currency: string;
  
  // Ссылки
  bookingUrl: string;
  
  // Метаданные
  fetchedAt: Date;
}

/**
 * Нормализованная информация о местах
 */
export interface NormalizedSeatInfo {
  type: 'platzkart' | 'kupe' | 'sv' | 'sitting' | 'other';
  name: string;
  price: number;
  currency: string;
  available: number;
}

/**
 * Маппинг типов вагонов
 */
export const CARRIAGE_TYPE_MAP: Record<string, NormalizedSeatInfo['type']> = {
  platzkart: 'platzkart',
  плацкарт: 'platzkart',
  kupe: 'kupe',
  купе: 'kupe',
  sv: 'sv',
  св: 'sv',
  люкс: 'sv',
  sitting: 'sitting',
  сидячий: 'sitting',
};
```

**✅ Критерии завершения:**
- [ ] Все типы определены
- [ ] Маппинг типов вагонов заполнен
- [ ] `pnpm run lint` — без ошибок

---

### Задача RAIL-2: Константы эндпоинтов

**🔗 Зависимости:** RAIL-1

**📁 Создать файл:** `cms/src/integrations/travelpayouts/providers/tutu/endpoints.ts`

**📋 Требования:**

```typescript
// cms/src/integrations/travelpayouts/providers/tutu/endpoints.ts

/**
 * Эндпоинты Tutu/Railways API
 */
export const TUTU_ENDPOINTS = {
  // Автодополнение (suggest.travelpayouts.com)
  STATION_SUGGEST: '/places2',
  
  // Данные (api.travelpayouts.com)
  POPULAR_DIRECTIONS: '/v1/railways/directions',
  SCHEDULE: '/v1/railways/schedule',
} as const;

export type TutuEndpoint = typeof TUTU_ENDPOINTS[keyof typeof TUTU_ENDPOINTS];

/**
 * Базовые URL
 */
export const BASE_URLS = {
  SUGGEST: 'https://suggest.travelpayouts.com',
  DATA: 'https://api.travelpayouts.com',
} as const;

/**
 * Дефолтные значения
 */
export const DEFAULTS = {
  CURRENCY: 'RUB',
  LIMIT: 10,
  STATION_LIMIT: 10,
} as const;

/**
 * Маппинг городов на ЖД станции
 * IATA код города → код ЖД станции
 */
export const CITY_TO_STATION: Record<string, string> = {
  MOW: '2000000',  // Москва (все вокзалы)
  LED: '2004000',  // Санкт-Петербург
  KZN: '2060000',  // Казань
  EKB: '2000001',  // Екатеринбург (примерный код)
  NJC: '2010000',  // Нижний Новгород
  AER: '2060600',  // Сочи/Адлер
  KRR: '2060050',  // Краснодар
  ROV: '2060100',  // Ростов-на-Дону
  SVX: '2000001',  // Екатеринбург
  OVB: '2044000',  // Новосибирск
  VOZ: '2020000',  // Воронеж
  UFA: '2000700',  // Уфа
  SAM: '2040000',  // Самара
};

/**
 * Получить код станции по IATA коду города
 */
export function getStationCode(cityIata: string): string | undefined {
  return CITY_TO_STATION[cityIata.toUpperCase()];
}

/**
 * Генерация ссылки на бронирование Tutu.ru
 */
export function buildTutuBookingUrl(
  origin: string,
  destination: string,
  date: string
): string {
  const baseUrl = 'https://www.tutu.ru/poezda/rasp_d.php';
  const url = new URL(baseUrl);
  
  url.searchParams.set('st1', origin);
  url.searchParams.set('st2', destination);
  url.searchParams.set('date', date);
  
  return url.toString();
}
```

**✅ Критерии завершения:**
- [ ] Все эндпоинты определены
- [ ] Маппинг городов на станции заполнен
- [ ] `buildTutuBookingUrl` генерирует корректные URL
- [ ] `pnpm run lint` — без ошибок

---

### Задача RAIL-3: Трансформеры

**🔗 Зависимости:** RAIL-1, RAIL-2

**📁 Создать файл:** `cms/src/integrations/travelpayouts/providers/tutu/transformers.ts`

**📋 Требования:**

```typescript
// cms/src/integrations/travelpayouts/providers/tutu/transformers.ts

import { buildTutuBookingUrl } from './endpoints';
import { CARRIAGE_TYPE_MAP } from './types';
import type {
  RawStation,
  RawRailwayDirection,
  RawTrain,
  RawSeatInfo,
  NormalizedStation,
  NormalizedRailwayDirection,
  NormalizedTrain,
  NormalizedSeatInfo,
} from './types';

/**
 * Генерировать уникальный ID для направления
 */
function generateDirectionId(origin: string, destination: string): string {
  return `rail-${origin}-${destination}`.toLowerCase();
}

/**
 * Генерировать уникальный ID для поезда
 */
function generateTrainId(
  trainNumber: string,
  origin: string,
  destination: string,
  departureDate: string
): string {
  return `train-${trainNumber}-${origin}-${destination}-${departureDate}`.toLowerCase();
}

/**
 * Трансформировать станцию
 */
export function transformStation(raw: RawStation): NormalizedStation {
  return {
    id: raw.id,
    code: raw.code,
    name: raw.name,
    city: raw.city_name,
    country: raw.country_name,
    type: raw.type === 'train_station' ? 'station' : 'city',
    coordinates: raw.coordinates ? {
      lat: raw.coordinates.lat,
      lng: raw.coordinates.lon,
    } : undefined,
  };
}

/**
 * Трансформировать массив станций
 */
export function transformStations(raw: RawStation[]): NormalizedStation[] {
  return raw
    .filter(s => s.type === 'train_station' || s.type === 'city')
    .map(transformStation);
}

/**
 * Трансформировать ЖД направление
 */
export function transformRailwayDirection(
  raw: RawRailwayDirection
): NormalizedRailwayDirection {
  const now = new Date();
  const today = now.toISOString().split('T')[0];
  
  return {
    id: generateDirectionId(raw.origin, raw.destination),
    origin: raw.origin,
    originName: raw.origin_name,
    destination: raw.destination,
    destinationName: raw.destination_name,
    popularity: raw.popularity,
    minPrice: raw.min_price ?? null,
    currency: raw.currency || 'RUB',
    avgDuration: raw.duration_avg ?? null,
    bookingUrl: buildTutuBookingUrl(raw.origin, raw.destination, today),
    fetchedAt: now,
  };
}

/**
 * Трансформировать массив направлений
 */
export function transformRailwayDirections(
  raw: RawRailwayDirection[]
): NormalizedRailwayDirection[] {
  return raw
    .map(transformRailwayDirection)
    .sort((a, b) => b.popularity - a.popularity);
}

/**
 * Трансформировать информацию о местах
 */
export function transformSeatInfo(raw: RawSeatInfo): NormalizedSeatInfo {
  const typeKey = raw.carriage_type.toLowerCase();
  const type = CARRIAGE_TYPE_MAP[typeKey] || 'other';
  
  return {
    type,
    name: raw.carriage_name,
    price: raw.price,
    currency: raw.currency,
    available: raw.seats_available,
  };
}

/**
 * Трансформировать поезд
 */
export function transformTrain(raw: RawTrain): NormalizedTrain {
  const now = new Date();
  
  // Собрать datetime из даты и времени
  const departureTime = `${raw.departure_date}T${raw.departure_time}:00`;
  const arrivalTime = `${raw.arrival_date}T${raw.arrival_time}:00`;
  
  // Трансформировать места
  const seats = (raw.seats || []).map(transformSeatInfo);
  
  // Найти минимальную цену
  const prices = seats.map(s => s.price).filter(p => p > 0);
  const minPrice = prices.length > 0 ? Math.min(...prices) : null;
  const currency = seats[0]?.currency || 'RUB';

  return {
    id: generateTrainId(raw.train_number, raw.origin, raw.destination, raw.departure_date),
    
    trainNumber: raw.train_number,
    trainName: raw.train_name || null,
    trainType: raw.train_type,
    carrier: raw.carrier,
    
    origin: raw.origin,
    originName: raw.origin_name,
    destination: raw.destination,
    destinationName: raw.destination_name,
    
    departureTime,
    arrivalTime,
    duration: raw.duration,
    
    seats,
    minPrice,
    currency,
    
    bookingUrl: buildTutuBookingUrl(raw.origin, raw.destination, raw.departure_date),
    
    fetchedAt: now,
  };
}

/**
 * Трансформировать массив поездов
 */
export function transformTrains(raw: RawTrain[]): NormalizedTrain[] {
  return raw
    .map(transformTrain)
    .sort((a, b) => a.departureTime.localeCompare(b.departureTime));
}

/**
 * Форматировать продолжительность в человекочитаемый вид
 */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  
  if (hours === 0) {
    return `${mins} мин`;
  }
  
  if (mins === 0) {
    return `${hours} ч`;
  }
  
  return `${hours} ч ${mins} мин`;
}
```

**✅ Критерии завершения:**
- [ ] Все трансформеры реализованы
- [ ] Сортировка направлений по популярности
- [ ] Сортировка поездов по времени отправления
- [ ] `pnpm run lint` — без ошибок

---

### Задача RAIL-4: Tutu Provider

**🔗 Зависимости:** RAIL-1, RAIL-2, RAIL-3

**📁 Создать файл:** `cms/src/integrations/travelpayouts/providers/tutu/index.ts`

**📋 Требования:**

```typescript
// cms/src/integrations/travelpayouts/providers/tutu/index.ts

import { BaseProvider } from '../base-provider';
import { tutuConfig } from '../../config';
import { HttpClient } from '../../core/http-client';
import { TUTU_ENDPOINTS, BASE_URLS, DEFAULTS, getStationCode } from './endpoints';
import {
  transformStations,
  transformRailwayDirections,
  transformTrains,
} from './transformers';
import type {
  StationSearchParams,
  ScheduleSearchParams,
  RailwayDirectionsParams,
  GeoContext,
  StationSuggestResponse,
  PopularDirectionsResponse,
  ScheduleResponse,
  NormalizedStation,
  NormalizedRailwayDirection,
  NormalizedTrain,
} from './types';
import type { ApiResponse } from '../../types';

export class TutuProvider extends BaseProvider {
  private suggestClient: HttpClient;

  constructor() {
    super(tutuConfig);
    
    // Отдельный клиент для suggest API (другой base URL)
    this.suggestClient = new HttpClient({
      ...tutuConfig,
      baseUrl: BASE_URLS.SUGGEST,
    });
  }

  get name(): string {
    return 'tutu';
  }

  /**
   * Автодополнение станций
   * Используется для поиска станций по названию
   */
  async searchStations(
    params: StationSearchParams
  ): Promise<ApiResponse<NormalizedStation[]>> {
    const requestId = `${this.name}-stations-${Date.now()}`;
    const startTime = Date.now();

    try {
      const response = await this.suggestClient.request<StationSuggestResponse>(
        TUTU_ENDPOINTS.STATION_SUGGEST,
        {
          params: {
            term: params.query,
            locale: 'ru',
            'types[]': 'train_station',
            limit: params.limit || DEFAULTS.STATION_LIMIT,
          },
        }
      );

      const stations = transformStations(response.data.results || []);

      return {
        success: true,
        data: stations,
        meta: {
          requestId,
          duration: Date.now() - startTime,
          fromCache: false,
          provider: this.name,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: {
          code: 'STATION_SEARCH_FAILED',
          message: error instanceof Error ? error.message : 'Unknown error',
        },
        meta: {
          requestId,
          duration: Date.now() - startTime,
          fromCache: false,
          provider: this.name,
        },
      };
    }
  }

  /**
   * Получить популярные ЖД направления
   * Персонализация на основе геолокации
   */
  async getPopularDirections(
    params: RailwayDirectionsParams,
    geoContext?: GeoContext
  ): Promise<ApiResponse<NormalizedRailwayDirection[]>> {
    // Определить origin: из параметра или по геолокации
    let origin = params.origin;
    
    if (!origin && geoContext?.visitorCity) {
      origin = getStationCode(geoContext.visitorCity);
    }
    
    if (!origin) {
      // Дефолт: Москва
      origin = getStationCode('MOW');
    }

    return this.cachedRequest<PopularDirectionsResponse, NormalizedRailwayDirection[]>(
      TUTU_ENDPOINTS.POPULAR_DIRECTIONS,
      {
        origin,
        limit: params.limit || DEFAULTS.LIMIT,
      },
      'railways.directions.popular',
      (raw) => {
        const directions = transformRailwayDirections(raw.data || []);
        return directions.slice(0, params.limit || DEFAULTS.LIMIT);
      }
    );
  }

  /**
   * Получить расписание поездов
   */
  async getSchedule(
    params: ScheduleSearchParams
  ): Promise<ApiResponse<NormalizedTrain[]>> {
    return this.cachedRequest<ScheduleResponse, NormalizedTrain[]>(
      TUTU_ENDPOINTS.SCHEDULE,
      {
        origin: params.origin,
        destination: params.destination,
        date: params.date,
        currency: params.currency || DEFAULTS.CURRENCY,
      },
      'railways.schedule',
      (raw) => transformTrains(raw.data || [])
    );
  }

  /**
   * Получить персонализированные направления
   * Автоматически определяет станцию по геолокации
   */
  async getPersonalizedDirections(
    geoContext: GeoContext,
    limit: number = 10
  ): Promise<ApiResponse<NormalizedRailwayDirection[]>> {
    return this.getPopularDirections({ limit }, geoContext);
  }

  /**
   * Преобразовать IATA код города в код станции
   */
  getStationCodeByCity(cityIata: string): string | undefined {
    return getStationCode(cityIata);
  }
}

// Singleton instance
export const tutuProvider = new TutuProvider();

// Re-export types
export * from './types';
```

**✅ Критерии завершения:**
- [ ] Все методы реализованы
- [ ] Отдельный HttpClient для suggest API
- [ ] Маппинг IATA → код станции работает
- [ ] `pnpm run lint` — без ошибок

---

### Задача RAIL-5: API Route — популярные направления

**🔗 Зависимости:** RAIL-4

**📁 Создать файл:** `cms/src/app/api/travelpayouts/railways/directions/route.ts`

**📋 Требования:**

```typescript
// cms/src/app/api/travelpayouts/railways/directions/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { tutuProvider } from '@/integrations/travelpayouts/providers/tutu';
import { parseGeoHeaders, getCityFromGeo } from '@/integrations/travelpayouts/utils/geo';

export const dynamic = 'force-dynamic';

/**
 * GET /api/travelpayouts/railways/directions
 * 
 * Популярные ЖД направления с персонализацией по геолокации.
 * 
 * Query params:
 * - origin: код станции (опционально, определяется по гео)
 * - limit: number (default: 10)
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const geo = parseGeoHeaders(request.headers);
  
  const origin = searchParams.get('origin') || undefined;
  const limit = searchParams.get('limit') 
    ? parseInt(searchParams.get('limit')!, 10) 
    : 10;

  console.log(`[railways/directions] Request from ${geo.ip} (${geo.country}): origin=${origin || 'auto'}`);

  const result = await tutuProvider.getPopularDirections(
    { origin, limit },
    { visitorCity: getCityFromGeo(geo), visitorCountry: geo.country }
  );

  if (!result.success) {
    return NextResponse.json(result, { status: 500 });
  }

  // Добавить метаданные о геолокации
  return NextResponse.json({
    ...result,
    geo: {
      detected: !searchParams.get('origin'),
      visitorCity: geo.city,
      visitorCountry: geo.country,
    },
  }, {
    headers: {
      'Cache-Control': 'public, s-maxage=43200, stale-while-revalidate=86400',
    },
  });
}
```

**✅ Критерии завершения:**
- [ ] Endpoint работает
- [ ] Автоопределение по геолокации
- [ ] Cache-Control установлен
- [ ] `pnpm run lint` — без ошибок

---

### Задача RAIL-6: API Route — расписание

**🔗 Зависимости:** RAIL-4

**📁 Создать файл:** `cms/src/app/api/travelpayouts/railways/schedule/route.ts`

**📋 Требования:**

```typescript
// cms/src/app/api/travelpayouts/railways/schedule/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { tutuProvider } from '@/integrations/travelpayouts/providers/tutu';

export const dynamic = 'force-dynamic';

/**
 * GET /api/travelpayouts/railways/schedule
 * 
 * Расписание поездов между станциями.
 * 
 * Query params:
 * - origin (required): код станции отправления
 * - destination (required): код станции прибытия
 * - date (required): YYYY-MM-DD
 * - currency: RUB (default)
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const origin = searchParams.get('origin');
  const destination = searchParams.get('destination');
  const date = searchParams.get('date');

  // Валидация
  if (!origin || !destination || !date) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'MISSING_PARAMS',
          message: 'Parameters "origin", "destination", and "date" are required',
        },
      },
      { status: 400 }
    );
  }

  // Валидация формата даты
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(date)) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INVALID_DATE',
          message: 'Date must be in YYYY-MM-DD format',
        },
      },
      { status: 400 }
    );
  }

  const result = await tutuProvider.getSchedule({
    origin,
    destination,
    date,
    currency: searchParams.get('currency') || 'RUB',
  });

  if (!result.success) {
    return NextResponse.json(result, { status: 500 });
  }

  // Добавить статистику
  const trains = result.data || [];
  const prices = trains
    .map(t => t.minPrice)
    .filter((p): p is number => p !== null);

  const stats = {
    totalTrains: trains.length,
    minPrice: prices.length > 0 ? Math.min(...prices) : null,
    maxPrice: prices.length > 0 ? Math.max(...prices) : null,
    departureTimes: {
      earliest: trains[0]?.departureTime || null,
      latest: trains[trains.length - 1]?.departureTime || null,
    },
  };

  return NextResponse.json({
    ...result,
    stats,
  }, {
    headers: {
      'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600',
    },
  });
}
```

**✅ Критерии завершения:**
- [ ] Endpoint работает
- [ ] Валидация параметров
- [ ] Статистика добавлена
- [ ] `pnpm run lint` — без ошибок

---

### Задача RAIL-7: API Route — поиск станций

**🔗 Зависимости:** RAIL-4

**📁 Создать файл:** `cms/src/app/api/travelpayouts/railways/stations/route.ts`

**📋 Требования:**

```typescript
// cms/src/app/api/travelpayouts/railways/stations/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { tutuProvider } from '@/integrations/travelpayouts/providers/tutu';

export const dynamic = 'force-dynamic';

/**
 * GET /api/travelpayouts/railways/stations
 * 
 * Автодополнение станций по названию.
 * Используется для поисковых форм.
 * 
 * Query params:
 * - q (required): поисковый запрос
 * - limit: number (default: 10)
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const query = searchParams.get('q');

  if (!query || query.length < 2) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'QUERY_TOO_SHORT',
          message: 'Query must be at least 2 characters',
        },
      },
      { status: 400 }
    );
  }

  const limit = searchParams.get('limit') 
    ? parseInt(searchParams.get('limit')!, 10) 
    : 10;

  const result = await tutuProvider.searchStations({
    query,
    limit,
  });

  if (!result.success) {
    return NextResponse.json(result, { status: 500 });
  }

  return NextResponse.json(result, {
    headers: {
      'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
    },
  });
}
```

**✅ Критерии завершения:**
- [ ] Endpoint работает
- [ ] Минимальная длина запроса проверяется
- [ ] Долгий TTL кеша (станции редко меняются)
- [ ] `pnpm run lint` — без ошибок

---

### Задача RAIL-8: Общий API Route

**🔗 Зависимости:** RAIL-5, RAIL-6, RAIL-7

**📁 Создать файл:** `cms/src/app/api/travelpayouts/railways/route.ts`

**📋 Требования:**

```typescript
// cms/src/app/api/travelpayouts/railways/route.ts

import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * GET /api/travelpayouts/railways
 * 
 * Информационный endpoint со списком доступных ресурсов.
 */
export async function GET(_request: NextRequest) {
  return NextResponse.json({
    success: true,
    data: {
      endpoints: [
        {
          path: '/api/travelpayouts/railways/directions',
          method: 'GET',
          description: 'Популярные ЖД направления',
          params: ['origin?', 'limit?'],
        },
        {
          path: '/api/travelpayouts/railways/schedule',
          method: 'GET',
          description: 'Расписание поездов',
          params: ['origin', 'destination', 'date', 'currency?'],
        },
        {
          path: '/api/travelpayouts/railways/stations',
          method: 'GET',
          description: 'Поиск станций (автодополнение)',
          params: ['q', 'limit?'],
        },
      ],
    },
  });
}
```

**✅ Критерии завершения:**
- [ ] Endpoint возвращает документацию
- [ ] `pnpm run lint` — без ошибок

---

### Задача RAIL-9: Зарегистрировать провайдер

**🔗 Зависимости:** RAIL-4

**📁 Изменить файл:** `cms/src/integrations/travelpayouts/index.ts`

**📋 Требования:**

Добавить экспорт и регистрацию:

```typescript
// Добавить в экспорты
export { tutuProvider, TutuProvider } from './providers/tutu';

// Добавить регистрацию
import { tutuProvider } from './providers/tutu';
providerRegistry.register(tutuProvider);
```

**✅ Критерии завершения:**
- [ ] Провайдер экспортируется
- [ ] Провайдер зарегистрирован
- [ ] `pnpm run lint` — без ошибок

---

### Задача RAIL-10: Unit-тесты

**🔗 Зависимости:** RAIL-9

**📁 Создать файлы:**
```
cms/tests/unit/travelpayouts/tutu/transformers.spec.ts
cms/tests/unit/travelpayouts/tutu/endpoints.spec.ts
```

**📋 Требования:**

```typescript
// cms/tests/unit/travelpayouts/tutu/transformers.spec.ts

import { describe, it, expect } from 'vitest';
import {
  transformStation,
  transformRailwayDirections,
  transformTrain,
  formatDuration,
} from '@/integrations/travelpayouts/providers/tutu/transformers';
import type { RawStation, RawRailwayDirection, RawTrain } from '@/integrations/travelpayouts/providers/tutu/types';

describe('Tutu Transformers', () => {
  describe('transformStation', () => {
    it('should transform raw station to normalized format', () => {
      const raw: RawStation = {
        id: '123',
        type: 'train_station',
        name: 'Москва Казанская',
        city_name: 'Москва',
        country_name: 'Россия',
        code: '2000000',
        coordinates: { lat: 55.7558, lon: 37.6173 },
      };

      const result = transformStation(raw);

      expect(result.id).toBe('123');
      expect(result.code).toBe('2000000');
      expect(result.name).toBe('Москва Казанская');
      expect(result.city).toBe('Москва');
      expect(result.type).toBe('station');
      expect(result.coordinates?.lat).toBe(55.7558);
    });
  });

  describe('transformRailwayDirections', () => {
    it('should sort directions by popularity', () => {
      const raw: RawRailwayDirection[] = [
        { origin: 'A', origin_name: 'A', destination: 'B', destination_name: 'B', popularity: 50 },
        { origin: 'A', origin_name: 'A', destination: 'C', destination_name: 'C', popularity: 100 },
        { origin: 'A', origin_name: 'A', destination: 'D', destination_name: 'D', popularity: 75 },
      ];

      const result = transformRailwayDirections(raw);

      expect(result[0].destination).toBe('C');
      expect(result[1].destination).toBe('D');
      expect(result[2].destination).toBe('B');
    });
  });

  describe('formatDuration', () => {
    it('should format minutes only', () => {
      expect(formatDuration(45)).toBe('45 мин');
    });

    it('should format hours only', () => {
      expect(formatDuration(120)).toBe('2 ч');
    });

    it('should format hours and minutes', () => {
      expect(formatDuration(150)).toBe('2 ч 30 мин');
    });
  });
});
```

```typescript
// cms/tests/unit/travelpayouts/tutu/endpoints.spec.ts

import { describe, it, expect } from 'vitest';
import { getStationCode, buildTutuBookingUrl } from '@/integrations/travelpayouts/providers/tutu/endpoints';

describe('Tutu Endpoints', () => {
  describe('getStationCode', () => {
    it('should return station code for known city', () => {
      expect(getStationCode('MOW')).toBe('2000000');
      expect(getStationCode('LED')).toBe('2004000');
    });

    it('should return undefined for unknown city', () => {
      expect(getStationCode('XXX')).toBeUndefined();
    });

    it('should be case insensitive', () => {
      expect(getStationCode('mow')).toBe('2000000');
    });
  });

  describe('buildTutuBookingUrl', () => {
    it('should build correct URL', () => {
      const url = buildTutuBookingUrl('2000000', '2004000', '2026-02-01');
      
      expect(url).toContain('tutu.ru');
      expect(url).toContain('st1=2000000');
      expect(url).toContain('st2=2004000');
      expect(url).toContain('date=2026-02-01');
    });
  });
});
```

**✅ Критерии завершения:**
- [ ] Тесты для трансформеров написаны
- [ ] Тесты для endpoints написаны
- [ ] `pnpm test` — все тесты проходят

---

### Задача RAIL-11: Frontend API клиент

**🔗 Зависимости:** RAIL-5 — RAIL-8

**📁 Создать файл:** `frontend/src/lib/api/railways.ts`

**📋 Требования:**

```typescript
// frontend/src/lib/api/railways.ts

const API_BASE = import.meta.env.VITE_CMS_URL || 'http://localhost:3000';

// ============================================
// TYPES
// ============================================

export interface NormalizedStation {
  id: string;
  code: string;
  name: string;
  city: string;
  country: string;
  type: 'station' | 'city';
  coordinates?: {
    lat: number;
    lng: number;
  };
}

export interface NormalizedRailwayDirection {
  id: string;
  origin: string;
  originName: string;
  destination: string;
  destinationName: string;
  popularity: number;
  minPrice: number | null;
  currency: string;
  avgDuration: number | null;
  bookingUrl: string;
  fetchedAt: string;
}

export interface NormalizedTrain {
  id: string;
  trainNumber: string;
  trainName: string | null;
  trainType: string;
  carrier: string;
  origin: string;
  originName: string;
  destination: string;
  destinationName: string;
  departureTime: string;
  arrivalTime: string;
  duration: number;
  seats: SeatInfo[];
  minPrice: number | null;
  currency: string;
  bookingUrl: string;
  fetchedAt: string;
}

export interface SeatInfo {
  type: 'platzkart' | 'kupe' | 'sv' | 'sitting' | 'other';
  name: string;
  price: number;
  currency: string;
  available: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
  meta?: { fromCache: boolean; duration: number };
}

// ============================================
// API FUNCTIONS
// ============================================

async function fetchApi<T>(endpoint: string, params?: Record<string, string | number | undefined>): Promise<ApiResponse<T>> {
  const url = new URL(`${API_BASE}/api/travelpayouts${endpoint}`);
  
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    });
  }

  const response = await fetch(url.toString());
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: { code: 'UNKNOWN', message: response.statusText } }));
    return { success: false, ...error };
  }

  return response.json();
}

/**
 * Поиск станций (автодополнение)
 */
export async function searchStations(query: string, limit?: number): Promise<ApiResponse<NormalizedStation[]>> {
  return fetchApi<NormalizedStation[]>('/railways/stations', { q: query, limit });
}

/**
 * Популярные ЖД направления
 */
export async function getPopularDirections(params?: {
  origin?: string;
  limit?: number;
}): Promise<ApiResponse<NormalizedRailwayDirection[]> & { geo?: { detected: boolean } }> {
  return fetchApi('/railways/directions', params);
}

/**
 * Расписание поездов
 */
export async function getSchedule(params: {
  origin: string;
  destination: string;
  date: string;
  currency?: string;
}): Promise<ApiResponse<NormalizedTrain[]> & { stats?: { totalTrains: number; minPrice: number | null } }> {
  return fetchApi('/railways/schedule', params);
}

/**
 * Форматировать продолжительность
 */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  
  if (hours === 0) return `${mins} мин`;
  if (mins === 0) return `${hours} ч`;
  return `${hours} ч ${mins} мин`;
}

/**
 * Форматировать тип вагона
 */
export function formatCarriageType(type: SeatInfo['type']): string {
  const names: Record<SeatInfo['type'], string> = {
    platzkart: 'Плацкарт',
    kupe: 'Купе',
    sv: 'СВ',
    sitting: 'Сидячий',
    other: 'Другой',
  };
  return names[type] || type;
}
```

**✅ Критерии завершения:**
- [ ] Все API функции реализованы
- [ ] Хелперы для форматирования добавлены
- [ ] `cd frontend && pnpm run check` — без ошибок

---

## 5. Порядок выполнения

```
RAIL-1 (типы) ─── RAIL-2 (endpoints)
      │                  │
      └────────┬─────────┘
               │
          RAIL-3 (transformers)
               │
               ▼
          RAIL-4 (provider)
               │
     ┌─────────┼─────────┬─────────┐
     ▼         ▼         ▼         ▼
 RAIL-5    RAIL-6    RAIL-7    RAIL-8
(directions)(schedule)(stations)(info)
     │         │         │         │
     └─────────┴─────────┴─────────┘
                    │
                    ▼
              RAIL-9 (register)
                    │
                    ▼
             RAIL-10 (tests)
                    │
                    ▼
             RAIL-11 (frontend)
```

---

## 6. Примечания по API

### 6.1 Ограничения Travelpayouts Railways API

> **ВАЖНО:** На момент составления документа точные эндпоинты ЖД API 
> Travelpayouts требуют уточнения. Возможные варианты:
>
> 1. **Travelpayouts Trains API** — если доступен
> 2. **Tutu.ru Partner API** — требует отдельного договора
> 3. **Заглушки с mock-данными** — для разработки

### 6.2 Fallback стратегия

Если API недоступен, провайдер должен:
1. Вернуть пустой массив (не ошибку)
2. Залогировать проблему
3. Использовать stale данные из кеша (если есть)

### 6.3 Расширение маппинга городов

Маппинг `CITY_TO_STATION` в `endpoints.ts` необходимо расширять по мере необходимости. Коды станций можно получить через suggest API.

---

## 7. Чеклист для супервизора

### Перед началом
- [ ] Core инфраструктура (01-CORE) полностью завершена
- [ ] Уточнить доступность Railways API в Travelpayouts

### После каждой задачи
- [ ] `pnpm run lint` проходит
- [ ] Тесты проходят
- [ ] Code review

### После завершения Railways
- [ ] Все 11 задач выполнены
- [ ] Endpoints отвечают (или graceful fallback)
- [ ] Автодополнение станций работает
- [ ] Кеширование работает
- [ ] Frontend клиент протестирован
