# Карта покрытия тестами — Frontend (ramis-travel)

> **Дата создания:** 2026-01-06  
> **Версия:** 1.0  
> **Статус:** Активный документ для отслеживания тестового покрытия

## Легенда

| Статус | Обозначение | Описание                 |
| ------ | ----------- | ------------------------ |
| ✅     | Покрыто     | Есть работающие тесты    |
| 🔶     | Частично    | Тесты есть, но неполные  |
| ❌     | Отсутствует | Тесты отсутствуют        |
| ⏳     | В плане     | Запланировано к покрытию |

### Типы тестов

| Тип             | Обозначение | Инструмент              | Описание                           |
| --------------- | ----------- | ----------------------- | ---------------------------------- |
| **UNIT**        | `U`         | Vitest                  | Модульные тесты функций и хелперов |
| **COMPONENT**   | `C`         | Vitest Browser + Svelte | Тесты Svelte-компонентов           |
| **INTEGRATION** | `I`         | Vitest                  | Интеграционные тесты API/сервисов  |
| **E2E**         | `E`         | Playwright              | End-to-end тесты                   |
| **VISUAL**      | `V`         | Storybook               | Визуальная документация + тесты    |

---

## 📊 Сводка покрытия

| Категория        | Всего элементов | Покрыто | Частично | Отсутствует |
| ---------------- | --------------- | ------- | -------- | ----------- |
| Routes/Pages     | 19              | 1       | 0        | 18          |
| UI Components    | 35+             | 0       | 0        | 35+         |
| Utilities        | 5               | 4       | 0        | 1           |
| API Layer        | 6               | 0       | 0        | 6           |
| Server CMS       | 8               | 0       | 0        | 8           |
| State Management | 2               | 0       | 0        | 2           |

**Общий процент покрытия: ~5%** (был ~2%)

---

## 1. 🗺️ Routes / Pages

### Конфигурация тестов

- **Файл конфигурации:** `vite.config.ts`
- **Паттерн component tests:** `src/**/*.svelte.{test,spec}.ts`
- **Паттерн unit tests:** `src/**/*.{test,spec}.ts`
- **E2E паттерн:** `e2e/*.test.ts`

### 1.1 Корневые маршруты

| Путь | Файл             | Статус | Тип  | Описание теста                                          | Приоритет |
| ---- | ---------------- | ------ | ---- | ------------------------------------------------------- | --------- |
| `/`  | `+page.svelte`   | ✅     | C, E | Рендеринг h1, базовый smoke                             | Высокий   |
| `/`  | `+layout.svelte` | ❌     | C    | Инициализация валюты, localStorage, темная/светлая тема | Высокий   |

**Существующие тесты:**

- `src/routes/page.svelte.spec.ts` — проверяет наличие h1
- `e2e/demo.test.ts` — E2E проверка видимости h1

**Рекомендуемые тесты для `/` (главная):**

```
- [ ] C: Проверка рендеринга SearchForm
- [ ] C: Проверка BoundaryError при ошибках
- [ ] E: Навигация по главной странице
```

### 1.2 Раздел Flights (Авиабилеты)

| Путь                   | Файл             | Статус | Тип  | Описание теста                                      | Приоритет   |
| ---------------------- | ---------------- | ------ | ---- | --------------------------------------------------- | ----------- |
| `/flights`             | `+page.svelte`   | ❌     | C, E | Рендеринг секций, фильтры направлений, QA аккордеон | Критический |
| `/flights`             | `+layout.svelte` | ❌     | C    | Layout для раздела flights                          | Средний     |
| `/flights/routes`      | `+page.svelte`   | ❌     | C    | Список маршрутов                                    | Средний     |
| `/flights/routes/[id]` | `+page.svelte`   | ❌     | C, E | Детальная страница маршрута                         | Средний     |

**Рекомендуемые тесты для `/flights`:**

