# Hotellook Integration (Архив)

**Версия архитектуры:** A1  
**Статус:** ⏸️ Отложено  
**Дата архивации:** 2026-01-05

---

> **ПРИМЕЧАНИЕ:** Этот документ заархивирован. Интеграция с Hotellook отложена на неопределённый срок.
> При возобновлении работы — актуализировать API endpoints и типы.

---

## 1. Обзор

Интеграция с Hotellook API для получения данных по отелям:
- 🏨 Поиск отелей
- 💰 Цены и доступность
- 📋 Детали отеля

---

## 2. API Endpoints (Hotellook)

| Endpoint | Метод | Описание | Rate Limit |
|----------|-------|----------|------------|
| `/search/start` | GET | Начать поиск | 100/мин |
| `/search/results` | GET | Результаты поиска | 100/мин |
| `/lookup` | GET | Поиск отеля по названию | 100/мин |
| `/static/hotels` | GET | Статика отелей | 50/мин |

---

## 3. Типы данных

### 3.1 Параметры поиска

```typescript
interface HotelSearchParams {
  cityId: string;           // ID города в системе Hotellook
  checkIn: string;          // YYYY-MM-DD
  checkOut: string;         // YYYY-MM-DD
  adults: number;           // Количество взрослых
  children?: number[];      // Возраст детей
  currency?: string;        // RUB, USD, EUR
  limit?: number;           // Лимит результатов
}
```

### 3.2 Ответ API (raw)

```typescript
interface HotellookSearchResponse {
  status: string;
  results: HotellookHotel[];
}

interface HotellookHotel {
  hotelId: number;
  hotelName: string;
  stars: number;
  priceFrom: number;
  priceAvg: number;
  pricePerNight: number;
  locationName: string;
  location: {
    lat: number;
    lon: number;
  };
  rating: number;
  reviews: number;
  photos: string[];
  amenities: string[];
}
```

### 3.3 Нормализованный формат (для Frontend)

```typescript
interface NormalizedHotelPrice {
  id: string;
  hotelId: string;
  name: string;
  location: {
    city: string;
    country: string;
    lat: number;
    lng: number;
  };
  stars: number;
  rating: number;
  reviewsCount: number;
  pricePerNight: number;
  priceTotal: number;
  currency: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  amenities: string[];
  bookingUrl: string;
  photos: string[];
  fetchedAt: Date;
}
```

---

## 4. Структура файлов (планировалась)

```
cms/src/integrations/travelpayouts/providers/hotellook/
├── index.ts            # Основной провайдер
├── types.ts            # Типы API
├── endpoints.ts        # Определения эндпоинтов
└── transformers.ts     # Преобразование ответов
```

---

## 5. Задачи (отложены)

### Задача 4.1: Определить типы Hotellook API

**📁 Файл:** `cms/src/integrations/travelpayouts/providers/hotellook/types.ts`

**📋 Требования:**
- Определить интерфейсы для всех ответов API
- Определить параметры поиска
- Создать нормализованный формат для frontend

---

### Задача 4.2: Реализовать Hotellook Provider

**📁 Файлы:**
```
cms/src/integrations/travelpayouts/providers/hotellook/index.ts
cms/src/integrations/travelpayouts/providers/hotellook/transformers.ts
```

**📋 Методы:**
- `searchHotels(params: HotelSearchParams)` — поиск отелей
- `getHotelPrices(hotelId: string)` — цены конкретного отеля
- `lookupHotel(query: string)` — поиск по названию

---

### Задача 4.3: Создать API Route

**📁 Файл:** `cms/src/app/api/travelpayouts/hotels/route.ts`

**📋 Endpoints:**
- `GET /api/travelpayouts/hotels?cityId=...&checkIn=...&checkOut=...`
- `GET /api/travelpayouts/hotels/[hotelId]`
- `GET /api/travelpayouts/hotels/lookup?q=...`

---

### Задача 4.4: Frontend интеграция

**📁 Файлы:**
```
frontend/src/lib/api/hotels.ts
frontend/src/routes/hotels/+page.svelte
```

---

## 6. Переменные окружения

```env
HOTELLOOK_TOKEN=your_token_here
HOTELLOOK_BASE_URL=https://engine.hotellook.com/api/v2
```

---

## 7. Политика кеширования

| Тип данных | TTL | Обоснование |
|------------|-----|-------------|
| Результаты поиска | 30 мин | Цены меняются часто |
| Цены отеля | 1 час | Баланс актуальности и нагрузки |
| Детали отеля | 12 часов | Статичная информация |

---

## 8. Причины архивации

1. Приоритет на авиабилеты и ЖД
2. Необходимость дополнительного исследования API
3. Ограниченные ресурсы на первом этапе

---

**При возобновлении:** Связаться с командой для актуализации требований.
