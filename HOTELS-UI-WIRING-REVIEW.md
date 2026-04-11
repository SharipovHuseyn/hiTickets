# Hotels UI Wiring Review

**Дата анализа:** 2026-04-10  
**Проект:** RAMIS Frontend — Hotels Section  
**Технологии:** SvelteKit, Svelte 5, Tailwind 4

---

## Executive Summary

UI отелей находится в состоянии **"визуально готово, данные — заглушки"**. Компоненты реализованы и функционируют, но не подключены к реальному backend API. Требуется создание data layer и серверной логики.

| Аспект | Статус | Оценка |
|--------|--------|--------|
| Компоненты UI | ✅ Готово | ~90% |
| Страницы | ⚠️ Частично | ~65% |
| Data Fetching | ❌ Не начато | 0% |
| API Integration | ❌ Не начато | 0% |
| **Готовность к wiring** | ⚠️ Требует работы | ~40% |

---

## 1. Структура UI Компонентов

### 1.1 Hotel Components (`frontend/src/lib/components/Hotels/`)

| Компонент | Назначение | Статус |
|-----------|------------|--------|
| `HotelCard.svelte` | Карточка отеля (карусель, рейтинг, цена) | ✅ Готов |
| `HotelSearchResultCard.svelte` | Расширенная карточка для результатов | ✅ Готов |
| `HotelSearchFilters.svelte` | Фильтры (цена, звёзды, удобства) | ✅ Готов |
| `HotelRatingBadge.svelte` | Бейдж рейтинга | ✅ Готов |
| `HotelReviewCard.svelte` | Карточка отзыва | ✅ Готов |
| `HotelCountryCard.svelte` | Карточка страны с городами | ✅ Готов |
| `HotelDestinationCard.svelte` | Карточка направления | ✅ Готов |
| `HotelsNavigationBlock.svelte` | Навигационный блок | ✅ Готов |
| `BookingStepCard.svelte` | Пошаговая инструкция | ✅ Готов |
| `HotelServiceCard.svelte` | Карточка сервиса | ✅ Готов |

### 1.2 Hero Section

| Компонент | Путь | Статус |
|-----------|------|--------|
| `HotelsHeroSection.svelte` | `src/lib/components/HotelsHeroSection/` | ⚠️ UI готов, поиск не работает |

### 1.3 Иконки

| Компонент | Путь |
|-----------|------|
| `IconHotelBig.svelte` | `src/lib/components/icons/` |
| `IconHotels.svelte` | `src/lib/components/icons/` |

---

## 2. Страницы (Routes)

### 2.1 Лендинг `/hotels` (`src/routes/hotels/+page.svelte`)

**Статус:** ✅ UI завершён

**Содержит:**
- Hero секция с формой поиска
- BenefitsCard (преимущества)
- HotelDestinationCard (популярные направления)
- BookingStepCard (как забронировать)
- HotelCountryCard (страны и города)
- HotelCard (популярные отели по городам)
- HotelReviewCard (отзывы)
- FAQ секция
- SEO блок
- HotelsNavigationBlock

**Данные:** Все из `placeholder.data.ts`

**TypeScript ошибки:** Есть (null vs undefined в StepLink)

### 2.2 Поиск `/hotels/search` (`src/routes/hotels/search/+page.svelte`)

**Статус:** ✅ UI завершён

**Содержит:**
- Фильтры (HotelSearchFilters)
- Результаты (HotelSearchResultCard)
- Сортировка
- Пагинация ("Показать ещё")
- Мобильные overlays (фильтры, карта)

**Данные:** Все из `placeholder.data.ts`

**TypeScript ошибки:** Есть (sortBy не существует в Props)

### 2.3 Детали отеля `/hotels/[slug]` (`src/routes/hotels/[slug]/+page.svelte`)

**Статус:** ❌ ПУСТОЙ ФАЙЛ

```svelte
<!-- Файл существует но пустой или минимальный -->
```

**Требуется реализовать:**
- Галерея фотографий
- Информация об отеле
- Карта расположения
- Список номеров с ценами
- Кнопка бронирования (affiliate link)
- Отзывы
- Похожие отели

---

## 3. Текущие Источники Данных

### 3.1 Placeholder Data (`src/lib/placeholder.data.ts`)

Все данные отелей — hardcoded заглушки:

