# Feature Landscape

**Domain:** Hotel search portal with affiliate redirect booking model
**Project:** RAMIS — hitickets.ru hotel integration (ETG Affiliate API)
**Researched:** 2026-03-08
**Confidence:** HIGH (based on ETG API docs + Ostrovok affiliate program docs)

---

## Table Stakes — Search (SERP) Page

Features users expect on any hotel search result page. Missing any = product feels broken or untrustworthy.

| Feature | Why Expected | Complexity | ETG Source |
|---------|--------------|------------|------------|
| Destination input (city name) | Entry point to search | Low | `Cities` collection → `etgRegionId` → SERP `region_id` |
| Check-in / check-out date picker | Core search param | Low | `checkin`, `checkout` in SERP request |
| Guests input (adults + children with ages) | Required by API | Medium | `guests[]` — children ages required (0–17) |
| Results list: hotel name, stars, photo | Minimum identification | Low | `Hotels` collection (static dump) |
| Results list: price per night (RUB) | Users compare on price | Low | `show_amount` / `show_currency_code` from SERP |
| Results list: meal type indicator | Major purchase decision factor | Low | `meal_data.value` (e.g., "Breakfast included") |
| Results list: cancellation policy indicator | Booking confidence | Low | `payment_options.payment_types[].cancellation_penalties.free_cancellation_before` |
| Sort by price (low → high) | Universal expectation | Low | Client-side sort on `show_amount` |
| Loading / skeleton state | API can take up to 100s | Medium | ETG SERP `timeout` param; use progressive loading |
| "No results" state | Graceful degradation | Low | Handle `total_hotels: 0` |
| Number of results shown | User context | Low | `total_hotels` from SERP response |

**Critical note from ETG docs:** SERP rates are for **display only**. Do NOT allow users to select/confirm a rate from the SERP. The hotel page endpoint (`/hotel/page/`) must be called before showing bookable rates. Show SERP prices as "from RUB X/night" indicators only.

---

## Table Stakes — Hotel Detail Page

| Feature | Why Expected | Complexity | ETG Source |
|---------|--------------|------------|------------|
| Hotel name, stars, address | Basic identification | Low | `Hotels` collection (static) |
| Photo gallery (categorized) | Primary purchase signal | Medium | `images_ext[]` with `{size}` placeholder URLs (use `1024x768` for detail) |
| Amenities list (grouped) | Purchase decision | Low | `amenity_groups[]` from static dump |
| Check-in / check-out times | Practical need | Low | `check_in_time`, `check_out_time` from static dump |
| Room list with current prices | Core function | High | Live rates from `POST /hotel/page/` (`book_hash` valid 24h) |
| Room type description | Helps user choose | Low | `room_name`, `room_data_trans` from hotelpage |
| Meal type per room | Major decision factor | Low | `meal_data` per rate |
| Cancellation policy per room | Legal + trust | Medium | `cancellation_penalties.free_cancellation_before`; show human-readable date |
| Payment type (pay now vs pay at hotel) | Financial planning | Low | `payment_options.payment_types[].type` (`now` vs `hotel`) |
| **CTA: "Book on Ostrovok" button** | Revenue mechanism | Medium | Affiliate redirect link with `marker` param |
| Affiliate link pre-fills dates + guests | UX continuity | Medium | Ostrovok deep-link with `checkin`, `checkout`, `adults`, `children`, `marker` |
| Metapolicies (parking, pets, internet) | Common questions | Low | `metapolicy_struct` from static dump |

**Affiliate link format** (HIGH confidence — from Ostrovok partner docs):
```
https://ostrovok.ru/hotel/{hotel-slug}/?
  checkin={YYYY-MM-DD}
  &checkout={YYYY-MM-DD}
  &guests={adults}
  &children={age1},{age2}
  &marker={PARTNER_MARKER_ID}
```
The `marker` (partner tracking ID) is the critical parameter for affiliate attribution. Cookie tracking window: 30 days. Confirm exact slug format with ETG/Ostrovok account manager — hotel `hid` may or may not map directly to slug without a lookup.

