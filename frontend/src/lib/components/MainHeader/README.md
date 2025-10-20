# MainHeader Component

Компонент главного заголовка сайта с адаптивным дизайном для мобильных устройств, планшетов и десктопа.

## Структура компонентов

```
MainHeader/
├── MainHeader.svelte       # Главный компонент заголовка
├── MenuButton.svelte       # Кнопка открытия меню (бургер)
├── LanguageSelector.svelte # Селектор языка и валюты
├── ThemeToggle.svelte      # Переключатель темы (светлая/тёмная)
└── index.ts                # Экспорты компонентов
```

## Использование

### Базовое использование

```svelte
<script>
  import MainHeader from '$lib/components/MainHeader/MainHeader.svelte';
</script>

<MainHeader />
```

### С пользовательскими обработчиками

```svelte
<script>
  import MainHeader from '$lib/components/MainHeader/MainHeader.svelte';

  let currentTheme = $state('light');

  function handleMenuClick() {
    console.log('Menu clicked');
    // Открыть мобильное меню
  }

  function handleLanguageClick() {
    console.log('Language selector clicked');
    // Открыть выпадающий список языков/валют
  }

  function handleThemeClick() {
    currentTheme = currentTheme === 'light' ? 'dark' : 'light';
    // Применить тему
  }
</script>

<MainHeader
  theme={currentTheme}
  currency="RUB"
  onMenuClick={handleMenuClick}
  onLanguageClick={handleLanguageClick}
  onThemeClick={handleThemeClick}
/>
```

## Props

### MainHeader

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `class` | `string` | `''` | Дополнительные CSS классы |
| `theme` | `'dark' \| 'light'` | `'light'` | Текущая тема оформления |
| `currency` | `string` | `'RUB'` | Код валюты для отображения |
| `onMenuClick` | `() => void` | - | Обработчик клика по кнопке меню |
| `onLanguageClick` | `() => void` | - | Обработчик клика по селектору языка |
| `onThemeClick` | `() => void` | - | Обработчик клика по переключателю темы |

### MenuButton

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `class` | `string` | `''` | Дополнительные CSS классы |
| `showLabel` | `boolean` | `false` | Показывать текст "Меню" (для десктопа/планшета) |
| `onclick` | `() => void` | - | Обработчик клика |

### LanguageSelector

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `class` | `string` | `''` | Дополнительные CSS классы |
| `currency` | `string` | `'RUB'` | Код валюты для отображения |
| `onclick` | `() => void` | - | Обработчик клика |

### ThemeToggle

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `class` | `string` | `''` | Дополнительные CSS классы |
| `theme` | `'dark' \| 'light'` | `'light'` | Текущая тема |
| `onclick` | `() => void` | - | Обработчик клика |

## Адаптивный дизайн

### Mobile (< 768px)
- Высота заголовка: 70px
- Логотип: 29px
- Компактная кнопка меню без текста (46px ширина)
- Навигация скрыта

### Tablet (768px - 1599px)
- Высота заголовка: 95px
- Логотип: 34px
- Кнопка меню с текстом "Меню"
- Навигация скрыта

### Desktop (≥ 1600px)
- Высота заголовка: 95px
- Максимальная ширина контента: 1600px
- Отступы: 200px слева и справа
- Полная навигация видна
- Все элементы управления активны

## Иконки

Используемые иконки находятся в `$lib/assets/figma/icons/`:
- `IconMenu.svelte` - иконка меню (бургер)
- `IconMoon.svelte` - иконка переключателя темы
- `IconRussiaFlag.svelte` - флаг России для селектора языка
- `IconClose.svelte` - иконка закрытия
- `IconCompareArrows.svelte` - стрелки обмена
- `IconCalendar.svelte` - календарь
- `IconChevronRight.svelte` - шеврон вправо

## Стили

Компоненты используют CSS переменные из `app.css`:
- `--color-white` - белый цвет
- `--default-font-family` - шрифт Roboto
- `--radius-default` - радиус скругления (13px)
- `--breakpoint-tablet` - точка перехода планшет (768px)
- `--breakpoint-desktop` - точка перехода десктоп (1600px)

## Дизайн

Компоненты созданы на основе макетов Figma:
- [Mobile версия](https://www.figma.com/design/swhTSW3YrgRxUhvivgNuU5/СЕРВИС--design---Copy-?node-id=287-16593)
- [Tablet версия](https://www.figma.com/design/swhTSW3YrgRxUhvivgNuU5/СЕРВИС--design---Copy-?node-id=345-9854)
- [Desktop версия](https://www.figma.com/design/swhTSW3YrgRxUhvivgNuU5/СЕРВИС--design---Copy-?node-id=838-21841)
