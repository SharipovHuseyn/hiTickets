# Phase 1: ETG Core Setup

**Status:** COMPLETED
**Completed:** 2026-03-08
**Estimated:** -
**Actual:** -

---

## Goal

Developers can make authenticated requests to the ETG sandbox API from the CMS.

---

## Context

ETG (Emerging Travel Group) предоставляет B2B API для поиска и бронирования отелей. Для работы с API необходима базовая инфраструктура: HTTP клиент с аутентификацией и конфигурация окружения.

ETG использует HTTP Basic Auth с KEY_ID и API_KEY.

---

## Requirements

| ID | Description |
|----|-------------|
| ETG-01 | HTTP client with Basic Auth |
| ETG-02 | Environment config (KEY_ID, API_KEY, BASE_URL, MARKER) |
| TEST-01 | Practical unit coverage and regression safety for ETG core |

---

## Success Criteria

1. `EtgHttpClient` class exists with HTTP Basic Auth
2. `EtgConfig` type and `getEtgConfig()` singleton available
3. Environment variables configured: `ETG_KEY_ID`, `ETG_API_KEY`, `ETG_BASE_URL`, `ETG_MARKER`
4. `test-connection.ts` script verifies sandbox connectivity
5. Unit tests pass for config and HTTP client
6. Regression guard is explicit: tests cover real ETG contract behavior, not trivial assertions

---

## Deliverables

| File | Description |
|------|-------------|
| `cms/src/integrations/etg/config.ts` | Configuration types and getEtgConfig() |
| `cms/src/integrations/etg/core/http-client.ts` | EtgHttpClient class |
| `cms/src/integrations/etg/index.ts` | Public exports |
| `cms/src/integrations/etg/scripts/test-connection.ts` | Manual verification script |

---

## Dependencies

None — this is the foundation phase.

---

## Notes

- `.env` already contains ETG_KEY_ID, ETG_API_KEY, ETG_BASE_URL, ETG_MARKER (MARKER пока пустой)
- Sandbox URL: `https://api-sandbox.worldota.net`
- Production URL: `https://api.worldota.net`

---

## Execution Workflow (Mandatory)

- Base branch for this phase: `development`.
- Create a dedicated branch from `development`: `phase-01-etg-core-setup`.
- Switch to that branch and do all phase work there.
- After completing the full phase, make a phase commit.
- Merge the phase branch back into `development`.

```bash
git checkout development
git pull
git checkout -b phase-01-etg-core-setup
# phase work
git add <files>
git commit -m "phase 01: ETG core setup"
git checkout development
git merge --no-ff phase-01-etg-core-setup
```

---

## Related

- [Tasks: Phase 1](./phase-01-tasks.md)