```
- [ ] C: Секция "Преимущества" — рендеринг BenefitsCard
- [ ] C: Секция "Популярные направления" — фильтрация по категориям
- [ ] C: Секция "Страны" — рендеринг CountryCard
- [ ] C: Секция "Авиакомпании" — рендеринг Airlines
- [ ] C: QA аккордеон — раскрытие/закрытие вопросов
- [ ] C: Breadcrumbs — корректное отображение
- [ ] E: Полный flow поиска билетов
```

### 1.3 Раздел Countries (Страны)

| Путь                        | Файл              | Статус | Тип  | Описание теста                 | Приоритет |
| --------------------------- | ----------------- | ------ | ---- | ------------------------------ | --------- |
| `/countries`                | `+page.svelte`    | ❌     | C    | Список стран, алфавитный поиск | Высокий   |
| `/countries`                | `+page.server.ts` | ❌     | I    | SSR загрузка данных из CMS     | Высокий   |
| `/countries/[slug]`         | —                 | ❌     | C, E | Детальная страница страны      | Средний   |
| `/countries/[slug]/flights` | —                 | ❌     | C    | Рейсы в/из страны              | Средний   |

**Рекомендуемые тесты:**

```
- [ ] I: getCountries() возвращает данные
- [ ] I: getCountryBySlug() обработка ошибок
- [ ] C: AlphabetSearch фильтрация
- [ ] E: Навигация страна → рейсы
```

### 1.4 Раздел Cities (Города)

| Путь                     | Файл              | Статус | Тип  | Описание теста                   | Приоритет |
| ------------------------ | ----------------- | ------ | ---- | -------------------------------- | --------- |
| `/cities`                | `+page.svelte`    | ❌     | C    | Список городов, алфавитный поиск | Высокий   |
| `/cities`                | `+page.server.ts` | ❌     | I    | SSR загрузка данных              | Высокий   |
| `/cities/[slug]`         | —                 | ❌     | C, E | Детальная страница города        | Средний   |
| `/cities/[slug]/flights` | `+page.svelte`    | ❌     | C    | Рейсы в/из города                | Средний   |

### 1.5 Раздел Airports (Аэропорты)

| Путь                       | Файл              | Статус | Тип | Описание теста               | Приоритет |
| -------------------------- | ----------------- | ------ | --- | ---------------------------- | --------- |
| `/airports`                | `+page.svelte`    | ❌     | C   | Список аэропортов            | Высокий   |
| `/airports`                | `+page.server.ts` | ❌     | I   | SSR загрузка данных          | Высокий   |
| `/airports/[slug]`         | —                 | ❌     | C   | Детальная страница аэропорта | Средний   |
| `/airports/[slug]/flights` | —                 | ❌     | C   | Рейсы из аэропорта           | Средний   |

### 1.6 Раздел Airlines (Авиакомпании)

| Путь                       | Файл              | Статус | Тип | Описание теста                  | Приоритет |
| -------------------------- | ----------------- | ------ | --- | ------------------------------- | --------- |
| `/airlines`                | `+page.svelte`    | ❌     | C   | Список авиакомпаний             | Высокий   |
| `/airlines`                | `+page.server.ts` | ❌     | I   | SSR загрузка данных             | Высокий   |
| `/airlines/[slug]`         | —                 | ❌     | C   | Детальная страница авиакомпании | Средний   |
| `/airlines/[slug]/flights` | —                 | ❌     | C   | Рейсы авиакомпании              | Средний   |

### 1.7 Раздел Railways (ЖД)

| Путь                        | Файл | Статус | Тип | Описание теста | Приоритет |
| --------------------------- | ---- | ------ | --- | -------------- | --------- |
| `/railways/routes/[id]`     | —    | ❌     | C   | Маршрут поезда | Низкий    |
| `/railways/trains/[slug]`   | —    | ❌     | C   | Поезд          | Низкий    |
| `/railways/stations/[slug]` | —    | ❌     | C   | Станция        | Низкий    |

### 1.8 Раздел Hotels

