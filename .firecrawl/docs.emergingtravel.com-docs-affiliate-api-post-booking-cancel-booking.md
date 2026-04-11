[ETG API V3](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/)

[Affiliate API](https://docs.emergingtravel.com/docs/affiliate-api/)

[Post booking](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/)

Cancel booking

# Cancel booking

[#affiliate](https://docs.emergingtravel.com/tags/affiliate)

Sandbox Production

```
https://api-sandbox.worldota.net/api/b2b/v3/hotel/order/cancel/
```

```
https://api.worldota.net/api/b2b/v3/hotel/order/cancel/
```

ℹ️

**This call is required** for the bookings made for the [test hotel](https://docs.emergingtravel.com/docs/fundamentals/authorization/#sandbox-environment "").

The call allows to cancel only successfully confirmed orders.

⚠️

When canceling a non-refundable booking, penalties will be real.

## Sandbox limitations [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/\#limitations)

- Making the call is not required.
- When canceling a non-refundable booking, penalties are not actually applied.
- For any object containing the `currency_code` field, its value is always set to `EUR`.

## Request example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/\#request-example)

Sandbox Production

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api-sandbox.worldota.net/api/b2b/v3/hotel/order/cancel/' \
--header 'Content-Type: application/json' \
--data '{
  "partner_order_id": "0b370500-5321-4046-92c5-5982f1a64fc6"
}'
```

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api.worldota.net/api/b2b/v3/hotel/order/cancel/' \
--header 'Content-Type: application/json' \
--data '{
  "partner_order_id": "0b370500-5321-4046-92c5-5982f1a64fc6"
}'
```

## Request body [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/\#request-body)

Expand this\|
Collapse this

partner\_order\_idStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/#partner_order_id)

The external booking ID in the [UUID](https://en.wikipedia.org/wiki/Universally_unique_identifier "") format.

The ID remains the same if you cancel a booking that:

- Is successful.
- Is failed.
- Has the fail status response from the [Check booking process](https://docs.emergingtravel.com/docs/affiliate-api/booking/check-booking-process/ "") call.

Use this field value for the rest of the booking calls.

ℹ️

- The value should be unique for the order within the same contact.
- The minimum length is `3` character.
- The maximum length is `256` characters.

## Response [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/\#response)

Expand this\|
Collapse this

amount\_payableObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/#amount_payable)

The cancellation fee amount.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/#amount)

The cancellation fee amount.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/#currency_code)

The amount currency code in the [ISO 4217](https://en.wikipedia.org/wiki/ISO_4217 "") format.

ℹ️

- The length is `3` characters.
- The possible values:
  - `AED`.
  - `AFN`.
  - `ALL`.
  - `AMD`.
  - `ANG`.
  - `AOA`.
  - `ARS`.
  - `AUD`.
  - `AWG`.
  - `AZN`.
  - `BAM`.
  - `BBD`.
  - `BDT`.
  - `BGN`.
  - `BHD`.
  - `BIF`.
  - `BMD`.
  - `BND`.
  - `BOB`.
  - `BOV`.
  - `BRL`.
  - `BSD`.
  - `BTN`.
  - `BWP`.
  - `BYR`.
  - `BYN`.
  - `BZD`.
  - `CAD`.
  - `CDF`.
  - `CHE`.
  - `CHF`.
  - `CHW`.
  - `CLF`.
  - `CLP`.
  - `CNY`.
  - `COP`.
  - `COU`.
  - `CRC`.
  - `CUC`.
  - `CUP`.
  - `CVE`.
  - `CZK`.
  - `DJF`.
  - `DKK`.
  - `DOP`.
  - `DZD`.
  - `EGP`.
  - `ERN`.
  - `ETB`.
  - `EUR`.
  - `FJD`.
  - `FKP`.
  - `GBP`.
  - `GEL`.
  - `GHS`.
  - `GIP`.
  - `GMD`.
  - `GNF`.
  - `GTQ`.
  - `GYD`.
  - `HKD`.
  - `HNL`.
  - `HRK`.
  - `HTG`.
  - `HUF`.
  - `IDR`.
  - `ILS`.
  - `INR`.
  - `IQD`.
  - `IRR`.
  - `ISK`.
  - `JMD`.
  - `JOD`.
  - `JPY`.
  - `KES`.
  - `KGS`.
  - `KHR`.
  - `KMF`.
  - `KPW`.
  - `KRW`.
  - `KWD`.
  - `KYD`.
  - `KZT`.
  - `LAK`.
  - `LBP`.
  - `LKR`.
  - `LRD`.
  - `LSL`.
  - `LTL`.
  - `LVL`.
  - `LYD`.
  - `MAD`.
  - `MDL`.
  - `MGA`.
  - `MKD`.
  - `MMK`.
  - `MNT`.
  - `MOP`.
  - `MRO`.
  - `MUR`.
  - `MVR`.
  - `MWK`.
  - `MXN`.
  - `MXV`.
  - `MYR`.
  - `MZN`.
  - `NAD`.
  - `NGN`.
  - `NIO`.
  - `NOK`.
  - `NPR`.
  - `NZD`.
  - `OMR`.
  - `PAB`.
  - `PEN`.
  - `PGK`.
  - `PHP`.
  - `PKR`.
  - `PLN`.
  - `PYG`.
  - `QAR`.
  - `RON`.
  - `RSD`.
  - `RUB`.
  - `RWF`.
  - `SAR`.
  - `SBD`.
  - `SCR`.
  - `SDG`.
  - `SEK`.
  - `SGD`.
  - `SHP`.
  - `SLL`.
  - `SOS`.
  - `SRD`.
  - `SSP`.
  - `STD`.
  - `SVC`.
  - `SYP`.
  - `SZL`.
  - `THB`.
  - `TJS`.
  - `TMT`.
  - `TND`.
  - `TOP`.
  - `TRY`.
  - `TTD`.
  - `TWD`.
  - `TZS`.
  - `UAH`.
  - `UGX`.
  - `USD`.
  - `USN`.
  - `USS`.
  - `UYI`.
  - `UYU`.
  - `UZS`.
  - `VEF`.
  - `VND`.
  - `VUV`.
  - `WST`.
  - `XAF`.
  - `XAG`.
  - `XAU`.
  - `XBA`.
  - `XBB`.
  - `XBC`.
  - `XBD`.
  - `XCD`.
  - `XDR`.
  - `XFU`.
  - `XOF`.
  - `XPD`.
  - `XPF`.
  - `XPT`.
  - `XSU`.
  - `XTS`.
  - `XUA`.
  - `YER`.
  - `ZAR`.
  - `ZMW`.
  - `ZWL`.

amount\_infoObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/#amount_info)

The cancellation information.

Has the `null` value if the commission type has the `net` or `gross` value.

Has the object value if you:

- Have a net commission model.
- Have indicated a non-zero commission in your account.

amount\_commissionString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/#amount_commission)

The commission amount.

amount\_grossString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/#amount_gross)

The gross price.

amount\_netString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/#amount_net)

The net price.

amount\_refundedObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/#amount_refunded)

The cancellation refunded amount.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/#amount)

The cancellation refunded amount.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/#currency_code)

The amount currency code in the [ISO 4217](https://en.wikipedia.org/wiki/ISO_4217 "") format.

ℹ️

- The length is `3` characters.
- The possible values:
  - `AED`.
  - `AFN`.
  - `ALL`.
  - `AMD`.
  - `ANG`.
  - `AOA`.
  - `ARS`.
  - `AUD`.
  - `AWG`.
  - `AZN`.
  - `BAM`.
  - `BBD`.
  - `BDT`.
  - `BGN`.
  - `BHD`.
  - `BIF`.
  - `BMD`.
  - `BND`.
  - `BOB`.
  - `BOV`.
  - `BRL`.
  - `BSD`.
  - `BTN`.
  - `BWP`.
  - `BYR`.
  - `BYN`.
  - `BZD`.
  - `CAD`.
  - `CDF`.
  - `CHE`.
  - `CHF`.
  - `CHW`.
  - `CLF`.
  - `CLP`.
  - `CNY`.
  - `COP`.
  - `COU`.
  - `CRC`.
  - `CUC`.
  - `CUP`.
  - `CVE`.
  - `CZK`.
  - `DJF`.
  - `DKK`.
  - `DOP`.
  - `DZD`.
  - `EGP`.
  - `ERN`.
  - `ETB`.
  - `EUR`.
  - `FJD`.
  - `FKP`.
  - `GBP`.
  - `GEL`.
  - `GHS`.
  - `GIP`.
  - `GMD`.
  - `GNF`.
  - `GTQ`.
  - `GYD`.
  - `HKD`.
  - `HNL`.
  - `HRK`.
  - `HTG`.
  - `HUF`.
  - `IDR`.
  - `ILS`.
  - `INR`.
  - `IQD`.
  - `IRR`.
  - `ISK`.
  - `JMD`.
  - `JOD`.
  - `JPY`.
  - `KES`.
  - `KGS`.
  - `KHR`.
  - `KMF`.
  - `KPW`.
  - `KRW`.
  - `KWD`.
  - `KYD`.
  - `KZT`.
  - `LAK`.
  - `LBP`.
  - `LKR`.
  - `LRD`.
  - `LSL`.
  - `LTL`.
  - `LVL`.
  - `LYD`.
  - `MAD`.
  - `MDL`.
  - `MGA`.
  - `MKD`.
  - `MMK`.
  - `MNT`.
  - `MOP`.
  - `MRO`.
  - `MUR`.
  - `MVR`.
  - `MWK`.
  - `MXN`.
  - `MXV`.
  - `MYR`.
  - `MZN`.
  - `NAD`.
  - `NGN`.
  - `NIO`.
  - `NOK`.
  - `NPR`.
  - `NZD`.
  - `OMR`.
  - `PAB`.
  - `PEN`.
  - `PGK`.
  - `PHP`.
  - `PKR`.
  - `PLN`.
  - `PYG`.
  - `QAR`.
  - `RON`.
  - `RSD`.
  - `RUB`.
  - `RWF`.
  - `SAR`.
  - `SBD`.
  - `SCR`.
  - `SDG`.
  - `SEK`.
  - `SGD`.
  - `SHP`.
  - `SLL`.
  - `SOS`.
  - `SRD`.
  - `SSP`.
  - `STD`.
  - `SVC`.
  - `SYP`.
  - `SZL`.
  - `THB`.
  - `TJS`.
  - `TMT`.
  - `TND`.
  - `TOP`.
  - `TRY`.
  - `TTD`.
  - `TWD`.
  - `TZS`.
  - `UAH`.
  - `UGX`.
  - `USD`.
  - `USN`.
  - `USS`.
  - `UYI`.
  - `UYU`.
  - `UZS`.
  - `VEF`.
  - `VND`.
  - `VUV`.
  - `WST`.
  - `XAF`.
  - `XAG`.
  - `XAU`.
  - `XBA`.
  - `XBB`.
  - `XBC`.
  - `XBD`.
  - `XCD`.
  - `XDR`.
  - `XFU`.
  - `XOF`.
  - `XPD`.
  - `XPF`.
  - `XPT`.
  - `XSU`.
  - `XTS`.
  - `XUA`.
  - `YER`.
  - `ZAR`.
  - `ZMW`.
  - `ZWL`.

amount\_infoObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/#amount_info)

The cancellation information.

Has the `null` value if the commission type has the `net` or `gross` value.

Has the object value if you:

- Have a net commission model.
- Have indicated a non-zero commission in your account.

amount\_commissionString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/#amount_commission)

The commission amount.

amount\_grossString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/#amount_gross)

The gross price.

amount\_netString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/#amount_net)

The net price.

amount\_sellObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/#amount_sell)

The booking amount.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/#amount)

The booking amount.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/#currency_code)

The amount currency code in the [ISO 4217](https://en.wikipedia.org/wiki/ISO_4217 "") format.

ℹ️

- The length is `3` characters.
- The possible values:
  - `AED`.
  - `AFN`.
  - `ALL`.
  - `AMD`.
  - `ANG`.
  - `AOA`.
  - `ARS`.
  - `AUD`.
  - `AWG`.
  - `AZN`.
  - `BAM`.
  - `BBD`.
  - `BDT`.
  - `BGN`.
  - `BHD`.
  - `BIF`.
  - `BMD`.
  - `BND`.
  - `BOB`.
  - `BOV`.
  - `BRL`.
  - `BSD`.
  - `BTN`.
  - `BWP`.
  - `BYR`.
  - `BYN`.
  - `BZD`.
  - `CAD`.
  - `CDF`.
  - `CHE`.
  - `CHF`.
  - `CHW`.
  - `CLF`.
  - `CLP`.
  - `CNY`.
  - `COP`.
  - `COU`.
  - `CRC`.
  - `CUC`.
  - `CUP`.
  - `CVE`.
  - `CZK`.
  - `DJF`.
  - `DKK`.
  - `DOP`.
  - `DZD`.
  - `EGP`.
  - `ERN`.
  - `ETB`.
  - `EUR`.
  - `FJD`.
  - `FKP`.
  - `GBP`.
  - `GEL`.
  - `GHS`.
  - `GIP`.
  - `GMD`.
  - `GNF`.
  - `GTQ`.
  - `GYD`.
  - `HKD`.
  - `HNL`.
  - `HRK`.
  - `HTG`.
  - `HUF`.
  - `IDR`.
  - `ILS`.
  - `INR`.
  - `IQD`.
  - `IRR`.
  - `ISK`.
  - `JMD`.
  - `JOD`.
  - `JPY`.
  - `KES`.
  - `KGS`.
  - `KHR`.
  - `KMF`.
  - `KPW`.
  - `KRW`.
  - `KWD`.
  - `KYD`.
  - `KZT`.
  - `LAK`.
  - `LBP`.
  - `LKR`.
  - `LRD`.
  - `LSL`.
  - `LTL`.
  - `LVL`.
  - `LYD`.
  - `MAD`.
  - `MDL`.
  - `MGA`.
  - `MKD`.
  - `MMK`.
  - `MNT`.
  - `MOP`.
  - `MRO`.
  - `MUR`.
  - `MVR`.
  - `MWK`.
  - `MXN`.
  - `MXV`.
  - `MYR`.
  - `MZN`.
  - `NAD`.
  - `NGN`.
  - `NIO`.
  - `NOK`.
  - `NPR`.
  - `NZD`.
  - `OMR`.
  - `PAB`.
  - `PEN`.
  - `PGK`.
  - `PHP`.
  - `PKR`.
  - `PLN`.
  - `PYG`.
  - `QAR`.
  - `RON`.
  - `RSD`.
  - `RUB`.
  - `RWF`.
  - `SAR`.
  - `SBD`.
  - `SCR`.
  - `SDG`.
  - `SEK`.
  - `SGD`.
  - `SHP`.
  - `SLL`.
  - `SOS`.
  - `SRD`.
  - `SSP`.
  - `STD`.
  - `SVC`.
  - `SYP`.
  - `SZL`.
  - `THB`.
  - `TJS`.
  - `TMT`.
  - `TND`.
  - `TOP`.
  - `TRY`.
  - `TTD`.
  - `TWD`.
  - `TZS`.
  - `UAH`.
  - `UGX`.
  - `USD`.
  - `USN`.
  - `USS`.
  - `UYI`.
  - `UYU`.
  - `UZS`.
  - `VEF`.
  - `VND`.
  - `VUV`.
  - `WST`.
  - `XAF`.
  - `XAG`.
  - `XAU`.
  - `XBA`.
  - `XBB`.
  - `XBC`.
  - `XBD`.
  - `XCD`.
  - `XDR`.
  - `XFU`.
  - `XOF`.
  - `XPD`.
  - `XPF`.
  - `XPT`.
  - `XSU`.
  - `XTS`.
  - `XUA`.
  - `YER`.
  - `ZAR`.
  - `ZMW`.
  - `ZWL`.

amount\_infoObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/#amount_info)

The cancellation information.

Has the `null` value if the commission type has the `net` or `gross` value.

Has the object value if you:

- Have a net commission model.
- Have indicated a non-zero commission in your account.

amount\_commissionString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/#amount_commission)

The commission amount.

amount\_grossString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/#amount_gross)

The gross price.

amount\_netString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/#amount_net)

The net price.

## Response example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/\#response-example)

```json
{
  "data": {
    "amount_payable": {
      "amount": "42.73",
      "currency_code": "EUR"
    },
    "amount_refunded": {
      "amount": "50.00",
      "currency_code": "EUR"
    },
    "amount_sell": {
      "amount": "92.73",
      "currency_code": "EUR"
    }
  },
  "error": null,
  "status": "ok"
}
```

## Errors [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/\#errors)

The `error` field has the value specified in the headers below.

### `order_not_found` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/\#order_not_found)

- The order is finished with other than the `completed` or `rejected` status.
- The order with the `partner_order_id` field value isn’t found.

### `order_not_cancellable` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/\#order_not_cancellable)

- The stay period has already started.
- You don’t have permission to cancel non-refundable bookings. Contact your account manager.

### `sandbox_restriction` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/\#sandbox_restriction)

An attempt to cancel the real hotel in the [test environment](https://docs.emergingtravel.com/docs/glossary/#test-environment "").

- To cancel the real hotel, use the [production environment](https://docs.emergingtravel.com/docs/glossary/#production-environment "").
- To cancel the test hotel, use the [test environment](https://docs.emergingtravel.com/docs/glossary/#test-environment "").

### `lock` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/\#lock)

This error occurs if requests for an endpoint meet both conditions:

Several requests use the same partner\_order\_id field value.
One request is sent twice within a short amount of time.

### `unknown` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/cancel-booking/\#unknown)

The error occurs if something else has gone wrong.