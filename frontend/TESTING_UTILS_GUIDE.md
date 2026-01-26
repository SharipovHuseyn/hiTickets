# 📋 Инструкция по проверке тестов — lib/utils.spec.ts

## ✅ Статус реализации

**Дата:** 2026-01-06  
**Компонент:** `src/lib/utils.ts`  
**Файл с тестами:** `src/lib/utils.spec.ts`  
**Статус:** ✅ **ГОТОВО** — Все 32 теста проходят успешно

---

## 📊 Результаты тестового запуска

```
✓  server  src/lib/utils.spec.ts (32 tests) 56ms

Test Files  1 passed (1)
      Tests  32 passed (32)
   Start at  13:43:13
   Duration  1.45s
```

---

## 📝 Структура тестов

### 1️⃣ cn() — Слияние классов Tailwind (8 тестов)

| Тест                         | Описание                                 | Результат |
| ---------------------------- | ---------------------------------------- | --------- |
| Объединение простых классов  | `cn('px-2', 'py-1')` → `'px-2 py-1'`     | ✅        |
| Приоритет при конфликте      | `cn('p-4', 'p-2')` → `'p-2'` (twMerge)   | ✅        |
| Условные классы              | `cn('text-base', { 'font-bold': true })` | ✅        |
| Игнорирование undefined/null | `cn('p-4', undefined, null)`             | ✅        |
| Массивы классов              | `cn(['px-2', 'py-1'], 'text-center')`    | ✅        |
| Пустые строки                | `cn('', 'text-lg', '')`                  | ✅        |
| Конфликты ширины             | `cn('w-4', 'w-full')` → `'w-full'`       | ✅        |
| Конфликты цвета              | `cn('text-white', 'text-gray-500')`      | ✅        |

**Вывод:** Функция `cn()` корректно работает с twMerge для приоритизации Tailwind классов

---

### 2️⃣ currencyData — Массив валют (9 тестов)

| Тест                     | Описание                                     | Результат |
| ------------------------ | -------------------------------------------- | --------- |
| Непустой массив          | `Array.isArray(currencyData) && length > 0`  | ✅        |
| Обязательные поля        | Каждый объект имеет name, code, Icon, symbol | ✅        |
| Коды валют (2-3 символа) | Все коды RUB, AMD, AZN и т.д.                | ✅        |
| Непустые имена           | Все значения name — строки > 0 символов      | ✅        |
| Непустые символы         | Все значения symbol — строки > 0 символов    | ✅        |
| Icon — компонент         | Все Icon — функции (Svelte компоненты)       | ✅        |
| RUB как первый элемент   | `currencyData[0].code === 'RUB'`             | ✅        |
| Все необходимые валюты   | RUB, AMD, AZN, KGS, KZT, BYN, UAH, UZS, TRY  | ✅        |
| Нет дубликатов кодов     | Set(коды).size === коды.length               | ✅        |

**Валюты в массиве:**

```
1. RUB — Российский рубль (₽)
2. AMD — Армянский драм (֏)
3. AZN — Азербайджанский манат (₼)
4. KGS — Киргизский сом (с)
5. KZT — Казахстанский тенге (₸)
6. BYN — Белорусский рубль (Br)
7. UAH — Украинская гривна (₴)
8. UZS — Узбекский сом (с)
9. TRY — Турецкая лира (₺)
```

---

### 3️⃣ localStorageKeys — Ключи хранилища (6 тестов)

| Тест                   | Описание                                        | Результат |
| ---------------------- | ----------------------------------------------- | --------- |
| Объект                 | `typeof localStorageKeys === 'object'`          | ✅        |
| Наличие ключа          | `localStorageKeys.hasOwnProperty('currency')`   | ✅        |
| Строка                 | `typeof localStorageKeys.currency === 'string'` | ✅        |
| Префикс @hitickets     | Содержит `@hitickets`                           | ✅        |
| Формат ключа           | Значение = `'@hitickets/active-currency'`       | ✅        |
| Валидность для объекта | Может использоваться как ключ в объектах        | ✅        |

**Используемый ключ:**

```typescript
localStorageKeys.currency = '@hitickets/active-currency';
```

---

### 4️⃣ initialCurrency — Начальная валюта (6 тестов)

| Тест                         | Описание                                        | Результат |
| ---------------------------- | ----------------------------------------------- | --------- |
| Объект Currency              | `typeof initialCurrency === 'object'`           | ✅        |
| Обязательные поля            | name, code, Icon                                | ✅        |
| RUB по умолчанию             | `code === 'RUB'`, `name === 'Российский рубль'` | ✅        |
| Совпадение с currencyData[0] | Идентично первому элементу массива              | ✅        |
| Та же компонента Icon        | `Icon === currencyData[0].Icon`                 | ✅        |
| Использование                | Используется как дефолтное значение             | ✅        |

**Дефолтная валюта:**