| Путь      | Файл | Статус | Тип | Описание теста         | Приоритет |
| --------- | ---- | ------ | --- | ---------------------- | --------- |
| `/hotels` | —    | ❌     | C   | Список отелей (пустой) | Низкий    |

---

## 2. 🧩 UI Components

### 2.1 Формы и ввод

| Компонент           | Путь                                   | Статус | Тип  | Описание теста                  | Приоритет   |
| ------------------- | -------------------------------------- | ------ | ---- | ------------------------------- | ----------- |
| `SearchForm`        | `SearchForm/SearchForm.svelte`         | ❌     | C, V | Swap городов, валидация, submit | Критический |
| `SearchInput`       | `SearchForm/SearchInput.svelte`        | ❌     | C    | Автокомплит, выбор города       | Критический |
| `DateInput`         | `SearchForm/DateInput.svelte`          | ❌     | C    | Выбор даты, очистка             | Высокий     |
| `PassengerSelector` | `SearchForm/PassengerSelector.svelte`  | ❌     | C    | Счётчик пассажиров, класс       | Высокий     |
| `SearchSimple`      | `SearchFormSimple/SearchSimple.svelte` | ❌     | C    | Упрощённый поиск                | Средний     |
| `InputEmail`        | `InputEmail.svelte`                    | ❌     | C    | Валидация email                 | Средний     |

**Рекомендуемые тесты для SearchForm:**

```
- [ ] C: Инициализация с дефолтными значениями
- [ ] C: swapCities() меняет города местами
- [ ] C: handleSearch() вызывается с корректными данными
- [ ] C: Валидация обязательных полей
- [ ] V: Storybook для различных состояний
```

### 2.2 Навигация и Layout

| Компонент          | Путь                                 | Статус | Тип  | Описание теста            | Приоритет |
| ------------------ | ------------------------------------ | ------ | ---- | ------------------------- | --------- |
| `MainHeader`       | `MainHeader/MainHeader.svelte`       | ❌     | C, V | Мобильное меню, навигация | Высокий   |
| `Header`           | `Header.svelte`                      | ❌     | C    | Базовый header            | Высокий   |
| `Footer`           | `Footer/Footer.svelte`               | ❌     | C, V | Ссылки, соц. сети         | Средний   |
| `HeroSection`      | `HeroSection.svelte`                 | ❌     | C    | Hero блок                 | Средний   |
| `Breadcrumbs`      | `Breadcrumbs.svelte`                 | ❌     | C    | Хлебные крошки            | Средний   |
| `MenuButton`       | `MainHeader/MenuButton.svelte`       | ❌     | C    | Кнопка меню               | Низкий    |
| `ThemeToggle`      | `MainHeader/ThemeToggle.svelte`      | ❌     | C    | Переключатель темы        | Средний   |
| `CurrencyModal`    | `MainHeader/CurrencyModal.svelte`    | ❌     | C    | Модалка выбора валюты     | Высокий   |
| `CurrencySelector` | `MainHeader/CurrencySelector.svelte` | ❌     | C    | Селектор валюты           | Высокий   |

### 2.3 Карточки и списки

| Компонент           | Путь                       | Статус | Тип  | Описание теста          | Приоритет |
| ------------------- | -------------------------- | ------ | ---- | ----------------------- | --------- |
| `CountryCard`       | `CountryCard.svelte`       | ❌     | C, V | Карточка страны с ценой | Высокий   |
| `BenefitsCard`      | `BenefitsCard.svelte`      | ❌     | C    | Карточка преимущества   | Средний   |
| `AirlineItem`       | `AirlineItem.svelte`       | ❌     | C    | Элемент авиакомпании    | Средний   |
| `Airlines`          | `Airlines.svelte`          | ❌     | C    | Список авиакомпаний     | Средний   |
| `TicketPreviewItem` | `TicketPreviewItem.svelte` | ❌     | C    | Превью билета           | Высокий   |

### 2.4 MicroCards

