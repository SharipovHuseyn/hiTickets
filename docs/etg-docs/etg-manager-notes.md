# ETG Manager Notes

**Received:** 2026-04-11

---

## Credentials

- **API Key:** `43f9684e-1159-4b6e-aa17-864f2e31015b`
- **Key ID:** `16463`
- **Key Type:** Test (Sandbox)
- **Available in:** Ostrovok B2B dashboard (key 16463)

---

## Integration Model: Affiliate Links (No Booking Implementation Required)

The manager confirmed: **booking process does not need to be implemented** when using affiliate links.

Required integrations:
1. ETG hotel database (static dump)
2. Search methods (search by region, hotel IDs, geo)
3. Affiliate link generation logic

Booking is handled entirely on Ostrovok's interface.

---

## Affiliate Link Structure

### SERP (Search Results Page)

Base URL (no dates):
```
https://www.ostrovok.ru/hotels/?q={region_id}
```

Full example:
```
https://www.ostrovok.ru/hotels/?q=2395&cur=USD&dates=16.03.2026-21.03.2026&guests=1&lang=ru&partner_slug=123.affiliate.123&utm_medium=partners&utm_source=123.affiliate.123&partner_extra=test
```

### Hotel Page (HP)

Base URL (no dates):
```
https://www.ostrovok.ru/rooms/{hotel_id}/
```

Full example:
```
https://www.ostrovok.ru/rooms/test_hotel/?cur=USD&dates=16.03.2026-21.03.2026&guests=1&lang=ru&partner_slug=123.affiliate.123&utm_medium=partners&utm_source=123.affiliate.123&partner_extra=test
```

---

## URL Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `region_id` | Integer | ETG region ID (from regions dump or autocomplete API) |
| `hotel_id` | String | ETG hotel ID on Ostrovok side |
| `cur` | String | Currency (ISO 3166-1 alpha-2, e.g. `USD`, `EUR`, `RUB`) |
| `dates` | String | Format: `DD.MM.YYYY-DD.MM.YYYY` (checkin-checkout) |
| `guests` | String | Guest/room configuration (see format below) |
| `lang` | String | Language: `ar`, `bg`, `cs`, `de`, `el`, `en`, `es`, `fr`, `hu`, `it`, `pl`, `pt`, `pt_PT`, `ro`, `ru`, `sq`, `sr`, `tr`, `zh_CN` |
| `partner_slug` | String | **Our contract identifier** (use ours, not the example) |
| `utm_medium` | String | Always `partners` |
| `utm_source` | String | **Our contract identifier** (same as partner_slug) |
| `partner_extra` | String | Custom attribution shown in B2B dashboard, filterable |

### Guests Format Examples

| Scenario | Value |
|----------|-------|
| 2 adults, 1 room | `guests=2` |
| 4 adults, 2 rooms (2+2) | `guests=2-2` |
| 2 adults + 1 child age 9 | `guests=2and9` |
| 2 adults + 2 children ages 9 & 12 | `guests=2and9.12` |
| 4 adults + 2 children in 2 rooms: (2 adults + children) + (2 adults) | `guests=2and9.12-2` |

---

## Certification Requirements

The manager requires the following before going live:

### a. Two Test Bookings (sandbox)

Use test hotels: `test_hotel` and `test_hotel_do_not_book`

1. `residency: cz`, 2 adults (if multi-room: book 2 rooms)
2. `residency: de`, 2 adults + 1 child age 7

Provide logs for both.

### b. Business Process Diagram

Either:
- Schema/diagram with ETG API methods per stage
- OR detailed text description: "your stage → ETG API method"

### c. System Access or Screencast

- Test access to the system, OR
- Detailed video screencast of the booking flow

### d. Refundable Rates

Always use refundable rates during testing.
- Refundable: `"free_cancellation_before": "2025-04-08T19:59:00"`
- Non-refundable: `"free_cancellation_before": null`

For `payment_type: "now"` — use a real card, notify manager in advance (additional config needed on their side).

---

## Test Hotels

- `test_hotel` — full functionality, all taxes/meal types/cancellation options
- `test_hotel_do_not_book` — same as above, for display/UI testing only

---

## Notes

- Since we use **affiliate links**, we don't implement booking API
- Certification process is supervised by this manager
- Documentation: https://docs.emergingtravel.com/