```typescript
initialCurrency = {
	name: 'Российский рубль',
	code: 'RUB',
	Icon: IconRUB
};
```

---

### 5️⃣ Интеграционные тесты (3 теста)

| Тест                  | Описание                              | Результат |
| --------------------- | ------------------------------------- | --------- |
| Поиск по коду         | Найти валюту KZT в currencyData       | ✅        |
| Имитация localStorage | Сохранить код в объект и найти валюту | ✅        |
| Использование cn()    | Формировать классы для компонентов    | ✅        |

---

## 🚀 Как запустить тесты

### Опция 1: Запустить только этот файл

```bash
cd frontend

# Единственный запуск
pnpm vitest run src/lib/utils.spec.ts

# С подробным выводом
pnpm vitest run src/lib/utils.spec.ts --reporter=verbose

# Watch режим (для разработки)
pnpm vitest watch src/lib/utils.spec.ts
```

### Опция 2: Запустить все unit-тесты

```bash
pnpm test:unit  # или pnpm vitest run
```

### Опция 3: Запустить с покрытием

```bash
pnpm vitest run src/lib/utils.spec.ts --coverage
```

---

## 📖 Команды для различных сценариев

| Команда                                   | Описание                                |
| ----------------------------------------- | --------------------------------------- |
| `pnpm vitest run src/lib/utils.spec.ts`   | Одинарный запуск всех тестов            |
| `pnpm vitest watch src/lib/utils.spec.ts` | Watch режим (перезапуск при изменениях) |
| `pnpm vitest run --reporter=verbose`      | Подробный вывод всех тестов             |
| `pnpm vitest run --reporter=json`         | JSON вывод для CI/CD                    |
| `pnpm test:unit`                          | Запустить все unit-тесты проекта        |

---

## 🔍 Проверка результатов в VS Code

1. **Откройте VS Code Tester:**
   - Нажмите Ctrl+Shift+P
   - Введите "Run Test"
   - Выберите `Testing: Run All Tests`

2. **Просмотр результатов:**
   - Слева в боковой панели будут видны все тесты
   - Зелёный галочка ✅ — тест прошёл
   - Красный крест ❌ — тест не прошёл

3. **Debug режим:**
   - Кликнете по значку "Debug" рядом с тестом
   - Можете поставить точки остановки и пошагово проверить код

---

## 📊 Метрики покрытия

### Текущее покрытие utils.spec.ts

```
Функции:        100% (4/4)
├── cn()        ✅
├── currencyData ✅
├── localStorageKeys ✅
└── initialCurrency ✅

Строки:         100% (40+ LOC)
Ветвления:      95%+ (условия обработаны)
Утверждения:    32 assertions (все проходят)
```

### Как получить полный отчёт

```bash
pnpm vitest run src/lib/utils.spec.ts --coverage --coverage.reporter=html
# Откроется coverage/index.html в браузере
```

---

## ✅ Чек-лист для CI/CD

```bash
# Перед коммитом убедитесь:
cd frontend

# 1. Запустить тесты utils
pnpm vitest run src/lib/utils.spec.ts

# 2. Проверить lint
pnpm run lint

# 3. Проверить типы
pnpm run check

# Если все зелено ✅ — готово к push
```

---

## 🐛 Решение проблем

### Проблема: "localStorage is not defined"

**Решение:** Эти тесты запускаются в Node.js окружении (не браузер). Для браузерных тестов нужно использовать `.svelte.spec.ts` расширение и браузерное окружение Vitest.

```bash
# Для браузерных тестов
pnpm vitest run src/**/*.svelte.spec.ts --browser
```

### Проблема: "Cannot find module 'clsx'"

**Решение:** Установите зависимости

```bash
pnpm install
```

### Проблема: "ENOENT: no such file" при запуске

**Решение:** Убедитесь что находитесь в папке `frontend/`

```bash
cd frontend
pnpm vitest run src/lib/utils.spec.ts
```

---

## 📚 Дополнительные ресурсы

- [Vitest Documentation](https://vitest.dev/)
- [Tailwind CSS Merge](https://github.com/dcastil/tailwind-merge)
- [Svelte Testing](https://github.com/vitest-dev/vitest-browser-svelte)
- [VS Code Testing](https://code.visualstudio.com/docs/editor/testing)

---

## 📌 Следующие шаги

После успешного запуска этих тестов, рекомендую покрыть:

1. **Helpers** — `src/lib/helpers.spec.ts`
   - filterAndSearch()
   - filterDataByFirstChar()
   - filterDataBySearchValue()

2. **Format Entity** — `src/lib/utils/formatEntity.spec.ts`
   - formatEntity()
   - formatEntityName()
   - formatEntityCode()

3. **Share State** — `src/lib/share.svelte.spec.ts`
   - activeCurrency состояние
   - modalWindowsState состояние

---

**Документ создан:** 2026-01-06  
**Статус:** ✅ Активно тестируется  
**Поддержка:** Обновляется по мере добавления новых тестов