| Компонент        | Путь                               | Статус | Тип | Описание теста              | Приоритет |
| ---------------- | ---------------------------------- | ------ | --- | --------------------------- | --------- |
| `MicroCardsGrid` | `MicroCards/MicroCardsGrid.svelte` | ❌     | C   | Сетка микро-карточек        | Средний   |
| `MicroCardRoot`  | `MicroCards/MicroCardRoot.svelte`  | ❌     | C   | Базовая микро-карточка      | Низкий    |
| `AirlineCard`    | `MicroCards/AirlineCard.svelte`    | ❌     | C   | Микро-карточка авиакомпании | Средний   |
| `AirportCard`    | `MicroCards/AirportCard.svelte`    | ❌     | C   | Микро-карточка аэропорта    | Средний   |
| `CityCard`       | `MicroCards/CitiyCard.svelte`      | ❌     | C   | Микро-карточка города       | Средний   |
| `CountryCard`    | `MicroCards/CountryCard.svelte`    | ❌     | C   | Микро-карточка страны       | Средний   |

### 2.5 AlphabetSearch

| Компонент        | Путь                                   | Статус | Тип | Описание теста   | Приоритет |
| ---------------- | -------------------------------------- | ------ | --- | ---------------- | --------- |
| `AlphabetFilter` | `AlphabetSearch/AlphabetFilter.svelte` | ❌     | C   | Фильтр по буквам | Высокий   |
| `AlphabetLine`   | `AlphabetSearch/AlphabetLine.svelte`   | ❌     | C   | Линия букв       | Средний   |
| `AlphaLink`      | `AlphabetSearch/AlphaLink.svelte`      | ❌     | C   | Ссылка буквы     | Низкий    |

**Рекомендуемые тесты для AlphabetSearch:**

```
- [ ] C: Клик по букве активирует фильтр
- [ ] C: Фильтрация данных по первой букве
- [ ] C: Сброс фильтра
- [ ] C: Отображение доступных букв
```

### 2.6 StatsGrid

| Компонент          | Путь                                | Статус | Тип | Описание теста       | Приоритет |
| ------------------ | ----------------------------------- | ------ | --- | -------------------- | --------- |
| `AirportStatsGrid` | `StatsGrid/AirportStatsGrid.svelte` | ❌     | C   | Статистика аэропорта | Средний   |
| `StatGridItem`     | `StatsGrid/StatGridItem.svelte`     | ❌     | C   | Элемент статистики   | Низкий    |

### 2.7 Кнопки

| Компонент              | Путь                          | Статус | Тип  | Описание теста        | Приоритет |
| ---------------------- | ----------------------------- | ------ | ---- | --------------------- | --------- |
| `BaseButton`           | `BaseButton.svelte`           | ❌     | C, V | Базовая кнопка        | Высокий   |
| `AnchorButton`         | `AnchorButton.svelte`         | ❌     | C    | Кнопка-ссылка         | Средний   |
| `GhostButton`          | `GhostButton.svelte`          | ❌     | C    | Ghost кнопка          | Средний   |
| `InfoButton`           | `InfoButton.svelte`           | ❌     | C    | Info кнопка           | Низкий    |
| `SearchButton`         | `SearchButton.svelte`         | ❌     | C    | Кнопка поиска         | Средний   |
| `SearchTicketsButton`  | `SearchTicketsButton.svelte`  | ❌     | C    | Кнопка поиска билетов | Средний   |
| `FilterCategoryButton` | `FilterCategoryButton.svelte` | ❌     | C    | Кнопка фильтра        | Средний   |
| `AllCountriesButton`   | `AllCountriesButton.svelte`   | ❌     | C    | Кнопка "Все страны"   | Низкий    |

### 2.8 Секции и Layout-компоненты

