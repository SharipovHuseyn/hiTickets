# Postman API Documentation - Travelpayouts Flights

Документация по всем пользовательским endpoint'ам Travelpayouts API в Postman.

## 📋 Модули (Collections)

Каждый endpoint задокументирован как отдельный модуль Postman для независимого использования:

### 1. **Flights Search** (`01-flights-search.collection.json`)
Поиск рейсов между двумя городами с фильтрацией.

**Параметры:**
- `origin` - IATA код аэропорта вылета (обязательно)
- `destination` - IATA код аэропорта прибытия (обязательно)
- `departDate` - Дата вылета YYYY-MM-DD (обязательно)
- `returnDate` - Дата возврата YYYY-MM-DD (опционально)
- `currency` - Код валюты (опционально)
- `locale` - Язык ответа: ru/en (опционально)
- `sorting` - Сортировка: price, duration, departure, arrival
- `limit` - Максимум результатов (по умолчанию: 30)
- `direct` - 1 для прямых рейсов (опционально)
- `oneWay` - 1 для одностороннего билета (опционально)

**URL:** `GET /api/travelpayouts/flights`

---

### 2. **Flights Directions** (`02-flights-directions.collection.json`)
Получить популярные направления рейсов из/в город.

**Параметры:**
- `origin` - IATA код аэропорта (обязательно)
- `mode` - `from` (популярные направления ИЗ города) или `to` (популярные города В этот город)
- `currency` - Код валюты
- `locale` - Язык ответа: ru/en

**URL:** `GET /api/travelpayouts/flights/directions`

**Примеры запросов:** 2 варианта (направления ИЗ Москвы и направления В Париж)

---

### 3. **Flights Calendar** (`03-flights-calendar.collection.json`)
Получить календарь цен на рейсы на месяц.

**Параметры:**
- `origin` - IATA код вылета (обязательно)
- `destination` - IATA код прибытия (обязательно)
- `month` - Месяц YYYY-MM (обязательно)
- `currency` - Код валюты
- `locale` - Язык ответа: ru/en

**URL:** `GET /api/travelpayouts/flights/calendar`

---

### 4. **Price Range Search** (`04-flights-price-range.collection.json`)
Найти рейсы в диапазоне цен.

**Параметры:**
- `origin` - IATA код вылета (обязательно)
- `destination` - IATA код прибытия (обязательно)
- `departDate` - Дата вылета YYYY-MM-DD (обязательно)
- `returnDate` - Дата возврата (опционально)
- `value_min` - Минимальная цена (обязательно)
- `value_max` - Максимальная цена (обязательно)
- `currency` - Код валюты

**URL:** `GET /api/travelpayouts/flights/price-range`

---

### 5. **City Directions (Raw)** (`05-flights-city-directions.collection.json`)
Получить сырые направления города прямо от Travelpayouts API.

**Параметры:**
- `origin` - IATA код аэропорта (обязательно)
- `currency` - Код валюты

**Ответ:** Объект с ключами по IATA кодам пункта назначения

**URL:** `GET /api/travelpayouts/flights/city-directions`

---

### 6. **Special Offers** (`06-flights-special-offers.collection.json`)
Получить специальные предложения и акции на рейсы.

**Параметры:**
- `currency` - Код валюты
- `locale` - Язык ответа: ru/en

**URL:** `GET /api/travelpayouts/flights/special-offers`

---

### 7. **Navigation Menu** (`07-flights-navigation.collection.json`)
Получить структуру навигационного меню для UI (страны → города → авиакомпании → маршруты).

**Параметры:**
- `currency` - Код валюты
- `locale` - Язык ответа: ru/en

**Заголовки:**
- `CF-IPCountry` - Код страны пользователя (для локализованных рекомендаций)

**URL:** `GET /api/travelpayouts/flights/navigation`

**Примеры запросов:** 2 варианта (полное меню и меню с учетом геолокации пользователя)

---

## 🚀 Использование

### Импорт в Postman

1. Откройте Postman
2. Нажмите **Import**
3. Выберите файл collection JSON
4. Файл автоматически импортируется со всеми переменными и тестами

### Общие переменные

Каждая collection содержит необходимые переменные:
- `cms_base_url` - URL CMS (по умолчанию: `http://localhost:3000`)
- `origin`, `destination` - IATA коды городов
- `currency` - Валюта
- `locale` - Язык
- `departure_at`, `return_at` - Даты путешествия

### Запуск тестов

1. Выберите request в Postman
2. Нажмите **Send**
3. Тесты запустятся автоматически
4. Результаты отобразятся в вкладке **Tests**

---

## 🔄 Кэширование

Все endpoint'ы используют 24-часовое кэширование на стороне сервера:
- Заголовок: `Cache-Control: public, s-maxage=86400`
- Это сокращает нагрузку на Travelpayouts API
- Локальное кэширование браузером игнорируется (`max-age=0`)

---

## 📝 Примечания

- Все dates в формате `YYYY-MM-DD`
- Коды IATA - это трехбуквенные коды аэропортов (MOW, CDG, JFK и т.д.)
- Коды валют: rub, usd, eur, gbp и др.
- Параметр `locale` влияет на язык названий городов и авиакомпаний в ответе

---

## ✅ Тестирование

Каждая collection включает наборы тестов (Test Scripts), которые валидируют:
- HTTP статус 200
- Наличие структуры данных в ответе
- Типы данных полей
- Диапазоны значений (для цен)
- Наличие кэш-заголовков

Тесты использут Chai assertions для проверки ответов.
