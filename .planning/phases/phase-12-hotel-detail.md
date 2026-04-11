# Phase 12: Frontend Hotel Detail Page

**Status:** NOT STARTED
**Estimated:** 2 days
**Depends on:** Phase 10, Phase 11

---

## Goal

`/hotels/[slug]` page with full hotel information, gallery, room rates, reviews, POI, and booking CTA.

---

## Context

Hotel detail page receives comprehensive data from Page API (expanded in Phase 9.5):
- Full hotel info: name, stars, address, description, amenities, check-in/out times
- All images for gallery
- Live room rates with details (room name, bed type, meal, cancellation)
- Reviews with full text (must be rendered with `data-noindex` for ETG compliance)
- Nearby POI
- Affiliate booking URL

**Key differences from search:**
- Room details ARE available here (from Hotel Page API rates)
- Multiple room rates to choose from
- Full reviews with text (not just count/avg)

---

## Requirements

| ID | Description |
|----|-------------|
| FRONT-04 | Hotel detail page with full data |
| FRONT-05 | Booking CTA with affiliate link |
| FRONT-06 | Hotel reviews display (with noindex) |
| FRONT-07 | Hotel POI display |
| FRONT-08 | Room rates selection |
| TEST-01 | Hotel detail page tests and regression protections |

---

## Success Criteria

1. Static hotel info: name, stars, address, description, amenities, check-in/out times
2. Photo gallery (swipeable/zoomable) using `images[]` array
3. Live rates per room type with: room name, bed type, meal plan, cancellation policy, price
4. Rate selection and "Book" button opens affiliate URL
5. SEO meta tags from hotel data
6. "No availability" (sold out) state
7. Package-only rates do not show standalone price
8. Guest reviews section with:
   - Average rating and review count
   - Individual reviews (author, date, rating, text)
   - `data-noindex` attribute on reviews section (ETG compliance)
   - "Show more" pagination for long lists
9. Nearby POI section:
   - Grouped by type (airport, beach, center, landmarks)
   - Distance in human-readable format
   - Icons by POI type
10. Room groups with amenities per room type
11. Unit/component tests cover booking CTA, sold-out/package rendering, reviews/POI
12. E2E verifies end-to-end detail-page journey

---

## Deliverables

| File | Description |
|------|-------------|
| `frontend/src/routes/hotels/[slug]/+page.server.ts` | Server load |
| `frontend/src/routes/hotels/[slug]/+page.svelte` | Page component |
| `frontend/src/lib/components/Hotels/HotelGallery.svelte` | Photo gallery |
| `frontend/src/lib/components/Hotels/HotelRoomRates.svelte` | Room rates list |
| `frontend/src/lib/components/Hotels/HotelAmenities.svelte` | Amenities display |
| `frontend/src/lib/components/Hotels/HotelDescription.svelte` | Description sections |
| `frontend/src/lib/components/Hotels/HotelReviews.svelte` | Reviews section |
| `frontend/src/lib/components/Hotels/HotelNearby.svelte` | POI / nearby places |
| `frontend/src/lib/components/Hotels/HotelBookingCta.svelte` | Booking button |
| `frontend/e2e/hotel-detail.spec.ts` | E2E test |
| Component spec files | Unit tests |

---

## Component Specifications

### HotelGallery.svelte

**Props:**
- `images: string[]`
- `hotelName: string`

**Features:**
- Thumbnail strip + main image
- Swipe on mobile
- Lightbox/zoom on click
- Lazy loading
- Placeholder for empty array

### HotelRoomRates.svelte

**Props:**
- `rates: RoomRate[]`
- `currency: string`
- `onBook: (rate: RoomRate) => void`

**Features:**
- Group by room name
- Show: room name, bed type, meal plan icon, cancellation badge, price
- Meal plan mapping: `ro` → "Без питания", `bb` → "Завтрак", etc.
- Cancellation badge: green "Бесплатная отмена до X" or red "Без возврата"
- Package-only: hide price, show "Цена по запросу"
- "Забронировать" button per rate

### HotelAmenities.svelte

**Props:**
- `amenities: string[]`
- `limit?: number` (default show 10, "Показать все")

**Features:**
- Icons for common amenities (Wi-Fi, parking, pool, etc.)
- Expandable list

### HotelDescription.svelte

**Props:**
- `sections: DescriptionSection[]`

**Features:**
- Render each section with title + paragraphs
- Collapsible if long

### HotelReviews.svelte

**Props:**
- `reviews: HotelReview[]`
- `averageRating: number | null`
- `reviewCount: number | null`

**Features:**
- Summary header: rating badge + count
- Review cards: author, date, rating stars, text
- "Show more" pagination (5 at a time)
- **CRITICAL:** Wrap in `<div data-noindex>` for ETG compliance
- Empty state if no reviews

### HotelNearby.svelte

**Props:**
- `pois: PoiItem[]`

**Features:**
- Group by `type` (airport, metro, beach, landmark, etc.)
- Icons by type
- Distance formatting: `<1km` → meters, `≥1km` → km
- Sort by distance within group
- Empty state if no POI

### HotelBookingCta.svelte

**Props:**
- `affiliateUrl: string`
- `bookHash: string | null`
- `soldOut: boolean`
- `cheapestPrice: number | null`
- `currency: string`

**Features:**
- Sticky on mobile
- Shows cheapest price
- "Забронировать" → opens affiliateUrl in new tab
- Sold out: disabled button with "Нет свободных номеров"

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
- [Phase 10: Frontend Hotel Service](./phase-10-frontend-service.md)
