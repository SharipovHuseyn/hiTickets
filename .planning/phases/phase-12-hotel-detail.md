# Phase 12: Frontend Hotel Detail Page

**Status:** NOT STARTED
**Estimated:** 2 days
**Depends on:** Phase 10, Phase 11

---

## Goal

`/hotels/[slug]` page with gallery, rates, and booking CTA.

---

## Requirements

| ID | Description |
|----|-------------|
| FRONT-04 | Hotel detail page |
| FRONT-05 | Booking CTA with affiliate link |
| FRONT-06 | Hotel reviews display |
| FRONT-07 | Hotel POI display |
| TEST-01 | Hotel detail page tests and regression protections |

---

## Success Criteria

1. Static hotel info: name, stars, address, amenities
2. Photo gallery (swipeable)
3. Live rates per room type
4. "Book" button opens affiliate URL
5. SEO meta tags
6. "No availability" state
7. Package-only rates do not show standalone hotel price
8. Guest reviews section with average rating, review count, and individual reviews
9. Nearby POI section (airport, beach, center, landmarks with distances)
10. Unit/component tests cover booking CTA, sold-out/package rendering, and reviews/POI edge cases
11. E2E verifies end-to-end detail-page journey without regressions

---

## Deliverables

| File | Description |
|------|-------------|
| `frontend/src/routes/hotels/[slug]/+page.server.ts` | Server load |
| `frontend/src/routes/hotels/[slug]/+page.svelte` | Page |
| `frontend/src/lib/components/Hotels/HotelGallery.svelte` | Gallery |
| `frontend/src/lib/components/Hotels/HotelRoomRates.svelte` | Rates |
| `frontend/src/lib/components/Hotels/HotelAmenities.svelte` | Amenities |
| `frontend/src/lib/components/Hotels/HotelReviews.svelte` | Reviews section |
| `frontend/src/lib/components/Hotels/HotelNearby.svelte` | POI / nearby places |

---

## Execution Workflow (Mandatory)

- Base branch for this phase: `development`.
- Create a dedicated branch from `development`: `phase-12-hotel-detail`.
- Switch to that branch and do all phase work there.
- After completing the full phase, make a phase commit.
- Merge the phase branch back into `development`.

```bash
git checkout development
git pull
git checkout -b phase-12-hotel-detail
# phase work
git add <files>
git commit -m "phase 12: frontend hotel detail page"
git checkout development
git merge --no-ff phase-12-hotel-detail
```

---

## Related

- [Tasks: Phase 12](./phase-12-tasks.md)
