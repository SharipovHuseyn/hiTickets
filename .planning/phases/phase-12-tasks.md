# Phase 12 Tasks: Frontend Hotel Detail Page

**Phase:** [Phase 12: Frontend Hotel Detail Page](./phase-12-hotel-detail.md)
**Status:** NOT STARTED

---

## Tasks

## Testing Standards (Mandatory)

- Follow `.planning/codebase/TESTING.md` for frontend test strategy.
- Minimum: unit/component tests for hotel detail sections and pricing policies.
- Preferred: E2E for detail-page booking journey.
- Regression is not acceptable: affiliate CTA, sold-out state, and package policy must remain covered.
- No trivial tests; verify practical UX behavior and compliance-related rendering.

### Task 12.1: Create +page.server.ts
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/routes/hotels/[slug]/+page.server.ts`

**Implementation:**
```typescript
export const load: PageServerLoad = async ({ params, url, fetch }) => {
  const hid = params.slug; // slug is hid
  const checkin = url.searchParams.get('checkin') ?? getDefaultCheckin();
  const checkout = url.searchParams.get('checkout') ?? getDefaultCheckout();
  const adults = parseInt(url.searchParams.get('adults') ?? '2');
  
  // Fetch hotel page data from CMS API
  const response = await fetch(`/api/v1/hotels/${hid}/page`, {
    method: 'POST',
    body: JSON.stringify({ checkin, checkout, adults }),
  });
  
  if (!response.ok) {
    throw error(response.status, 'Hotel not found');
  }
  
  return await response.json();
};
```

### Task 12.2: Create page component structure
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/routes/hotels/[slug]/+page.svelte`

**Structure:**
```svelte
<script>
  import { hotelPageStore } from '$lib/stores/hotel-page.svelte';
  // ... imports
</script>

<svelte:head>
  <title>{data.name} — HiTickets</title>
  <meta name="description" content="..." />
</svelte:head>

<main>
  <HotelGallery images={data.images} />
  
  <section class="hotel-info">
    <h1>{data.name}</h1>
    <HotelRatingBadge rating={data.reviews.averageRating} />
    <p>{data.address}</p>
    <HotelAmenities amenities={data.amenities} />
  </section>
  
  <HotelDescription sections={data.description} />
  
  {#if data.soldOut}
    <SoldOutBanner />
  {:else}
    <HotelRoomRates rates={data.rates} onBook={handleBook} />
  {/if}
  
  <HotelReviews reviews={data.reviews} />
  
  <HotelNearby pois={data.pois} />
  
  <HotelBookingCta 
    affiliateUrl={data.affiliateUrl}
    soldOut={data.soldOut}
    cheapestPrice={cheapestRate?.price}
  />
</main>
```

### Task 12.3: Create HotelGallery.svelte
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/lib/components/Hotels/HotelGallery.svelte`

**Features:**
- Main image + thumbnail strip
- Swipe gestures on mobile
- Lightbox on click
- Lazy loading for non-visible images
- Placeholder for empty array

### Task 12.4: Create HotelRoomRates.svelte
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/lib/components/Hotels/HotelRoomRates.svelte`

**Features:**
- List of room rates
- Each rate shows: room name, bed info, meal, cancellation, price
- Meal plan icons/labels
- Cancellation badge (refundable/non-refundable)
- Package-only: "Цена по запросу"
- "Забронировать" button per rate

**Meal plan mapping:**
```typescript
const MEAL_LABELS = {
  'ro': 'Без питания',
  'bb': 'Завтрак',
  'hb': 'Полупансион',
  'fb': 'Полный пансион',
  'ai': 'Всё включено',
};
```

### Task 12.5: Create HotelAmenities.svelte
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/lib/components/Hotels/HotelAmenities.svelte`

**Features:**
- Icon + label for each amenity
- Collapsible (show first 10, expand to show all)
- Common amenity icons mapping

### Task 12.6: Create HotelDescription.svelte
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/lib/components/Hotels/HotelDescription.svelte`

**Features:**
- Render each DescriptionSection
- Section title + paragraphs
- Collapsible for long sections

### Task 12.7: Create HotelReviews.svelte
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/lib/components/Hotels/HotelReviews.svelte`

**Features:**
- Header: average rating badge + "X отзывов"
- Review cards: author, date, rating stars, text
- Pagination: "Показать ещё" (5 at a time)
- Empty state
- **CRITICAL:** `<section data-noindex>` wrapper (ETG compliance)

### Task 12.8: Create HotelNearby.svelte
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/lib/components/Hotels/HotelNearby.svelte`

**Features:**
- Group POI by type
- Type icons (airport, metro, beach, landmark, etc.)
- Distance formatting: `<1000m` → "850 м", `≥1000m` → "1.2 км"
- Sort by distance within group
- Empty state