| Компонент              | Путь                          | Статус | Тип | Описание теста     | Приоритет |
| ---------------------- | ----------------------------- | ------ | --- | ------------------ | --------- |
| `Section.Root`         | `Section.Root.svelte`         | ❌     | C   | Корневая секция    | Низкий    |
| `Section.TitleGroup`   | `Section.TitleGroup.svelte`   | ❌     | C   | Заголовок секции   | Низкий    |
| `SectionsNavGroup`     | `SectionsNavGroup.svelte`     | ❌     | C   | Группа навигации   | Средний   |
| `MainRoot`             | `MainRoot.svelte`             | ❌     | C   | Корневой контейнер | Низкий    |
| `CondensedSectionGrid` | `CondensedSectionGrid.svelte` | ❌     | C   | Сетка секций       | Низкий    |
| `Section.TitleGroup`   | `Section.TitleGroup.svelte`   | ❌     | C   | Заголовок страницы | Низкий    |

### 2.9 SEO и информационные блоки

| Компонент                | Путь                            | Статус | Тип | Описание теста       | Приоритет |
| ------------------------ | ------------------------------- | ------ | --- | -------------------- | --------- |
| `MainPageSeoBlock`       | `MainPageSeoBlock.svelte`       | ❌     | C   | SEO блок             | Низкий    |
| `PictureSeoBlock`        | `PictureSeoBlock.svelte`        | ❌     | C   | SEO блок с картинкой | Низкий    |
| `FlightsNavigationBlock` | `FlightsNavigationBlock.svelte` | ❌     | C   | Навигация рейсов     | Средний   |

### 2.10 Иконки

| Компонент             | Путь             | Статус | Тип | Описание теста                  | Приоритет |
| --------------------- | ---------------- | ------ | --- | ------------------------------- | --------- |
| `icons/*` (33 иконки) | `icons/*.svelte` | ❌     | V   | Визуальная проверка в Storybook | Низкий    |

### 2.11 Обработка ошибок

| Компонент       | Путь                   | Статус | Тип | Описание теста              | Приоритет |
| --------------- | ---------------------- | ------ | --- | --------------------------- | --------- |
| `BoundaryError` | `BoundaryError.svelte` | ❌     | C   | Отображение ошибки boundary | Высокий   |

---

## 3. 🔧 Utilities & Helpers

### 3.1 Общие утилиты

| Функция/Модуль     | Путь           | Статус | Тип | Описание теста                      | Приоритет |
| ------------------ | -------------- | ------ | --- | ----------------------------------- | --------- |
| `cn()`             | `lib/utils.ts` | ✅     | U   | Слияние классов tailwind (8 тестов) | Высокий   |
| `currencyData`     | `lib/utils.ts` | ✅     | U   | Данные валют (9 тестов)             | Средний   |
| `localStorageKeys` | `lib/utils.ts` | ✅     | U   | Ключи localStorage (6 тестов)       | Низкий    |
| `initialCurrency`  | `lib/utils.ts` | ✅     | U   | Дефолтная валюта (6 тестов)         | Средний   |

**✅ Реализовано в `src/lib/utils.spec.ts`:**

```typescript
// Всего: 32 теста, 100% успешно
✅ cn() — 8 тестов на слияние и приоритизацию Tailwind классов
✅ currencyData — 9 тестов структуры и валидности массива валют
✅ localStorageKeys — 6 тестов формата и использования ключей
✅ initialCurrency — 6 тестов на дефолтное значение
✅ Интеграционные тесты — 3 теста на совместное использование
```

📖 **Инструкция:** [TESTING_UTILS_GUIDE.md](TESTING_UTILS_GUIDE.md)

### 3.2 Helpers

| Функция                     | Путь             | Статус | Тип | Описание теста             | Приоритет |
| --------------------------- | ---------------- | ------ | --- | -------------------------- | --------- |
| `filterDataByFirstChar()`   | `lib/helpers.ts` | ❌     | U   | Фильтрация по первой букве | Высокий   |
| `filterDataBySearchValue()` | `lib/helpers.ts` | ❌     | U   | Фильтрация по подстроке    | Высокий   |
| `filterAndSearch()`         | `lib/helpers.ts` | ❌     | U   | Комбинированная фильтрация | Высокий   |

**Рекомендуемые тесты для helpers:**

