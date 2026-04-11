# Phase 1 Tasks: ETG Core Setup

**Phase:** [Phase 1: ETG Core Setup](./phase-01-etg-core-setup.md)
**Status:** COMPLETED

---

## Tasks

## Testing Standards (Mandatory)

- Follow `.planning/codebase/TESTING.md` conventions and file naming.
- Minimum for this phase: practical unit tests for config/client + sandbox connection smoke.
- Regression is not acceptable: phase is complete only if relevant existing and new tests stay green.
- Trivial tests are forbidden (`2 + 2 = 4`-style checks). Test contract behavior, error paths, and integration assumptions.

### Task 1.1: Create EtgConfig type and getEtgConfig()
**Status:** ✅ COMPLETED

**Description:**
Создать типы конфигурации и функцию-синглтон для получения ETG credentials.

**Acceptance Criteria:**
- [ ] `EtgConfig` interface with: `keyId`, `apiKey`, `baseUrl`, `marker`
- [ ] `getEtgConfig()` reads from `process.env`
- [ ] Throws if required vars missing
- [ ] Marker can be empty (optional for sandbox)

**File:** `cms/src/integrations/etg/config.ts`

---

### Task 1.2: Create EtgHttpClient class
**Status:** ✅ COMPLETED

**Description:**
HTTP клиент для запросов к ETG API с Basic Auth.

**Acceptance Criteria:**
- [ ] Constructor takes `EtgConfig`
- [ ] `request<T>(method, path, body?)` method
- [ ] Basic Auth header: `Authorization: Basic base64(keyId:apiKey)`
- [ ] Content-Type: application/json
- [ ] Error handling for non-2xx responses

**File:** `cms/src/integrations/etg/core/http-client.ts`

---

### Task 1.3: Create public exports
**Status:** ✅ COMPLETED

**Description:**
Index file для удобного импорта.

**Acceptance Criteria:**
- [ ] Export `EtgConfig`, `getEtgConfig`
- [ ] Export `EtgHttpClient`

**File:** `cms/src/integrations/etg/index.ts`

---

### Task 1.4: Create test-connection script
**Status:** ✅ COMPLETED

**Description:**
Скрипт для ручной проверки подключения к sandbox.

**Acceptance Criteria:**
- [ ] Calls `/api/b2b/v3/hotel/info/` with test hid
- [ ] Logs success/failure
- [ ] Can run via `tsx`

**File:** `cms/src/integrations/etg/scripts/test-connection.ts`

---

### Task 1.5: Add environment variables to .env.example
**Status:** ✅ COMPLETED

**Description:**
Документировать необходимые переменные.

**Acceptance Criteria:**
- [ ] ETG_KEY_ID=
- [ ] ETG_API_KEY=
- [ ] ETG_BASE_URL=https://api-sandbox.worldota.net
- [ ] ETG_MARKER=

---

### Task 1.6: Unit tests
**Status:** ✅ COMPLETED

**Description:**
Тесты для config и http-client.

**Acceptance Criteria:**
- [ ] Test getEtgConfig() with valid env
- [ ] Test getEtgConfig() throws on missing vars
- [ ] Test EtgHttpClient auth header format
- [ ] Tests cover non-trivial behavior (timeout/error mapping/request payload), not language/runtime basics
- [ ] Regression check: existing ETG tests and new tests pass together

---

## Summary

| Task | Status | File(s) |
|------|--------|---------|
| 1.1 | ✅ | `cms/src/integrations/etg/config.ts` |
| 1.2 | ✅ | `cms/src/integrations/etg/core/http-client.ts` |
| 1.3 | ✅ | `cms/src/integrations/etg/index.ts` |
| 1.4 | ✅ | `cms/src/integrations/etg/scripts/test-connection.ts` |
| 1.5 | ✅ | `.env.example` |
| 1.6 | ✅ | Unit tests |

**Phase 1 Progress:** 6/6 tasks
