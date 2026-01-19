# Компонент TicketsPriceCalendar

Компонент календаря цен на билеты для отображения стоимости билетов по дням месяца с цветовой индикацией.

## Описание

`TicketsPriceCalendar` — это Svelte 5 компонент, который отображает календарную сетку с ценами на билеты. Компонент состоит из двух колонок:

1. **Левая колонка** — фильтры и легенда:
   - Шапка с названием месяца и кнопкой переключения
   - Радио-кнопки для выбора типа билета
   - Цветовая легенда

2. **Правая колонка** — календарная сетка:
   - Заголовки дней недели
   - 5 недель × 7 дней = 35 ячеек
   - Каждая ячейка содержит дату и цену

## Использование

```svelte
<script lang="ts">
	import { TicketsPriceCalendar } from '$lib';
	import type { DayPrice } from '$lib/types';

	const prices: DayPrice[] = [
		{ day: 1, price: 25000, category: 'normal' },
		{ day: 2, price: 23000, category: 'cheap' },
		{ day: 3, price: 30000, category: 'expensive' },
		{ day: 4, price: 24000, category: 'fastest' },
		// ...
	];

	let filterType = $state<'one-way' | 'round-trip' | 'direct-only'>('one-way');

	const handleNextMonth = () => {
		console.log('Переход к следующему месяцу');
		// Логика переключения месяца
	};
</script>

<TicketsPriceCalendar
	monthName="Август 2025"
	{prices}
	onNextMonth={handleNextMonth}
	bind:filterType
/>
```

## Компоненты

Компонент использует **bits-ui RadioGroup** для фильтров, что обеспечивает:
- Полную доступность (a11y)
- Правильное управление состоянием через клавиатуру
- Семантическую HTML-структуру
- Интеграцию с HTML-формами



## Props

### monthName
- **Тип:** `string`
- **По умолчанию:** `'Август 2025'`
- **Описание:** Название месяца для отображения в шапке

### prices
- **Тип:** `DayPrice[]`
- **По умолчанию:** `[]`
- **Описание:** Массив данных о ценах для каждого дня месяца

### onNextMonth
- **Тип:** `() => void`
- **По умолчанию:** `() => {}`
- **Описание:** Callback-функция, вызываемая при клике на кнопку следующего месяца

### filterType
- **Тип:** `'one-way' | 'round-trip' | 'direct-only'`
- **По умолчанию:** `'one-way'`
- **Описание:** Текущий выбранный фильтр (поддерживает bindable)

## Типы

### DayPrice

```typescript
interface DayPrice {
	/** Номер дня в месяце (1-31) */
	day: number;
	/** Цена в рублях, null если недоступна */
	price: number | null;
	/** Категория цены для цветового кодирования */
	category: PriceCategory;
}
```

### PriceCategory

```typescript
type PriceCategory = 'cheap' | 'fastest' | 'expensive' | 'normal';
```

- `cheap` — самые выгодные (зеленый цвет)
- `fastest` — самые быстрые (оранжевый цвет)
- `expensive` — пиковые цены (красный цвет)
- `normal` — обычная цена (белый полупрозрачный фон)

### FilterType

```typescript
type FilterType = 'one-way' | 'round-trip' | 'direct-only';
```

- `one-way` — в одну сторону
- `round-trip` — туда и обратно
- `direct-only` — только прямые рейсы

## Цветовая схема

Компонент использует CSS переменные из `app.css`:

```css
--ticket-cheap: #41ad49;      /* Зеленый */
--ticket-fastest: #dc8407;    /* Оранжевый */
--ticket-expensive: #d82c19;  /* Красный */
```

## Особенности

- Использует **Svelte 5 runes** (`$state`, `$derived`, `$bindable`)
- **bits-ui RadioGroup** для доступных и семантически правильных фильтров
- **Адаптивная верстка** с использованием TailwindCSS
- **Цветовое кодирование** для быстрой идентификации выгодных билетов
- **Интерактивные фильтры** с двусторонней привязкой данных
- **Оптимизированная сетка** — автоматическое заполнение 35 ячеек
- **Полная доступность** через использование bits-ui компонентов

## Storybook

Для демонстрации компонента доступна история в Storybook:

```bash
cd frontend
pnpm storybook
```

Откройте `http://localhost:6006` и найдите `TicketsPriceCalendar` в списке историй.

## Структура файлов

```
frontend/src/
├── lib/
│   ├── components/
│   │   └── TicketsPriceCalendar.svelte  # Основной компонент
│   ├── types/
│   │   ├── tickets-calendar.ts          # TypeScript типы
│   │   └── index.ts                     # Экспорт типов
│   └── index.ts                         # Экспорт компонента
├── stories/
│   └── TicketsPriceCalendar.stories.svelte  # Storybook история
└── app.css                              # CSS переменные
```

## Пример данных

```typescript
const samplePrices: DayPrice[] = [
	{ day: 5, price: 23557, category: 'normal' },
	{ day: 9, price: 23557, category: 'fastest' },
	{ day: 10, price: 23557, category: 'fastest' },
	{ day: 20, price: 23557, category: 'cheap' },
	{ day: 21, price: 23557, category: 'cheap' },
	{ day: 25, price: 232557, category: 'expensive' },
	{ day: 28, price: 23557, category: 'cheap' },
	{ day: 29, price: 23557, category: 'cheap' },
	{ day: 30, price: 23557, category: 'cheap' }
];
```

## Доступность (A11y)

- Радио-кнопки доступны с клавиатуры
- Используются семантические HTML-элементы
- Цветовая индикация дополнена текстовой легендой

## Производительность

- Использует `$derived` для оптимизации вычислений сетки
- Минимальные перерисовки благодаря реактивности Svelte 5
- CSS-переменные для динамической темизации без JavaScript