**Alternative affiliate approach:** Use WorldOTA (English) or Ostrovok (Russian) depending on user locale. For hitickets.ru (Russian), `ostrovok.ru` is correct.

---

## Table Stakes — Search Form (Shared State)

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Persist search params in URL | Shareable links, back button | Low | Next.js searchParams |
| Room count (multi-room) | Business travel | Medium | ETG supports up to 9 rooms; v1 can cap at 3 |
| City autocomplete (from existing Cities collection) | UX polish | Low | Query `Cities` collection — no ETG autocomplete API needed in v1 |

---

## Differentiators

Features that make hitickets.ru worth visiting instead of going directly to Ostrovok.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Russian-language UI throughout | Native UX for Russian users; Ostrovok UI is functional but dense | Low | Payload page globals (`HotelsPage`, etc.) for CMS-managed copy |
| RUB pricing as default | No currency confusion; Ostrovok shows RUB but hitickets confirms pricing before redirect | Low | `currency: "RUB"` in ETG request |
| Flights + hotels in one portal | Cross-sell: book flight first, then hotels in same session | Low | Navigation/UI linkage — no API work needed |
| Cleaner, faster search UX | Ostrovok's SERP is ad-heavy and cluttered; hitickets can be minimal | Low | Design decision, no extra dev |
| Filtered results by free cancellation | Users trust portals that surface free cancellation clearly | Low | Client-side filter on `free_cancellation_before` |
| Breakfast included filter | High-demand filter, prominent placement | Low | Client-side filter on `meal_data.has_breakfast` |

---

## Anti-Features (Do Not Build in v1)

Features that seem valuable but add complexity without v1 payoff.

| Anti-Feature | Why Avoid in v1 | What to Do Instead |
|--------------|-----------------|-------------------|
| Map view (hotel pins on map) | Requires tile provider integration (Yandex Maps or MapBox), significant front-end work | Static lat/lng stored in `Hotels` collection — enable map in v2 |
| User reviews | ETG reviews dump is a separate large dataset; review UI is complex | Link to Ostrovok hotel page where reviews are shown natively |
| Points of Interest (POI) data | Separate ETG dump, not needed for core search/book flow | v2 |
| Real-time ETG suggest/autocomplete | ETG has an autocomplete endpoint but existing `Cities` collection covers search; adds API dependency | Use `Cities` collection typeahead in v1 |
| Price calendar (cheapest dates grid) | Requires many parallel SERP calls per date variation; expensive and slow | v2 |
| Price comparison across multiple OTAs | Requires additional API providers; scope explosion | Single provider (ETG) for v1 |
| Wishlists / saved hotels | Requires user auth system; hitickets may not have hotel-aware auth yet | v2 |
| Multi-currency selector | Adds UX complexity; RUB is correct for Russian audience | Hardcode RUB in v1 |
| "Pay at hotel" vs "Pay now" filter (UI toggle) | Data exists in API but adds filter complexity for marginal gain | Show it as a label per room, not a filter |
| Hotel comparison table (side-by-side) | Complex UI, low v1 priority | v2 |
| Loyalty program integration | Out of scope for affiliate model | Not applicable |

---

## API Parameters — v1 Required vs Optional

### SERP Request (`POST /api/b2b/v3/search/serp/region/`)

| Parameter | v1 Status | Value/Strategy |
|-----------|-----------|----------------|
| `checkin` | Required | From user input (`YYYY-MM-DD`) |
| `checkout` | Required | From user input (`YYYY-MM-DD`) |
| `region_id` | Required | From `Cities.etgRegionId` lookup |
| `residency` | Required | Hardcode `"ru"` for v1 |
| `guests` | Required | From user input; children require ages |
| `currency` | Recommended | `"RUB"` |
| `language` | Recommended | `"ru"` |
| `hotels_limit` | Optional | Start with `25`; paginate in v2 |
| `timeout` | Optional | `30` (seconds) — balance speed vs completeness |
| `filter.star_rating` | Optional | Expose as UI filter in v1 |
| `filter.meal_type` | Optional | Expose as UI filter in v1 |
| `filter.price_from/to` | Optional | Expose as UI price range filter in v1 |