```typescript
// helpers.spec.ts
- [ ] U: filterAndSearch с пустым char и search
- [ ] U: filterAndSearch с char='A'
- [ ] U: filterAndSearch с search='Мос'
- [ ] U: filterAndSearch с char и search одновременно
- [ ] U: Обработка пустого массива
- [ ] U: Регистронезависимый поиск
```

### 3.3 Format Entity

| Функция              | Путь                        | Статус | Тип | Описание теста          | Приоритет |
| -------------------- | --------------------------- | ------ | --- | ----------------------- | --------- |
| `formatEntity()`     | `lib/utils/formatEntity.ts` | ❌     | U   | Форматирование сущности | Высокий   |
| `formatEntityName()` | `lib/utils/formatEntity.ts` | ❌     | U   | Только имя              | Высокий   |
| `formatEntityCode()` | `lib/utils/formatEntity.ts` | ❌     | U   | Только код              | Средний   |

**Рекомендуемые тесты:**

```typescript
// formatEntity.spec.ts
- [ ] U: formatEntity({ code: 'MOW', name: 'Москва' }) → 'Москва (MOW)'
- [ ] U: formatEntity({ code: 'MOW', name: null }) → 'MOW'
- [ ] U: formatEntity(undefined) → '—'
- [ ] U: formatEntityName с name
- [ ] U: formatEntityName без name → код
- [ ] U: formatEntityCode
```

---

## 4. 🌐 API Layer

### 4.1 Flights API (клиентский)

| Функция                  | Путь                 | Статус | Тип | Описание теста                    | Приоритет   |
| ------------------------ | -------------------- | ------ | --- | --------------------------------- | ----------- |
| `fetchApi()`             | `lib/api/flights.ts` | ❌     | I   | Базовый fetch с обработкой ошибок | Критический |
| `searchFlights()`        | `lib/api/flights.ts` | ❌     | I   | Поиск рейсов                      | Критический |
| `getPopularDirections()` | `lib/api/flights.ts` | ❌     | I   | Популярные направления            | Высокий     |
| `getCalendarPrices()`    | `lib/api/flights.ts` | ❌     | I   | Календарь цен                     | Высокий     |
| `getSpecialOffers()`     | `lib/api/flights.ts` | ❌     | I   | Спецпредложения                   | Средний     |
| `searchByPriceRange()`   | `lib/api/flights.ts` | ❌     | I   | Поиск по диапазону цен            | Средний     |

**Рекомендуемые тесты:**

```typescript
// flights.api.spec.ts (с mock fetch)
- [ ] I: searchFlights успешный ответ
- [ ] I: searchFlights ошибка сети
- [ ] I: searchFlights невалидный JSON
- [ ] I: Формирование URL с параметрами
- [ ] I: Обработка API ошибок (code, message)
```

---

## 5. 🖥️ Server CMS Layer

### 5.1 Payload SDK

| Функция/Модуль       | Путь                        | Статус | Тип | Описание теста      | Приоритет   |
| -------------------- | --------------------------- | ------ | --- | ------------------- | ----------- |
| `cms` (PayloadSDK)   | `lib/server/cms/payload.ts` | ❌     | I   | Инициализация SDK   | Средний     |
| `findInCollection()` | `lib/server/cms/api.ts`     | ❌     | I   | Универсальный поиск | Критический |

### 5.2 Countries CMS

| Функция               | Путь                          | Статус | Тип | Описание теста         | Приоритет |
| --------------------- | ----------------------------- | ------ | --- | ---------------------- | --------- |
| `getCountriesSlugs()` | `lib/server/cms/countries.ts` | ❌     | I   | Получение слагов стран | Высокий   |
| `getCountries()`      | `lib/server/cms/countries.ts` | ❌     | I   | Список стран           | Высокий   |
| `getCountryBySlug()`  | `lib/server/cms/countries.ts` | ❌     | I   | Страна по слагу        | Высокий   |

### 5.3 Cities CMS