```typescript
// Примеры структур данных
export const hotelServiceCards = [...];      // Карточки сервисов
export const hotelDestinationCards = [...];  // Направления
export const hotelBookingSteps = [...];      // Шаги бронирования
export const hotelCountryGroups = [...];     // Страны/города
export const hotelPopularCities = [...];     // Популярные города
export const hotelPopularByCity = {...};     // Отели по городам
export const hotelReviews = [...];           // Отзывы
export const hotelBlogArticles = [...];      // Блог статьи
export const hotelSeoBlock = {...};          // SEO контент
export const hotelFaq = [...];               // FAQ
export const hotelNavigationData = [...];    // Навигация
export const hotelSearchResults = [...];     // Результаты поиска
export const hotelSearchSortOptions = [...]; // Опции сортировки
```

### 3.2 CMS Types (`src/lib/server/cms/payload-types.ts`)

Типы определены, но **не используются**:

```typescript
interface HotelsPage {
  id: string;
  hero: { title: string; subtitle?: string; backgroundImage?: {...} };
  seoBlock?: { title?: string; text?: RichText; Image?: {...} };
  meta?: SeoMetadata;
}

interface HotelsSearchPage { ... }
interface HotelsHotelDetailsPage { ... }
```

---

## 4. Gap Analysis — Что Нужно Для Wiring

### 4.1 Server-Side Data Loading

**Отсутствуют файлы `+page.server.ts`** для всех hotel routes:

```
frontend/src/routes/hotels/
├── +page.svelte          ✅ exists
├── +page.server.ts       ❌ MISSING
├── search/
│   ├── +page.svelte      ✅ exists
│   └── +page.server.ts   ❌ MISSING
└── [slug]/
    ├── +page.svelte      ⚠️ empty
    └── +page.server.ts   ❌ MISSING
```

**Требуется создать:**

```typescript
// src/routes/hotels/+page.server.ts
import type { PageServerLoad } from './$types';
import { cmsApi } from '$lib/server/cms/api';

export const load: PageServerLoad = async () => {
  const hotelsPage = await cmsApi.findGlobal<HotelsPage>('hotels-page');
  return { hotelsPage };
};
```

### 4.2 Hotel API Service

**Отсутствует сервис** для работы с hotel API:

```
frontend/src/lib/server/
├── cms/
│   ├── api.ts              ✅ exists (generic CMS)
│   ├── payload-types.ts    ✅ exists
│   └── hotels.ts           ❌ MISSING
```

**Требуется создать:**

```typescript
// src/lib/server/cms/hotels.ts
export interface HotelSearchParams {
  cityCode: string;
  checkin: string;
  checkout: string;
  adults: number;
  children?: number[];
}

export async function searchHotels(params: HotelSearchParams) {
  // Call CMS API /api/v1/hotels/search
}

export async function getHotelPage(hid: number, params: HotelPageParams) {
  // Call CMS API /api/v1/hotels/[hid]/page
}
```

### 4.3 Svelte Stores

**Отсутствуют stores** для hotel state management:

```
frontend/src/lib/stores/
└── (нет hotel-related stores)
```

**Рекомендуется создать:**

```typescript
// src/lib/stores/hotels.ts
import { writable } from 'svelte/store';

export const hotelSearchParams = writable<HotelSearchParams | null>(null);
export const hotelSearchResults = writable<HotelSearchResult[]>([]);
export const selectedFilters = writable<HotelFilters>({
  stars: [],
  amenities: [],
  priceRange: { min: 0, max: 100000 }
});
```

### 4.4 Search Form Integration

Форма поиска в HotelsHeroSection **не подключена**:

```svelte
<!-- Текущее состояние -->
<form on:submit={handleSearch}>
  <!-- handleSearch только меняет URL, не делает API call -->
</form>
```

**Требуется:**
1. Подключить автокомплит городов (Cities из CMS)
2. Реализовать реальный поиск через API
3. Валидация дат и параметров

### 4.5 Hotel Details Page

**Полностью отсутствует реализация** `/hotels/[slug]`:

| Элемент | Статус |
|---------|--------|
| Галерея фото | ❌ |
| Информация об отеле | ❌ |
| Карта | ❌ |
| Список номеров | ❌ |
| Цены и доступность | ❌ |
| Кнопка "Забронировать" | ❌ |
| Отзывы | ❌ |
| Похожие отели | ❌ |

---

## 5. TypeScript Ошибки

### 5.1 `HotelSearchFilters.svelte`

```
ERROR: Property 'sortBy' does not exist on type 'Props'.
ERROR: Property 'onSortChange' does not exist on type 'Props'.
ERROR: Property 'showSort' does not exist on type 'Props'.
ERROR: Property 'hideHeader' does not exist on type 'Props'.
```

**Причина:** Props интерфейс не включает эти свойства.

**Решение:** Обновить типы props в компоненте.

### 5.2 `/hotels/+page.svelte`

```
ERROR: Type '{ title: string; url: string; } | null' is not assignable 
       to type 'StepLink | undefined'.
```

**Причина:** Несоответствие nullable типов.

