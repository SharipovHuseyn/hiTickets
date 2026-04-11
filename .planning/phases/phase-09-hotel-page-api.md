# Phase 9: Hotel Page API Route

**Status:** DONE
**Estimated:** 1 day
**Depends on:** Phase 5, Phase 7

---

## Goal

CMS exposes `/api/v1/hotels/[hid]/page` endpoint with affiliate links.

---

## Requirements

| ID | Description |
|----|-------------|
| API-02 | Hotel page API endpoint |
| API-04 | Affiliate URL generation |
| TEST-01 | Hotel page route/service tests and regression guard |

---

## Success Criteria

1. `POST /api/v1/hotels/[hid]/page` accepts: `checkin`, `checkout`, `adults`, `residency`, `children?`, `currency?`, `locale?`
2. Returns `{ success, meta, data: { hotel, rates, affiliateUrl, bookHash? } }`
3. `affiliateUrl` is valid Ostrovok deep-link
4. Unknown `hid` returns HTTP 404
5. `is_package` rates are marked as package-only (no standalone hotel price)
6. Unit tests cover URL builder and merge logic for `book_hash`, sold-out, and package visibility rules
7. Integration tests verify route contract and regression safety for hotel-page responses
8. `locale` is validated against Payload localization config with fallback to default locale

---

## Deliverables

| File | Description |
|------|-------------|
| `cms/src/app/api/v1/hotels/[hid]/page/route.ts` | API route |
| `cms/src/integrations/etg/utils/affiliate-url-builder.ts` | URL builder |
| `cms/src/integrations/etg/services/hotel-page-merger.ts` | Merger service |
| `cms/tests/unit/etg/affiliate-url-builder.spec.ts` | URL builder unit tests (25) |
| `cms/tests/unit/etg/hotel-page-merger.spec.ts` | Merger unit tests (16) |
| `cms/tests/int/hotel-page.int.spec.ts` | Integration + policy tests (20) |
| `cms/docs/openapi/hotel-page.yaml` | OpenAPI 3.0.3 specification |

---

## Execution Workflow (Mandatory)

- Base branch for this phase: `development`.
- Create a dedicated branch from `development`: `phase-09-hotel-page-api`.
- Switch to that branch and do all phase work there.
- After completing the full phase, make a phase commit.
- Merge the phase branch back into `development`.

```bash
git checkout development
git pull
git checkout -b phase-09-hotel-page-api
# phase work
git add <files>
git commit -m "phase 09: hotel page API"
git checkout development
git merge --no-ff phase-09-hotel-page-api
```

---

## Related

- [Tasks: Phase 9](./phase-09-tasks.md)
