# ETG Affiliate Link Specification

**Source:** ETG account manager (key 16463), confirmed 2026-03-08  
**Applies to:** Phase 8 (Hotel Page API Route), Phase 9–10 (Frontend)

---

## Integration Model

**This project uses the affiliate link model — NOT the booking API.**

- We implement: hotel database + search API methods + affiliate link generation
- We do NOT implement: booking flow, payment processing, order management
- Booking happens entirely in Ostrovok's interface after the user clicks our affiliate link
- This means Phases 1–7 are backend data/search; Phase 8 generates the link; Phases 9–10 render the UI with that link

---

## Sandbox Test Hotels

Use these hotel IDs for **all development and integration testing** — never use real hotel IDs in sandbox:

| ID | Purpose |
|----|---------|
| `test_hotel` | Full feature set — includes all tax types, board types (RO/BB/HB/FB/AI), and all cancellation policy variants (refundable + non-refundable) |
| `test_hotel_do_not_book` | Same features but name signals: do not accidentally confirm bookings here |

**Cancellation policy reading:**
```json
{ "free_cancellation_before": "2025-04-08T19:59:00" }  // refundable — use these in tests
{ "free_cancellation_before": null }                    // non-refundable
```

Always prefer refundable rates (`free_cancellation_before != null`) in test bookings.

---

## Affiliate Link Formats

### SERP Link (Search Results Page)

```
https://www.ostrovok.ru/hotels/?q={region_id}&cur={currency}&dates={checkin}-{checkout}&guests={guests}&lang={lang}&partner_slug={partner_slug}&utm_medium=partners&utm_source={partner_slug}&partner_extra={partner_extra}
```

**Dateless base link (no search parameters):**
```
https://www.ostrovok.ru/hotels/?q={region_id}
```

### Hotel Page (HP) Link

```
https://www.ostrovok.ru/rooms/{hotel_id}/?cur={currency}&dates={checkin}-{checkout}&guests={guests}&lang={lang}&partner_slug={partner_slug}&utm_medium=partners&utm_source={partner_slug}&partner_extra={partner_extra}
```

**Dateless base link:**
```
https://www.ostrovok.ru/rooms/{hotel_id}/
```

---

## Parameter Reference

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `q` / `hotel_id` | Integer / String | Yes | ETG region_id (SERP) or ETG hotel_id (HP). `hotel_id` is a string (e.g. `test_hotel`, `12345abc`) |
| `cur` | String | No | ISO 4217 currency code (e.g. `USD`, `RUB`, `EUR`) |
| `dates` | String | No | `DD.MM.YYYY-DD.MM.YYYY` format — checkin dash checkout |
| `guests` | String | No | Guest encoding (see below) |
| `lang` | String | No | UI language. Valid values: `ar bg cs de el en es fr hu it pl pt pt_PT ro ru sq sr tr zh_CN` |
| `partner_slug` | String | **Yes** | Your affiliate contract ID from ETG ЛК (key 16463). Use the same value for `utm_source`. |
| `utm_medium` | String | **Yes** | Always `partners` — do not change |
| `utm_source` | String | **Yes** | Same value as `partner_slug` |
| `partner_extra` | String | No | Optional attribution string. Visible in ETG dashboard per booking; use for tracking (e.g. page type, campaign, city code) |

---

## Guests Parameter Encoding

The `guests` string encodes rooms, adults, and children ages.

| Scenario | `guests` value |
|----------|---------------|
| 1 room, 2 adults, no children | `2` |
| 2 rooms, 2 adults each, no children | `2-2` |
| 1 room, 2 adults, 1 child age 9 | `2and9` |
| 1 room, 2 adults, 2 children ages 9 and 12 | `2and9.12` |
| 2 rooms: (2 adults + children 9, 12) and (2 adults) | `2and9.12-2` |

**Rules:**
- Rooms separated by `-`
- Adults count always first in each room segment
- Children ages after `and`, dot-separated
- No spaces anywhere in the string

**TypeScript encoding logic (implement in Phase 8):**
```typescript
// room = { adults: number, childAges: number[] }
function encodeGuests(rooms: { adults: number; childAges: number[] }[]): string {
  return rooms.map(room => {
    const base = String(room.adults);
    return room.childAges.length > 0
      ? `${base}and${room.childAges.join('.')}`
      : base;
  }).join('-');
}
```

---

## Example Links

**SERP — Moscow, 2 adults, 16–21 March 2026, USD, Russian:**
```
https://www.ostrovok.ru/hotels/?q=2395&cur=USD&dates=16.03.2026-21.03.2026&guests=2&lang=ru&partner_slug=YOUR_SLUG&utm_medium=partners&utm_source=YOUR_SLUG&partner_extra=serp_msk
```

**Hotel Page — test hotel, 2 adults + child 9, 16–21 March 2026:**
```
https://www.ostrovok.ru/rooms/test_hotel/?cur=USD&dates=16.03.2026-21.03.2026&guests=2and9&lang=ru&partner_slug=YOUR_SLUG&utm_medium=partners&utm_source=YOUR_SLUG&partner_extra=hp_test
```

---

## Implementation Notes for Phase 8

- `partner_slug` comes from `ETG_MARKER` env var (`etgConfig.marker`)
- `utm_source` = same as `partner_slug` — set both from `ETG_MARKER`
- `utm_medium` is always the literal string `"partners"` — hardcode it
- `partner_extra` should encode enough context to identify the traffic source in ETG dashboard (e.g. `"hp_{cityCode}"` or `"serp_{hid}"`)
- Date format is `DD.MM.YYYY` (NOT ISO 8601) — don't use `toISOString()`
- `hotel_id` in the HP URL is the ETG string ID (e.g. `test_hotel`, not a numeric ID)
- Always test HP links with `test_hotel` before using real hotel IDs

---

## What We Are NOT Building

Per ETG account manager confirmation:
- No booking API integration (`/api/b2b/v3/order/booking/*`)
- No payment flow
- No order management
- No test booking certification (certification process only applies to full booking integrations)

The affiliate model routes all of that to Ostrovok's own UI.