**Решение:** Использовать `?? undefined` или исправить тип.

### 5.3 `/hotels/search/+page.svelte`

```
ERROR: 'sortBy' does not exist in type 'Props'.
```

**Причина:** Передача несуществующего prop в HotelSearchFilters.

---

## 6. Компонентная Иерархия

```
/hotels (Landing Page)
├── HotelsHeroSection
│   └── DateInput (shared)
├── BenefitsCard
├── HotelDestinationCard
├── BookingStepCard
├── HotelCountryCard
├── HotelCard
│   └── HotelRatingBadge
├── HotelReviewCard
│   └── HotelRatingBadge
├── SubscriptionBanner
├── BlogArticleCard
├── MainPageSeoBlock
├── Sections.Faq
├── HotelsNavigationBlock
└── Breadcrumbs

/hotels/search (Search Results)
├── DateInput
├── HotelSearchFilters
├── HotelSearchResultCard (×N)
│   └── HotelRatingBadge
├── HotelDestinationCard
└── HotelsNavigationBlock

/hotels/[slug] (Hotel Details)
└── (NOT IMPLEMENTED)
```

---

## 7. План Wiring с Backend

### Этап 1: Инфраструктура (1-2 дня)

1. Создать `src/lib/server/cms/hotels.ts` с API функциями
2. Создать `src/lib/stores/hotels.ts` для state management
3. Определить TypeScript интерфейсы для hotel data

### Этап 2: Исправление Ошибок (0.5 дня)

1. Исправить TypeScript ошибки в компонентах
2. Синхронизировать Props interfaces

### Этап 3: Подключение Лендинга (1 день)

1. Создать `+page.server.ts` для `/hotels`
2. Заменить placeholder data на CMS data
3. Подключить автокомплит городов в форме поиска

### Этап 4: Подключение Поиска (2-3 дня)

1. Создать `+page.server.ts` для `/hotels/search`
2. Реализовать `load` функцию с вызовом CMS API
3. Подключить фильтры к реальным данным
4. Реализовать серверную сортировку и пагинацию

### Этап 5: Страница Отеля (3-4 дня)

1. Реализовать UI для `/hotels/[slug]`
2. Создать `+page.server.ts` с загрузкой hotel page
3. Интегрировать affiliate deep-link
4. Обработка состояния "нет доступности"

### Этап 6: Тестирование (1-2 дня)

1. Unit тесты для API функций
2. E2E тесты для критических flows
3. Проверка мобильной версии

---

## 8. Зависимости от Backend

### Требуемые API Endpoints (от CMS)

| Endpoint | Метод | Назначение |
|----------|-------|------------|
| `/api/v1/hotels/search` | GET | Поиск отелей |
| `/api/v1/hotels/[hid]/page` | GET | Детали отеля |
| `/api/v1/cities/autocomplete` | GET | Автокомплит городов |

⚠️ **Эти endpoints ещё не реализованы в CMS!** (см. ETG Integration Review)

### Требуемые CMS Globals

| Global | Назначение | Существует |
|--------|------------|------------|
| `hotels-page` | Контент лендинга | ✅ Schema есть |
| `hotels-search-page` | Контент поиска | ✅ Schema есть |
| `hotels-hotel-details-page` | Контент деталей | ✅ Schema есть |

---

## 9. Рекомендации

### Немедленные действия

1. **Исправить TypeScript ошибки** — блокируют сборку
2. **Создать hotel API service** — даже с mock данными
3. **Добавить +page.server.ts** — для SSR и SEO

### Параллельно с backend

1. Использовать mock API для разработки UI
2. Реализовать страницу `/hotels/[slug]`
3. Создать Storybook stories для компонентов

### После готовности backend

1. Переключить на реальные API endpoints
2. Интеграционное тестирование
3. Performance оптимизация (lazy loading images)

---

## 10. Оценка Трудозатрат

| Задача | Оценка |
|--------|--------|
| Инфраструктура и исправление ошибок | 2 дня |
| Подключение лендинга и поиска | 4 дня |
| Реализация страницы отеля | 4 дня |
| Тестирование | 2 дня |
| **Итого** | **~12 рабочих дней** |

⚠️ **Важно:** Эта оценка предполагает, что backend API уже готов. Если backend не готов, добавить время на mock API и последующую интеграцию.

---

## Заключение

**Готовность UI к wiring: ~40%**

UI компоненты визуально готовы и функциональны, но:
- Отсутствует data layer
- Нет server-side loading
- Страница деталей отеля не реализована
- Есть TypeScript ошибки

**Рекомендация:** Начать с исправления ошибок и создания инфраструктуры data loading, параллельно с разработкой backend API.