### Hotelpage Request (`POST /api/b2b/v3/hotel/page/`)

| Parameter | v1 Status | Value/Strategy |
|-----------|-----------|----------------|
| `hid` | Required | From SERP result or URL param |
| `checkin` / `checkout` | Required | Passed through from search |
| `residency` | Required | Hardcode `"ru"` |
| `guests` | Required | Same as search |
| `currency` | Recommended | `"RUB"` |
| `language` | Recommended | `"ru"` |

---

## Residency & Currency Decisions

| Decision | Value | Rationale | Confidence |
|----------|-------|-----------|------------|
| `residency` | `"ru"` | Russian audience; affects pricing and availability. Required by ETG API. | HIGH |
| `currency` | `"RUB"` | Matches user expectations on hitickets.ru; avoids currency confusion | HIGH |
| Multi-currency | Deferred to v2 | Adds complexity; RUB correct for v1 audience | HIGH |

**Important:** `residency` is NOT the same as the user's location — it controls which hotels/rates are available to residents of that country. Some hotels have `any_residency: true` (available to all) vs residency-restricted rates. Hardcoding `"ru"` is correct for v1.

---

## Feature Dependencies

```
Cities collection (etgRegionId) → SERP API call → SERP results page
Hotels collection (static data)  → SERP results page (enrich hid with name/stars/photo)
SERP results page → Hotel detail page (hid in URL)
Hotel detail page → ETG hotelpage API (live rates)
Hotel detail page → Affiliate redirect link (book_hash NOT needed for affiliate model)
Affiliate redirect → Ostrovok booking page (external)
```

**Key dependency:** `Cities.etgRegionId` must be populated (via ETG regions dump) before hotel search works. This is a prerequisite for all search functionality.

---

## v1 vs v2 Feature Split

### v1 — Core Search + Detail + Redirect Flow

**Goal:** User can search hotels by city, view results, see hotel details with live rates, and click through to Ostrovok to book.

**Includes:**
- Hotel SERP (search by city + dates + guests)
- Filters: star rating, meal type, price range, free cancellation (client-side), breakfast included (client-side)
- Sort: price low→high, price high→low
- Hotel detail page with live rates
- Photo gallery, amenities, metapolicies (from static dump)
- Affiliate redirect CTA with pre-filled params and `marker`
- RUB pricing, Russian UI, `residency: "ru"`
- City autocomplete from existing `Cities` collection

**Excludes:** everything in Anti-Features table above.

### v2 — Enhanced Discovery

**Goal:** Increase conversion and repeat visits.

**Includes:**
- Map view with hotel pins
- User reviews (ETG reviews dump)
- Points of interest / neighborhood info
- Price calendar (cheapest dates)
- Hotel wishlist / save for later
- Real-time ETG autocomplete (for broader destination search beyond Cities collection)
- Multi-currency support
- Hotel comparison table

---

## Sources

- ETG API Docs: `https://docs.emergingtravel.com/` (HIGH confidence — official docs, current)
- ETG SERP endpoint schema: `https://docs.emergingtravel.com/docs/search-by-region` (HIGH)
- ETG Hotelpage endpoint schema: `https://docs.emergingtravel.com/docs/retrieve-hotelpage` (HIGH)
- ETG Hotel static dump: `https://docs.emergingtravel.com/docs/hotels` (HIGH)
- ETG Integration guide: `https://docs.emergingtravel.com/docs/integration-guide` (HIGH)
- Ostrovok affiliate program: `https://www.ratehawk.com/affiliate/` (MEDIUM — marketing page, affiliate link format needs confirmation with account manager)
- `PROJECT.md`: architecture decisions and constraints (HIGH — project source of truth)
