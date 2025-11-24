# Countries Seed Implementation Guide

## Обзор

Реализован импорт данных о странах из бесплатного открытого REST Countries API v3.1 в коллекцию `Countries` CMS.

## API Источник

**REST Countries API v3.1**
- URL: `https://restcountries.com/v3.1/all`
- Документация полей: https://gitlab.com/restcountries/restcountries/-/blob/master/FIELDS.md
- Лицензия: Open Source, бесплатное использование

## Выбранные поля API (максимум 10)

Согласно требованиям API, можно запросить до 10 полей. Выбраны наиболее релевантные:

1. **name** — Название страны (common, official, nativeName)
2. **cca2** — ISO 3166-1 alpha-2 код (двухбуквенный, например RU, US)
3. **cca3** — ISO 3166-1 alpha-3 код (трёхбуквенный, например RUS, USA)
4. **capital** — Столица (столицы) страны
5. **region** — Регион (Europe, Asia, Americas, Africa, Oceania)
6. **subregion** — Подрегион (Western Europe, Southern Asia, etc.)
7. **population** — Численность населения
8. **area** — Площадь территории (км²)
9. **flags** — Флаги страны (svg, png URLs)

### URL запроса

```
https://restcountries.com/v3.1/all?fields=name,cca2,cca3,capital,region,subregion,population,area,flags
```

## Изменения в схеме коллекции Countries

Добавлены новые группы полей в `cms/src/collections/Countries/config.ts`:

### 1. География (`geography`)
- `capital` — массив столиц (localized)
- `region` — регион (localized)
- `subregion` — подрегион (localized)
- `area` — площадь в км²
- `population` — численность населения

### 2. Медиа (`media`)
- `image` — загруженное изображение страны (existing)
- `flagSvg` — URL SVG флага
- `flagPng` — URL PNG флага

## Функция seedCountries

Расположение: `cms/src/seed/index.ts`

### Основные возможности:

1. **Получение данных** из REST Countries API
2. **Проверка существования** страны по ISO коду (cca2)
3. **Создание новых записей** или **обновление существующих**
4. **Двуязычная поддержка** (ru/en локализация)
5. **Обработка ошибок** с подробным логированием
6. **Прогресс-индикация** каждые 50 стран

### Логика работы:

```typescript
// 1. Запрос данных из API
const response = await fetch(apiUrl)
const countries: CountryApiData[] = await response.json()

// 2. Для каждой страны:
//    - Проверить существование по isoCode
//    - Если существует → обновить данные
//    - Если не существует → создать новую запись
//    - Добавить локализацию для ru и en

// 3. Вернуть статистику: создано, обновлено, ошибок
```

## Использование

### Запуск импорта стран

```bash
cd cms
pnpm seed
```

По умолчанию будут импортированы:
- ✅ Страны (REST Countries API)
- ✅ Города (Travelpayouts API)
- ✅ Аэропорты (Travelpayouts API)
- ✅ Авиакомпании (Travelpayouts API)

### Импорт только стран

Можно указать только URL для стран через переменную окружения:

```bash
COUNTRIES_API_URL="https://restcountries.com/v3.1/all?fields=name,cca2,cca3,capital,region,subregion,population,area,flags" pnpm seed
```

### Кастомный URL

```bash
COUNTRIES_API_URL="https://restcountries.com/v3.1/alpha?codes=ru,us,de&fields=name,cca2,capital,region,population,flags" pnpm seed
```

## Структура данных в Payload

Пример созданной записи в коллекции Countries:

```json
{
  "name": "Thailand",
  "slug": "thailand",
  "isoCode": "TH",
  "geography": {
    "capital": [
      { "city": "Bangkok" }
    ],
    "region": "Asia",
    "subregion": "South-Eastern Asia",
    "area": 513120,
    "population": 65859640
  },
  "media": {
    "flagSvg": "https://flagcdn.com/th.svg",
    "flagPng": "https://flagcdn.com/w320/th.png"
  },
  "statistics": {
    // Существующие поля статистики
  },
  "about": {
    // Существующие поля описания
  }
}
```

## Обработка ошибок

Функция обрабатывает ошибки для каждой страны отдельно:

- ❌ Если не удалось обработать одну страну — логирует ошибку и продолжает
- ✅ В конце выводит статистику: создано, обновлено, ошибок
- 🔄 Повторные запуски безопасны — существующие записи обновляются

## Примеры вывода

```
🌍 Начинаю импорт стран...
📊 Получено 250 стран
✅ Обработано 50 стран...
✅ Обработано 100 стран...
✅ Обработано 150 стран...
✅ Обработано 200 стран...
✅ Обработано 250 стран...
🌍 Импорт стран завершён: создано 245, обновлено 5, пропущено 0, ошибок 0
```

## Дальнейшие улучшения

### Возможные расширения:

1. **Валюты** — добавить поле `currencies`
2. **Языки** — добавить поле `languages`
3. **Границы** — добавить поле `borders` (коды граничащих стран)
4. **Часовые пояса** — добавить поле `timezones`
5. **Переводы названий** — использовать `translations` из API

### Ограничения API:

- Максимум 10 полей на запрос
- Все запросы должны явно указывать `fields` параметр для endpoint `/all`

## Примеры фильтрации данных

### Получить только европейские страны:

```
https://restcountries.com/v3.1/region/europe?fields=name,cca2,capital,region,population,area,flags
```

### Получить конкретные страны по кодам:

```
https://restcountries.com/v3.1/alpha?codes=ru,th,us&fields=name,cca2,capital,region,population,flags
```

### Поиск по названию:

```
https://restcountries.com/v3.1/name/thailand?fields=name,cca2,capital,region,population,flags
```

## Соответствие инструкциям проекта

✅ Используется `pnpm` package manager  
✅ Соблюдены паттерны локализации (ru/en)  
✅ После изменения схемы выполнен `pnpm generate:types`  
✅ Seed функция следует существующим паттернам  
✅ TypeScript типы строго типизированы  
✅ Обработка ошибок и логирование реализованы  

## Ссылки

- [REST Countries API](https://restcountries.com)
- [API Fields Documentation](https://gitlab.com/restcountries/restcountries/-/blob/master/FIELDS.md)
- [ISO 3166-1 Country Codes](https://en.wikipedia.org/wiki/ISO_3166-1)
