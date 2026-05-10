# Ramis Travel CMS

Payload CMS для проекта Ramis Travel — платформы для бронирования авиабилетов.

## Быстрый старт

### Локальная установка

1. **Клонировать репозиторий** (если еще не сделано)

2. **Настроить переменные окружения:**
   ```bash
   cp .env.example .env
   ```
   
   Обязательные переменные:
   ```env
   DATABASE_URI=mongodb://127.0.0.1:27017/ramis-travel
   PAYLOAD_SECRET=your_secret_here
   YANDEX_RASP_API_KEY=your_yandex_api_key_here
   ```

3. **Установить зависимости и запустить:**
   ```bash
   pnpm install && pnpm dev
   ```

4. **Открыть в браузере:**
   ```
   http://localhost:3000
   ```

## Импорт данных (Seed)

### Базовое использование

```bash
# Импорт всех сущностей
pnpm seed

# Импорт только стран
pnpm seed countries

# Импорт городов и аэропортов
pnpm seed cities airports

# Альтернативный синтаксис
pnpm seed --only=airlines,countries
```

### Доступные сущности

- `countries` — Страны из REST Countries API
- `cities` — Города из Travelpayouts API
- `airports` — Аэропорты из Travelpayouts API
- `airlines` — Авиакомпании из Travelpayouts API

📖 **Подробнее:** [SEED_AND_ENRICHMENT_GUIDE.md](./SEED_AND_ENRICHMENT_GUIDE.md)

## Автоматическое обогащение данных

### Коды Яндекс.Расписаний для аэропортов

При первом запросе аэропорта через API автоматически:
- Запрашивается код станции из Яндекс.Расписаний
- Сохраняется в поле `yandexCode`
- Возвращается в ответе API

**Требования:**
- API ключ Яндекс.Расписаний в `.env`
- Получить ключ: https://developer.tech.yandex.ru/

📖 **Подробнее:** [SEED_AND_ENRICHMENT_GUIDE.md](./SEED_AND_ENRICHMENT_GUIDE.md)

## Дополнительная документация

- [Импорт стран из REST Countries API](./COUNTRIES_SEED_GUIDE.md)
- [REST Countries API Reference](./REST_COUNTRIES_API_REFERENCE.md)
- [Seed и обогащение данных](./SEED_AND_ENRICHMENT_GUIDE.md)

## ETG countries

- Для стран используется только `countries.etgRegionId`
- Блок `countries.hotels` удален
- ETG region seed scripts должны писать только в `countries.etgRegionId`

## Разработка

1. First [clone the repo](#clone) if you have not done so already
2. `cd my-project && cp .env.example .env` to copy the example environment variables. You'll need to add the `MONGODB_URI` from your Cloud project to your `.env` if you want to use S3 storage and the MongoDB database that was created for you.

3. `pnpm install && pnpm dev` to install dependencies and start the dev server
4. open `http://localhost:3000` to open the app in your browser

That's it! Changes made in `./src` will be reflected in your app. Follow the on-screen instructions to login and create your first admin user. Then check out [Production](#production) once you're ready to build and serve your app, and [Deployment](#deployment) when you're ready to go live.

#### Docker (Optional)

If you prefer to use Docker for local development instead of a local MongoDB instance, the provided docker-compose.yml file can be used.

To do so, follow these steps:

- Modify the `MONGODB_URI` in your `.env` file to `mongodb://127.0.0.1/<dbname>`
- Modify the `docker-compose.yml` file's `MONGODB_URI` to match the above `<dbname>`
- Run `docker-compose up` to start the database, optionally pass `-d` to run in the background.

## How it works

The Payload config is tailored specifically to the needs of most websites. It is pre-configured in the following ways:

### Collections

See the [Collections](https://payloadcms.com/docs/configuration/collections) docs for details on how to extend this functionality.

- #### Users (Authentication)

  Users are auth-enabled collections that have access to the admin panel.

  For additional help, see the official [Auth Example](https://github.com/payloadcms/payload/tree/main/examples/auth) or the [Authentication](https://payloadcms.com/docs/authentication/overview#authentication-overview) docs.

- #### Media

  This is the uploads enabled collection. It features pre-configured sizes, focal point and manual resizing to help you manage your pictures.

### Docker

Alternatively, you can use [Docker](https://www.docker.com) to spin up this template locally. To do so, follow these steps:

1. Follow [steps 1 and 2 from above](#development), the docker-compose file will automatically use the `.env` file in your project root
1. Next run `docker-compose up`
1. Follow [steps 4 and 5 from above](#development) to login and create your first admin user

That's it! The Docker instance will help you get up and running quickly while also standardizing the development environment across your teams.

## Questions

If you have any issues or questions, reach out to us on [Discord](https://discord.com/invite/payload) or start a [GitHub discussion](https://github.com/payloadcms/payload/discussions).