**Type icons mapping:**
```typescript
const POI_ICONS = {
  'airport': IconAirport,
  'metro_station': IconMetro,
  'beach': IconBeach,
  'city_center': IconCenter,
  'train_station': IconTrain,
  // ...
};
```

### Task 12.9: Create HotelBookingCta.svelte
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/lib/components/Hotels/HotelBookingCta.svelte`

**Features:**
- Sticky on mobile (bottom of screen)
- Shows cheapest available price
- "Забронировать" button → opens affiliateUrl (target="_blank")
- Sold out state: disabled, "Нет свободных номеров"

### Task 12.10: Implement affiliate link handling
**Status:** ⬜ NOT STARTED

**Implementation:**
- "Забронировать" opens `affiliateUrl` in new tab
- Track click event for analytics (optional)
- Rate-specific booking: append `book_hash` if needed

### Task 12.11: Add SEO meta tags
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/routes/hotels/[slug]/+page.svelte`

**Tags:**
```svelte
<svelte:head>
  <title>{data.name} — отель в {cityName} | HiTickets</title>
  <meta name="description" content="{data.starRating}★ отель {data.name}. {truncate(data.description[0]?.paragraphs[0], 150)}" />
  <meta property="og:title" content="{data.name}" />
  <meta property="og:image" content="{data.images[0]}" />
  <link rel="canonical" href="https://hitickets.ru/hotels/{data.hid}" />
</svelte:head>
```

### Task 12.12: Handle sold out state
**Status:** ⬜ NOT STARTED

**Implementation:**
- Check `data.soldOut` flag
- Show banner: "К сожалению, на выбранные даты нет свободных номеров"
- Suggest changing dates
- Hide room rates section
- Disable booking CTA

### Task 12.13: Handle package-only pricing
**Status:** ⬜ NOT STARTED

**Implementation:**
- In HotelRoomRates: check `rate.isPackage`
- If true: show "Цена по запросу" instead of price
- In HotelBookingCta: exclude package-only from cheapestPrice calculation

### Task 12.14: E2E test
**Status:** ⬜ NOT STARTED
**File:** `frontend/e2e/hotel-detail.spec.ts`

**Test cases:**
- [ ] Page loads with hotel info
- [ ] Gallery shows images
- [ ] Room rates display correctly
- [ ] Booking CTA click opens affiliate URL
- [ ] Sold out state displays correctly
- [ ] Package-only rate shows "Цена по запросу"
- [ ] Reviews section has data-noindex
- [ ] POI section shows grouped items

### Task 12.15: Unit/component tests
**Status:** ⬜ NOT STARTED
**Files:**
- `frontend/src/routes/hotels/[slug]/+page.svelte.spec.ts`
- `frontend/src/lib/components/Hotels/HotelRoomRates.svelte.spec.ts`
- `frontend/src/lib/components/Hotels/HotelReviews.svelte.spec.ts`
- `frontend/src/lib/components/Hotels/HotelNearby.svelte.spec.ts`
- `frontend/src/lib/components/Hotels/HotelGallery.svelte.spec.ts`
- `frontend/src/lib/components/Hotels/HotelBookingCta.svelte.spec.ts`

**Test cases:**
- [ ] Rate rendering with all fields
- [ ] Package-only price hiding
- [ ] Meal plan label mapping
- [ ] Cancellation badge logic
- [ ] Reviews noindex attribute present
- [ ] POI grouping and distance formatting
- [ ] Gallery image loading
- [ ] CTA states (normal, sold-out, loading)

---

## Summary

| Task | Status | File(s) |
|------|--------|---------|
| 12.1 | ⬜ | `+page.server.ts` |
| 12.2 | ⬜ | `+page.svelte` (structure) |
| 12.3 | ⬜ | `HotelGallery.svelte` |
| 12.4 | ⬜ | `HotelRoomRates.svelte` |
| 12.5 | ⬜ | `HotelAmenities.svelte` |
| 12.6 | ⬜ | `HotelDescription.svelte` |
| 12.7 | ⬜ | `HotelReviews.svelte` |
| 12.8 | ⬜ | `HotelNearby.svelte` |
| 12.9 | ⬜ | `HotelBookingCta.svelte` |
| 12.10 | ⬜ | Affiliate link handling |
| 12.11 | ⬜ | SEO meta tags |
| 12.12 | ⬜ | Sold out state |
| 12.13 | ⬜ | Package-only pricing |
| 12.14 | ⬜ | `hotel-detail.spec.ts` (E2E) |
| 12.15 | ⬜ | Component tests |

**Phase 12 Progress:** 0/15 tasks
