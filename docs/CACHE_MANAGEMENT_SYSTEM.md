┌─────────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT REQUEST                                     │
│                         GET /api/v1/travelpayouts/*                             │
└─────────────────────────────────────────────────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│  LEVEL 1: HTTP Cache (Browser/CDN)                                              │
│  ─────────────────────────────────                                              │
│  Хранение: Browser cache / CDN edge nodes (Cloudflare, Vercel Edge)             │
│  TTL: 24h-7d (s-maxage), SWR: 48h-14d                                           │
└─────────────────────────────────────────────────────────────────────────────────┘
                                       │
                          Cache MISS или stale-while-revalidate
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│  LEVEL 2: Redis Cache (распределённый L1)                                       │
│  ─────────────────────────────────────────                                      │
│  Файлы:                                                                         │
│  • cms/src/integrations/travelpayouts/core/redis-client.ts                      │
│  • cms/src/integrations/travelpayouts/core/cache-manager.ts                     │
│                                                                                 │
│  ┌──────────────────────────────────────────────────────────────────────────┐   │
│  │ Redis Server (redis:8-alpine)                                            │   │
│  │                                                                          │   │
│  │ Key format: travelpayouts:{provider}:{endpoint}:{params_hash}            │   │
│  │ Example:    travelpayouts:aviasales:prices_for_dates:origin=MOW&dest=LED │   │
│  │                                                                          │   │
│  │ Storage: { data: T, cachedAt: ISO, expiresAt: ISO }                      │   │
│  │ TTL: Автоматический через SETEX (24h-7d)                                 │   │
│  └──────────────────────────────────────────────────────────────────────────┘   │
│                                                                                 │
│  Преимущества:                                                                  │
│  ✓ Персистентность (appendonly yes)                                             │
│  ✓ Shared между инстансами (horizontal scaling)                                 │
│  ✓ Автоматический TTL через Redis EXPIRE                                        │
│  ✓ Быстрый доступ (~1ms latency)                                                │
│                                                                                 │
│  Fallback: In-memory Map (если REDIS_URL не настроен)                           │
└─────────────────────────────────────────────────────────────────────────────────┘
                                       │
                              Redis MISS
                                       │
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────────┐
│  LEVEL 3: MongoDB Cache (persistent L2)                                          │
│  ──────────────────────────────────────                                          │
│  Collection: TravelpayoutsCache                                                  │
│  Файл: cms/src/collections/TravelpayoutsCache/config.ts                          │
│                                                                                  │
│  ┌──────────────────────────────────────────────────────────────────────────┐    │
│  │ {                                                                        │    │
│  │   _id: ObjectId,                                                         │    │
│  │   key: "aviasales:prices_for_dates:origin=MOW&destination=LED",          │    │
│  │   provider: "aviasales",                                                 │    │
│  │   data: { flights: [...], ... },                                         │    │
│  │   expiresAt: ISODate("2026-01-28T12:00:00Z"),                            │    │
│  │   createdAt: ISODate("2026-01-26T12:00:00Z"),                            │    │
│  │   updatedAt: ISODate("2026-01-26T12:00:00Z")                             │    │
│  │ }                                                                        │    │
│  └──────────────────────────────────────────────────────────────────────────┘    │
│                                                                                  │
│  При hit: Данные восстанавливаются в Redis с оставшимся TTL                      │
└──────────────────────────────────────────────────────────────────────────────────┘
                                       │
                              MongoDB MISS
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│  LEVEL 4: Travelpayouts API                                                     │
│  ──────────────────────────                                                     │
│  URL: https://api.travelpayouts.com/aviasales/v3/*                              │
│  Rate limit: RateLimiter (token bucket)                                         │
│                                                                                 │
│  После получения данных:                                                        │
│  1. Сохраняем в Redis (L2) с TTL                                                │
│  2. Сохраняем в MongoDB (L3) с expiresAt                                        │
│  3. Возвращаем с Cache-Control headers (L1)                                     │
└─────────────────────────────────────────────────────────────────────────────────┘



┌─────────────────────────────────────────────────────────────────────────────────┐
│                           CACHE LOOKUP FLOW                                      │
└─────────────────────────────────────────────────────────────────────────────────┘

   Client Request
        │
        ▼
   ┌────────────┐     HIT      ┌──────────────────────┐
   │ HTTP Cache │─────────────▶│ Return cached        │
   │ (CDN/Browser)             │ response immediately │
   └────────────┘              └──────────────────────┘
        │ MISS/STALE
        ▼
   ┌────────────┐     HIT      ┌──────────────────────┐
   │ Memory     │─────────────▶│ Return from memory,  │
   │ Cache (LRU)│              │ set HTTP headers     │
   └────────────┘              └──────────────────────┘
        │ MISS
        ▼
   ┌────────────┐     HIT      ┌──────────────────────┐
   │ MongoDB    │─────────────▶│ Hydrate memory cache │
   │ Cache      │              │ Return data          │
   └────────────┘              └──────────────────────┘
        │ MISS
        ▼
   ┌────────────┐              ┌──────────────────────┐
   │ Travelpay- │─────────────▶│ Store in MongoDB     │
   │ outs API   │              │ Store in Memory      │
   └────────────┘              │ Return fresh data    │
                               └──────────────────────┘