| Функция            | Путь                       | Статус | Тип | Описание теста           | Приоритет |
| ------------------ | -------------------------- | ------ | --- | ------------------------ | --------- |
| `getCitiesSlugs()` | `lib/server/cms/cities.ts` | ❌     | I   | Получение слагов городов | Высокий   |
| `getCities()`      | `lib/server/cms/cities.ts` | ❌     | I   | Список городов           | Высокий   |
| `getCityBySlug()`  | `lib/server/cms/cities.ts` | ❌     | I   | Город по слагу           | Высокий   |

### 5.4 Airports CMS

| Функция              | Путь                        | Статус | Тип | Описание теста              | Приоритет |
| -------------------- | --------------------------- | ------ | --- | --------------------------- | --------- |
| `getAirportsSlugs()` | `lib/server/cms/airport.ts` | ❌     | I   | Получение слагов аэропортов | Высокий   |
| `getAirports()`      | `lib/server/cms/airport.ts` | ❌     | I   | Список аэропортов           | Высокий   |
| `getAirportBySlug()` | `lib/server/cms/airport.ts` | ❌     | I   | Аэропорт по слагу           | Высокий   |

### 5.5 Airlines CMS

| Функция              | Путь                         | Статус | Тип | Описание теста                | Приоритет |
| -------------------- | ---------------------------- | ------ | --- | ----------------------------- | --------- |
| `getAirlinesSlugs()` | `lib/server/cms/airlines.ts` | ❌     | I   | Получение слагов авиакомпаний | Высокий   |
| `getAirlines()`      | `lib/server/cms/airlines.ts` | ❌     | I   | Список авиакомпаний           | Высокий   |
| `getAirlineBySlug()` | `lib/server/cms/airlines.ts` | ❌     | I   | Авиакомпания по слагу         | Высокий   |

---

## 6. 📦 State Management

| Модуль              | Путь                  | Статус | Тип | Описание теста              | Приоритет |
| ------------------- | --------------------- | ------ | --- | --------------------------- | --------- |
| `activeCurrency`    | `lib/share.svelte.ts` | ❌     | U   | Реактивное состояние валюты | Высокий   |
| `modalWindowsState` | `lib/share.svelte.ts` | ❌     | U   | Состояние модальных окон    | Средний   |

**Рекомендуемые тесты:**

```typescript
// share.svelte.spec.ts
- [ ] U: activeCurrency инициализация undefined
- [ ] U: activeCurrency.value = currency изменяет состояние
- [ ] U: modalWindowsState.currency.show toggle
```

---

## 7. 📖 Storybook Stories

| Story            | Путь                            | Статус | Тип | Описание                  | Приоритет |
| ---------------- | ------------------------------- | ------ | --- | ------------------------- | --------- |
| `Button.stories` | `stories/Button.stories.svelte` | ✅     | V   | Демо кнопки (шаблонная)   | Низкий    |
| `Header.stories` | `stories/Header.stories.svelte` | ✅     | V   | Демо header (шаблонная)   | Низкий    |
| `Page.stories`   | `stories/Page.stories.svelte`   | ✅     | V   | Демо страницы (шаблонная) | Низкий    |

**Рекомендуемые новые Stories:**

```
- [ ] V: SearchForm.stories.svelte
- [ ] V: CountryCard.stories.svelte
- [ ] V: BenefitsCard.stories.svelte
- [ ] V: MainHeader.stories.svelte
- [ ] V: Footer.stories.svelte
- [ ] V: AlphabetFilter.stories.svelte
- [ ] V: CurrencyModal.stories.svelte
```

---

## 8. 🔄 E2E Scenarios

| Сценарий                     | Статус | Приоритет   | Описание                                         |
| ---------------------------- | ------ | ----------- | ------------------------------------------------ |
| Главная страница загружается | ✅     | Критический | Базовый smoke                                    |
| Поиск авиабилетов            | ❌     | Критический | Полный flow: ввод → поиск → результаты           |
| Навигация по странам         | ❌     | Высокий     | Главная → Страны → Страна → Рейсы                |
| Навигация по городам         | ❌     | Высокий     | Главная → Города → Город → Рейсы                 |
| Смена валюты                 | ❌     | Высокий     | Открыть модалку → Выбрать → Проверить сохранение |
| Смена темы                   | ❌     | Средний     | Light ↔ Dark                                    |
| Алфавитный поиск             | ❌     | Средний     | Фильтрация списка по буквам                      |
| Мобильное меню               | ❌     | Средний     | Открытие/закрытие меню                           |
| QA аккордеон                 | ❌     | Низкий      | Раскрытие/закрытие вопросов                      |

