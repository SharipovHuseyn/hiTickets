# Postman API Documentation — Travelpayouts | Flights

Документация Travelpayouts Flights теперь следует схеме «отдельно коллекция, отдельно окружение».

## Файлы
- Основная коллекция: [docs/postman/hitickets-ru-dev.collection.json](docs/postman/hitickets-ru-dev.collection.json)
- Окружение (переменные): [docs/postman/hitickets-ru-dev.environment.json](docs/postman/hitickets-ru-dev.environment.json)

## Структура коллекции
Все запросы вложены в родительский item **Flights Data CMS API v1**. Внутри него 7 групп (папок) запросов (пути начинаются с `/api/v1`):
- Travelpayouts Flights — Search
- Travelpayouts Flights — Directions (from/to)
- Travelpayouts Flights — Calendar
- Travelpayouts Flights — Price Range
- Travelpayouts Flights — City Directions (raw)
- Travelpayouts Flights — Special Offers
- Travelpayouts Flights — Navigation Menu (включая геолокационный вариант)

## Как импортировать
1. В Postman нажмите **Import** и выберите коллекцию [docs/postman/hitickets-ru-dev.collection.json](docs/postman/hitickets-ru-dev.collection.json).
2. Отдельно импортируйте окружение [docs/postman/hitickets-ru-dev.environment.json](docs/postman/hitickets-ru-dev.environment.json).
3. В правом верхнем углу выберите окружение перед выполнением запросов.

## Переменные (в окружении)
- `cms_base_url` — базовый URL CMS (по умолчанию http://localhost:3000)
- `origin`, `destination` — IATA коды городов
- `departure_at`, `return_at` — даты поездки YYYY-MM-DD
- `currency` — код валюты (rub/usd/eur/gbp и др.)
- `locale` — язык ответа (ru/en)

## Тесты
В каждом запросе коллекции есть Chai-ассерты, которые проверяют статус 200, структуру данных и наличие кэш-заголовка `Cache-Control: public, s-maxage=86400` (24 часа).

## Кэширование
Все эндпоинты настроены на серверное кэширование 24 часа (`s-maxage=86400`). Браузерное кэширование игнорируется (`max-age=0`).

## Примечания
- Даты только в формате `YYYY-MM-DD`.
- IATA-коды состоят из трех букв (MOW, CDG, JFK и т.д.).
- `locale` влияет на язык городов и авиакомпаний в ответах.
