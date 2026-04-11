# Phase 10: Frontend Hotel Service

**Status:** NOT STARTED
**Estimated:** 1 day
**Depends on:** Phase 8, Phase 9, Phase 9.5

---

## Goal

Frontend has API client, stores, and types for hotel data. Types aligned with expanded backend API responses.

---

## Context

Phase 9.5 expands backend API responses to include all data frontend needs. This phase creates the frontend service layer to consume that data.

**Key decisions:**
- Search cards show "from X₽" without room details (ETG SERP limitation)
- Room details (type, bed, meal, cancellation) shown only on hotel detail page
- Frontend types must include ETG-specific fields: `isPackage`, `bookHash`, `residency`

---

## Requirements

| ID | Description |
|----|-------------|
| FRONT-01 | API client and stores |
| TYPE-01 | TypeScript types synced from CMS and extended for UI |
| TEST-01 | Frontend service unit/component/e2e regression coverage |

---

## Success Criteria

1. `HotelApiClient` class with `search()` and `getPage()` methods
2. `hotelSearchStore` Svelte 5 runes store for search state
3. `hotelPageStore` Svelte 5 runes store for hotel detail
4. TypeScript types synced from CMS via `pnpm sync-cms-types`
5. Frontend types include:
   - `residency` in request types
   - `isPackage` and `bookHash` in response models
   - `images: string[]` (array, not single photo)
   - `amenities: string[]` for filtering
   - Full review and POI types for detail page
6. UI-safe price model (support package-only visibility: hide price when `isPackage=true`)
7. Unit tests validate client/store behavior for loading, errors, retries
8. Regression policy enforced: API contract adaptations require updating practical tests

---

## Deliverables

| File | Description |
|------|-------------|
| `frontend/src/lib/services/hotel-api.ts` | API client |
| `frontend/src/lib/stores/hotel-search.svelte.ts` | Search store (Svelte 5 runes) |
| `frontend/src/lib/stores/hotel-page.svelte.ts` | Page store (Svelte 5 runes) |
| `frontend/src/lib/types/hotels.ts` | Shared types |
| `frontend/src/lib/services/hotel-api.spec.ts` | API client tests |
| `frontend/src/lib/stores/hotel-search.svelte.spec.ts` | Search store tests |
| `frontend/src/lib/stores/hotel-page.svelte.spec.ts` | Page store tests |

---

## Type Definitions

### Request Types

```typescript
interface HotelSearchRequest {
  cityCode: string;
  checkin: string;           // 'YYYY-MM-DD'
  checkout: string;          // 'YYYY-MM-DD'
  guests: GuestRoom[];
  residency?: string;        // ISO 3166-1 alpha-2, default 'ru'
  currency?: string;         // ISO 4217, default 'RUB'
  locale?: string;           // 'ru' | 'en'
  amenities?: string[];      // filter by amenities
}

interface GuestRoom {
  adults: number;            // 1-6
  children?: number[];       // ages 0-17, max 4
}

interface HotelPageRequest {
  checkin: string;
  checkout: string;
  adults: number;
  children?: number[];
  residency?: string;
  currency?: string;
  locale?: string;
}
```

### Response Types (aligned with Phase 9.5 backend)

```typescript
interface HotelSearchResponse {
  success: true;
  meta: SearchMeta;
  data: {
    hotels: HotelSearchCard[];
    currency: string;
  };
}

interface HotelSearchCard {
  hid: number;
  hotel: HotelStatic | null;
  rate: HotelRate;
  reviews: ReviewSummary;
  pois: PoiItem[];
}

interface HotelStatic {
  hid: number;
  name: string | null;
  starRating: number | null;
  primaryPhoto: string | null;
  images: string[];              // all photos for carousel
  address: string | null;
  kind: string | null;
  latitude: number | null;
  longitude: number | null;
  amenities: string[];           // for display and filtering
}

interface HotelRate {
  price: number | null;          // null if isPackage=true
  currency: string | null;       // null if isPackage=true
  matchHash: string | null;
  bookHash: string | null;
  isPackage: boolean;            // if true, cannot show price
}

interface ReviewSummary {
  averageRating: number | null;
  reviewCount: number | null;
}

interface PoiItem {
  name: string;
  type: string;
  distance: number;              // meters
}
```

### Hotel Page Response Types

```typescript
interface HotelPageResponse {
  success: true;
  meta: PageMeta;
  data: HotelPageData;
}

interface HotelPageData {
  hid: string;
  name: string | null;
  starRating: number | null;
  images: string[];
  address: string | null;
  kind: string | null;
  description: DescriptionSection[];
  amenities: string[];
  checkInTime: string | null;
  checkOutTime: string | null;
  latitude: number | null;
  longitude: number | null;
  soldOut: boolean;
  rates: RoomRate[];
  affiliateUrl: string;
  bookHash: string | null;
  reviews: HotelReview[];
  pois: PoiItem[];
  roomGroups: RoomGroupInfo[];
}

interface RoomRate {
  roomName: string;
  boardType: string;             // 'ro'|'bb'|'hb'|'fb'|'ai'
  price: number;
  currency: string;
  taxesIncluded: boolean;
  cancellationPolicy: 'refundable' | 'non-refundable';
  freeCancellationBefore: string | null;
  matchHash: string;
  bookHash: string;
  isPackage: boolean;
}

interface DescriptionSection {
  title: string;
  paragraphs: string[];
}

interface HotelReview {
  author: string | null;
  date: string | null;
  rating: number | null;
  text: string;
}

interface RoomGroupInfo {
  id: number;
  name: string;
  images: string[];
  amenities: string[];
}
```

---

## Store State Types

```typescript
type StoreStatus = 'idle' | 'loading' | 'success' | 'error';

interface HotelSearchState {
  status: StoreStatus;
  params: HotelSearchRequest | null;
  results: HotelSearchCard[];
  total: number;
  currency: string;
  error: string | null;
}

interface HotelPageState {
  status: StoreStatus;
  hid: string | null;
  data: HotelPageData | null;
  error: string | null;
}
```

---

## Execution Workflow (Mandatory)

- Base branch for this phase: `development`.
- Create a dedicated branch from `development`: `phase-10-frontend-service`.
- Switch to that branch and do all phase work there.
- After completing the full phase, make a phase commit.
- Merge the phase branch back into `development`.

```bash
git checkout development
git pull
git checkout -b phase-10-frontend-service
# phase work
git add <files>
git commit -m "phase 10: frontend hotel service"
git checkout development
git merge --no-ff phase-10-frontend-service
```

---

## Related

- [Tasks: Phase 10](./phase-10-tasks.md)
- [Phase 9.5: Backend API Enrichment](./phase-09.5-backend-enrichment.md)