---

## 9. 📋 План внедрения тестов

### Фаза 1: Критический минимум (1 неделя)

1. **Unit тесты утилит:**
   - [ ] `helpers.spec.ts` — filterAndSearch
   - [ ] `utils.spec.ts` — cn()
   - [ ] `formatEntity.spec.ts` — все функции

2. **Component тесты ключевых форм:**
   - [ ] `SearchForm.svelte.spec.ts`

3. **E2E критических сценариев:**
   - [ ] Расширить `demo.test.ts` поиском билетов

### Фаза 2: Основное покрытие (2-3 недели)

1. **API Layer:**
   - [ ] `flights.api.spec.ts` с mock

2. **Server CMS:**
   - [ ] Integration тесты с mock CMS

3. **Component тесты:**
   - [ ] Header, Footer
   - [ ] CountryCard, BenefitsCard
   - [ ] AlphabetSearch

### Фаза 3: Полное покрытие (ongoing)

1. **Все страницы routes:**
   - [ ] Component тесты для каждой страницы

2. **Storybook Stories:**
   - [ ] Визуальные тесты для всех компонентов

3. **E2E для всех user flows**

---

## 10. 📁 Структура файлов тестов

```
frontend/
├── src/
│   ├── lib/
│   │   ├── helpers.spec.ts          # ← СОЗДАТЬ
│   │   ├── utils.spec.ts            # ← СОЗДАТЬ
│   │   ├── share.svelte.spec.ts     # ← СОЗДАТЬ
│   │   ├── api/
│   │   │   └── flights.spec.ts      # ← СОЗДАТЬ
│   │   ├── utils/
│   │   │   └── formatEntity.spec.ts # ← СОЗДАТЬ
│   │   ├── components/
│   │   │   ├── SearchForm/
│   │   │   │   └── SearchForm.svelte.spec.ts  # ← СОЗДАТЬ
│   │   │   ├── MainHeader/
│   │   │   │   └── MainHeader.svelte.spec.ts  # ← СОЗДАТЬ
│   │   │   └── ...
│   │   └── server/
│   │       └── cms/
│   │           └── api.spec.ts      # ← СОЗДАТЬ
│   ├── routes/
│   │   ├── page.svelte.spec.ts      # ✅ СУЩЕСТВУЕТ
│   │   ├── flights/
│   │   │   └── page.svelte.spec.ts  # ← СОЗДАТЬ
│   │   └── ...
│   ├── demo.spec.ts                 # ✅ СУЩЕСТВУЕТ (удалить после)
│   └── stories/
│       ├── SearchForm.stories.svelte # ← СОЗДАТЬ
│       └── ...
└── e2e/
    ├── demo.test.ts                 # ✅ СУЩЕСТВУЕТ
    ├── search-flights.test.ts       # ← СОЗДАТЬ
    ├── navigation.test.ts           # ← СОЗДАТЬ
    └── currency.test.ts             # ← СОЗДАТЬ
```

---

## 📝 Changelog

| Дата       | Версия | Изменения                                                        |
| ---------- | ------ | ---------------------------------------------------------------- |
| 2026-01-06 | 1.1    | ✅ Реализованы тесты для `lib/utils.ts` (32 теста, 100% успешно) |
| 2026-01-06 | 1.0    | Первичный анализ и создание карты                                |

---

> **Примечание:** Этот документ должен обновляться после добавления новых тестов.  
> Используйте `pnpm test` для запуска unit/component тестов и `pnpm exec playwright test` для E2E.
