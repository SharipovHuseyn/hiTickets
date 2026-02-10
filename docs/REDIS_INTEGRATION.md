# Redis Integration в CMS

## 📋 Обзор

В проекте Redis используется для **двух независимых целей**:

### 1. **Payload CMS KV Storage** (`@payloadcms/kv-redis`)
**Файл:** `src/payload.config.ts`  
**Назначение:** Официальный Payload механизм для:
- 🔒 Lock management (блокировки для distributed operations)
- ⏱️ Rate limiting
- 📦 Upload caching
- 🔑 Session storage (опционально)

**Конфигурация:**
```typescript
kv: redisKVAdapter({
  redisURL: process.env.REDIS_URL,
  keyPrefix: 'payload-kv',
})
```

**Префикс ключей:** `payload-kv:*`

---

### 2. **Travelpayouts API Cache** (кастомная реализация)
**Файл:** `src/integrations/travelpayouts/core/redis-client.ts`  
**Назначение:** Кеширование внешних API запросов:
- ✈️ Aviasales flights data
- 🚂 Tutu railways data
- 🏨 Hotels data
- 🌍 Geo-location enrichment

**Конфигурация:**
```typescript
// Та же переменная REDIS_URL
const client = createClient({ url: process.env.REDIS_URL })
```

**Префикс ключей:** `travelpayouts:*`

**Fallback:** Если Redis недоступен, используется in-memory кеш (теряется при рестарте).

---

## 🔧 Настройка

### Переменные окружения

```bash
# .env или docker-compose.yml
REDIS_URL=redis://redis:6379

# Опционально: пароль
REDIS_URL=redis://:password@redis:6379

# Опционально: дополнительные настройки кеша
CACHE_ENABLED=true                # Включить кеш Travelpayouts (default: true)
CACHE_DEFAULT_TTL=3600            # TTL по умолчанию (default: 3600 секунд)
```

### Инициализация

**Автоматическая инициализация при старте:**

Redis подключается автоматически через `onInit` хук в [src/payload.config.ts](src/payload.config.ts):

```typescript
export default buildConfig({
  // ...
  onInit: async (payload) => {
    await cacheManager.init(payload)
    payload.logger.info('💾 Travelpayouts CacheManager initialized')
  },
})
```

**Ожидаемые логи при старте:**

```
[CacheManager] Initialized with Payload + Redis
[RedisCache] Connected successfully
💾 Travelpayouts CacheManager initialized
```

**Если Redis недоступен:**

```
[RedisCache] REDIS_URL not configured, Redis cache disabled
[CacheManager] Initialized with Payload + in-memory fallback
💾 Travelpayouts CacheManager initialized
```

### Docker Compose

Redis контейнер уже настроен в `devops/backend.compose.yml`:

```yaml
redis:
  image: redis:8.2-alpine
  container_name: redis
  restart: unless-stopped
  command: ["redis-server"]
  networks:
    - traefik_network
```

---

## ✅ Проверка работы Redis

### 1. **Быстрая проверка переменной окружения**

```bash
# В контейнере CMS
docker-compose -f devops/backend.compose.yml exec cms printenv | grep REDIS_URL

# Ожидаемый результат:
# REDIS_URL=redis://redis:6379
```

### 2. **Проверка логов при старте**

```bash
docker-compose -f devops/backend.compose.yml logs cms | grep -i redis
```

**Ожидаемые логи при включенном Redis:**
```
[RedisCache] Connected successfully
[RedisCache] Initializing Redis connection: redis://redis:6379
```

**Логи при отключенном Redis:**
```
[RedisCache] REDIS_URL not configured, Redis cache disabled
```

### 3. **Проверка ключей в Redis**

```bash
# Подключиться к Redis CLI
docker-compose -f devops/backend.compose.yml exec redis redis-cli

# Посмотреть все ключи Payload
> KEYS "payload-kv:*"

# Посмотреть все ключи Travelpayouts
> KEYS "travelpayouts:*"

# Общее количество ключей
> DBSIZE

# Проверить TTL конкретного ключа
> TTL "travelpayouts:flights:MOW-LED"
```

### 4. **Мониторинг в реальном времени**

```bash
# Terminal 1: Мониторинг Redis команд
docker-compose -f devops/backend.compose.yml exec redis redis-cli MONITOR

# Terminal 2: Сделать API запрос
curl "http://localhost:3000/api/v1/travelpayouts/city-directions?origin=MOW"
```

Вы увидите команды `SET`, `GET`, `EXPIRE` в логах MONITOR.

### 5. **Статистика Redis**

```bash
docker-compose -f devops/backend.compose.yml exec redis redis-cli INFO stats
```

---

## 🚨 Что делать если Redis не работает

### Симптомы:
- ⚠️ Логи: `[RedisCache] REDIS_URL not configured`
- 🐌 Медленные повторные запросы к API
- 🔄 Кеш теряется при перезагрузке CMS

### Решение:

1. **Проверить, что Redis контейнер запущен:**
   ```bash
   docker-compose -f devops/backend.compose.yml ps redis
   ```

2. **Запустить Redis если остановлен:**
   ```bash
   docker-compose -f devops/backend.compose.yml up -d redis
   ```

3. **Проверить переменную окружения:**
   ```bash
   # Добавить в cms/.env
   echo "REDIS_URL=redis://redis:6379" >> .env
   ```

4. **Перезапустить CMS:**
   ```bash
   docker-compose -f devops/backend.compose.yml restart cms
   ```

5. **Проверить логи:**
   ```bash
   docker-compose -f devops/backend.compose.yml logs cms --tail=50 | grep -i redis
   ```

---

## 📊 Метрики и производительность

### Payload KV Storage
- Используется эпизодически (locks, rate limits)
- Малый объем данных
- TTL управляется Payload автоматически

### Travelpayouts Cache
- Активно используется при каждом API запросе
- Средний размер: 10-100 KB на ключ
- TTL: 3600 секунд (настраивается через `CACHE_DEFAULT_TTL`)
- Примерный объем: ~10000 ключей в production

### Оптимизация

```bash
# Очистить только Travelpayouts кеш
redis-cli --scan --pattern "travelpayouts:*" | xargs redis-cli DEL

# Очистить весь Redis (ОСТОРОЖНО!)
redis-cli FLUSHDB
```

---

## 🔗 Связанные файлы

- **Payload config:** `src/payload.config.ts`
- **Travelpayouts Redis client:** `src/integrations/travelpayouts/core/redis-client.ts`
- **Travelpayouts config:** `src/integrations/travelpayouts/config.ts`
- **Docker compose:** `devops/backend.compose.yml`

---

## ℹ️ Дополнительная информация

- **Payload KV Redis Docs:** https://github.com/payloadcms/payload/tree/main/packages/kv-redis
- **Redis Node Client:** https://github.com/redis/node-redis
- **Travelpayouts Integration Docs:** `docs/travelpayouts/01-CORE-INFRASTRUCTURE.md`
