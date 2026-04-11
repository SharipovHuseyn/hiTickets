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

### Task 12.2: Wire page to hotelPageStore
**Status:** ⬜ NOT STARTED

### Task 12.3: Create HotelGallery.svelte
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/lib/components/Hotels/HotelGallery.svelte`

### Task 12.4: Create HotelRoomRates.svelte
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/lib/components/Hotels/HotelRoomRates.svelte`

### Task 12.5: Create HotelAmenities.svelte
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/lib/components/Hotels/HotelAmenities.svelte`

### Task 12.6: Implement affiliate link CTA
**Status:** ⬜ NOT STARTED

### Task 12.7: Add SEO meta tags
**Status:** ⬜ NOT STARTED

### Task 12.8: Handle sold out state
**Status:** ⬜ NOT STARTED

### Task 12.10: Add package-only pricing UI policy
**Status:** ⬜ NOT STARTED

### Task 12.11: Create HotelReviews.svelte
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/lib/components/Hotels/HotelReviews.svelte`

**Description:**
Компонент отзывов гостей на странице отеля.

**Acceptance Criteria:**
- Отображает средний рейтинг и количество отзывов
- Список отзывов с автором, датой, рейтингом, текстом
- Пагинация или "показать ещё" для длинных списков
- ETG reviews нельзя индексировать — `data-noindex` или `noindex` meta per section
- Graceful empty state если отзывов нет

### Task 12.12: Create HotelNearby.svelte
**Status:** ⬜ NOT STARTED
**File:** `frontend/src/lib/components/Hotels/HotelNearby.svelte`

**Description:**
Компонент отображения ближайших точек интереса (POI).

**Acceptance Criteria:**
- Группировка по poi_type/poi_subtype (пляжи, аэропорты, достопримечательности)
- Расстояние в читаемом формате (< 1km: метры, >= 1km: км)
- Иконки по типу POI
- Сортировка по расстоянию внутри категории
- Graceful empty state если POI нет

### Task 12.9: E2E test
**Status:** ⬜ NOT STARTED
**File:** `frontend/e2e/hotel-detail.spec.ts`

**Acceptance Criteria:**
- [ ] Проверяется flow: открыть страницу отеля -> увидеть rates -> перейти по affiliate CTA
- [ ] Проверяется sold-out fallback
- [ ] Проверяется package-only policy в UI

---

### Task 12.13: Add unit/component tests for hotel detail components
**Status:** ⬜ NOT STARTED

**Files:**
- `frontend/src/routes/hotels/[slug]/+page.svelte.spec.ts`
- `frontend/src/lib/components/Hotels/HotelRoomRates.svelte.spec.ts`
- `frontend/src/lib/components/Hotels/HotelReviews.svelte.spec.ts`
- `frontend/src/lib/components/Hotels/HotelNearby.svelte.spec.ts`

**Acceptance Criteria:**
- [ ] Проверяется рендеринг rates/reviews/POI с edge cases
- [ ] Проверяется policy: package-only цены и noindex-атрибуты для reviews
- [ ] Проверяется корректность CTA-ссылки в целевых сценариях

---

## Summary

| Task | Status | File(s) |
|------|--------|---------|
| 12.1 | ⬜ | `frontend/src/routes/hotels/[slug]/+page.server.ts` |
| 12.2 | ⬜ | Page wiring |
| 12.3 | ⬜ | `frontend/src/lib/components/Hotels/HotelGallery.svelte` |
| 12.4 | ⬜ | `frontend/src/lib/components/Hotels/HotelRoomRates.svelte` |
| 12.5 | ⬜ | `frontend/src/lib/components/Hotels/HotelAmenities.svelte` |
| 12.6 | ⬜ | Affiliate CTA |
| 12.7 | ⬜ | SEO meta tags |
| 12.8 | ⬜ | Sold out state handling |
| 12.9 | ⬜ | `frontend/e2e/hotel-detail.spec.ts` |
| 12.10 | ⬜ | Package-only pricing UI policy |
| 12.11 | ⬜ | `frontend/src/lib/components/Hotels/HotelReviews.svelte` |
| 12.12 | ⬜ | `frontend/src/lib/components/Hotels/HotelNearby.svelte` |
| 12.13 | ⬜ | `frontend/src/routes/hotels/[slug]/+page.svelte.spec.ts`, `frontend/src/lib/components/Hotels/HotelRoomRates.svelte.spec.ts`, `frontend/src/lib/components/Hotels/HotelReviews.svelte.spec.ts`, `frontend/src/lib/components/Hotels/HotelNearby.svelte.spec.ts` |

**Phase 12 Progress:** 0/13 tasks
