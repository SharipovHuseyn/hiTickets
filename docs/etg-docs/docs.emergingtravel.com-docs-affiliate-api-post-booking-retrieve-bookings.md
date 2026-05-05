[ETG API V3](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/)

[Affiliate API](https://docs.emergingtravel.com/docs/affiliate-api/)

[Post booking](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/)

Retrieve bookings

# Retrieve bookings

[#affiliate](https://docs.emergingtravel.com/tags/affiliate)

Sandbox Production

```
https://api-sandbox.worldota.net/api/b2b/v3/hotel/order/info/
```

```
https://api.worldota.net/api/b2b/v3/hotel/order/info/
```

The call gets the order data of the successfully finished booking.

ℹ️

It is recommended that there should be a time gap between:

- Receiving the booking confirmation.
- Requesting the order information.

## Sandbox limitations [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/\#limitations)

⚠️

Use only field values, IDs, API keys, and any static content from the sandbox environment within the sandbox. **Do not use sandbox data in test or production environments, and do not mix data or configuration between different environments.**

- The value of the `language` field is always set to `en`.
- The following fields are not supported:
  - `orders.rooms_data.bedding_name`;
  - `orders.rooms_data.meal_name`;
  - `orders.rooms_data.taxes.name`.
- For all objects containing the `currency_code` field, its value is always `EUR`.

## Request example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/\#request-example)

Sandbox Production

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api-sandbox.worldota.net/api/b2b/v3/hotel/order/info/' \
--header 'Content-Type: application/json' \
--data '{
  "ordering": {
    "ordering_type": "desc",
    "ordering_by": "created_at"
  },
  "pagination": {
    "page_size": "3",
    "page_number": "1"
  },
  "search": {
    "created_at": {
      "from_date": "2018-12-05T00:00"
    }
  },
  "language": "en"
}'
```

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api.worldota.net/api/b2b/v3/hotel/order/info/' \
--header 'Content-Type: application/json' \
--data '{
  "ordering": {
    "ordering_type": "desc",
    "ordering_by": "created_at"
  },
  "pagination": {
    "page_size": "3",
    "page_number": "1"
  },
  "search": {
    "created_at": {
      "from_date": "2018-12-05T00:00"
    }
  },
  "language": "en"
}'
```

## Request body [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/\#request-body)

Expand this\|
Collapse this

languageStringoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#language)

The language.

ℹ️

The possible values:

- `ar` — Arabic.
- `bg` — Bulgarian.
- `cs` — Czech.
- `da` — Danish.
- `de` — German.
- `el` — Greek.
- `en` — English.
- `es` — Spanish.
- `fi` — Finnish.
- `fr` — French.
- `he` — Hebrew.
- `hu` — Hungarian.
- `it` — Italian.
- `ja` — Japanese.
- `kk` — Kazakh.
- `ko` — Korean.
- `nl` — Dutch.
- `no` — Norwegian Bokmål.
- `pl` — Polish.
- `pt` — Portuguese.
- `pt_PT` — European Portuguese.
- `ro` — Romanian.
- `ru` — Russian.
- `sq` — Albanian.
- `sr` — Serbian.
- `sv` — Swedish.
- `th` — Thai.
- `tr` — Turkish.
- `uk` — Ukrainian.
- `vi` — Vietnamese.
- `zh_CN` — Simplified Chinese.
- `zh_TW` — Traditional Chinese.

orderingObjectrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#ordering)

The response sorting options.

ordering\_typeStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#ordering_type)

The sorting type.

ℹ️

- The possible values:
  - `asc`—ascending sorting.
  - `desc`—descending sorting.

ordering\_byStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#ordering_by)

The name of the order field by which sorting is made.

ℹ️

- The possible values:
  - `cancelled_at`.
  - `checkin_at`.
  - `checkout_at`.
  - `created_at`.
  - `free_cancellation_before`.
  - `modified_at`.
  - `payment_due`.
  - `payment_pending`.

paginationObjectrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#pagination)

The response pagination options.

page\_numberIntrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#page_number)

The bookings’ page number to receive.

ℹ️

- The minimum value is `1`.

page\_sizeIntrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#page_size)

The number of bookings per page to receive.

ℹ️

- The minimum value is `1`.
- The maximum value is `50`.

searchObjectoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#search)

The response search options.

cancelled\_atObjectoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#cancelled_at)

The date and time of the order cancellation.

from\_dateStringoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#from_date)

The value to search for the value greater than or equal to.

to\_dateStringoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#to_date)

The value to search for the value less than or equal to.

checkin\_atObjectoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#checkin_at)

The date and time of the order check-in.

from\_dateStringoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#from_date)

The value to search for the value greater than or equal to.

to\_dateStringoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#to_date)

The value to search for the value less than or equal to.

checkout\_atObjectoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#checkout_at)

The date and time of the order check-out.

from\_dateStringoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#from_date)

The value to search for the value greater than or equal to.

to\_dateStringoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#to_date)

The value to search for the value less than or equal to.

created\_atObjectoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#created_at)

The date and time of the [order group](https://docs.emergingtravel.com/docs/glossary/#order-group "") creation.

from\_dateStringoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#from_date)

The value to search for the value greater than or equal to.

to\_dateStringoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#to_date)

The value to search for the value less than or equal to.

free\_cancellation\_beforeObjectoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#free_cancellation_before)

The date and time of the order free cancellation.

from\_dateStringoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#from_date)

The value to search for the value greater than or equal to.

to\_dateStringoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#to_date)

The value to search for the value less than or equal to.

order\_ids\[Int\]optional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#order_ids)

The list of order IDs created by the ETG.

partner\_order\_ids\[String\]optional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#partner_order_ids)

The list of external order IDs.

statusStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#status)

The booking finishing status.

ℹ️

- The possible values:
  - `cancelled`.
  - `completed`.
  - `failed`.
  - `noshow`.
  - `rejected`.

modified\_atObjectoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#modified_at)

The date and time of the order update.

from\_dateStringoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#from_date)

The value to search for the value greater than or equal to.

to\_dateStringoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#to_date)

The value to search for the value less than or equal to.

sourceStringoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#source)

The type of the web source where the booking has been made.

ℹ️

- The possible values:
  - `b2b-site` — a site.
  - `b2b-api` — an API service.
  - `b2b-card` — a site.
  - `b2b-handmade` — the ETG staff member source.
  - `b2b-mobile-app-andr`—an Android mobile application.
  - `b2b-mobile-app-ios`—an iOS mobile application.

## Response [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/\#response)

Expand this\|
Collapse this

current\_page\_numberInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#current_page_number)

The current page number out of the received bookings’ page number.

total\_ordersInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#total_orders)

The total number of all your bookings.

total\_pagesInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#total_pages)

The total bookings’ page number received by the request.

found\_ordersInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#found_orders)

The order number received by the request.

found\_pagesInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#found_pages)

The bookings’ page number received by the request.

ordersObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#orders)

The bookings’ information.

agreement\_numberString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#agreement_number)

The Midoffice agreement number.

amount\_payableObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount_payable)

The completed order amount. Or the cancellation fee of the canceled order which isn’t free of charge.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount)

The amount of the completed order or the cancellation fee.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#currency_code)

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

amount\_payable\_vatObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount_payable_vat)

The completed order VAT amount. Or the cancellation fee of the canceled order which isn’t free of charge.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount)

The completed order VAT amount or the cancellation fee amount.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#currency_code)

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

amount\_refundedObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount_refunded)

The cancelled order refunded amount.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount)

The cancelled order refunded amount.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#currency_code)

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

amount\_sellObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount_sell)

The booking amount.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount)

The booking amount.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#currency_code)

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

amount\_sell\_b2b2cObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount_sell_b2b2c)

The resale price for the user.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount)

The resale price.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#currency_code)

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

api\_auth\_key\_idInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#api_auth_key_id)

The API key ID.

cancelled\_atString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#cancelled_at)

The date and time of the booking cancellation.

checkin\_atString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#checkin_at)

The date of the check-in at the hotel.

checkout\_atString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#checkout_at)

The date of the check-out from the hotel.

contract\_slugString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#contract_slug)

The ETG contract slug.

created\_atString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#created_at)

The date and time of the booking finishing.

hotel\_dataObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#hotel_data)

The information on the booked hotel.

idString

deprecated

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#id)

The unique hotel ID in the legacy string format.

ℹ️

- Either this field or the `hid` field is required.

hidInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#hid)

The unique hotel ID in the new numeric format.

ℹ️

- Each ID is an integer no longer than 10 digits.
- We are gradually migrating all clients to use this format.

order\_idString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#order_id)

A unique identifier assigned by the hotel, also known as the hotel confirmation number (HCN).

ℹ️

The hotel confirmation number is not always available immediately after a booking is confirmed.

Use this endpoint to retrieve the HCN with delayed polling:

- HCN is usually provided by suppliers within 48 hours after booking confirmation, or sometimes later.
- Retry the call periodically (every 24–48 hours is recommended).
- Continue retrying:
  - for up to 96 hours after the booking is created,
  - and for up to 96 hours before the check-in date.

⚠️

- The absence of an HCN does not indicate a booking issue.
- Do not block post-booking flows while waiting for the HCN.

is\_cancellableBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#is_cancellable)

Whether the order is cancellable or not.

modified\_atString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#modified_at)

The date and time of the booking last update.

nightsInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#nights)

The number of nights of stay.

order\_idInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#order_id)

The order ID created by the ETG.

ℹ️

- The minimum value is `1`.

order\_typeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#order_type)

The order type.

ℹ️

- The possible values:
  - `hotel`.
  - `upsell`.

roomnightsInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#roomnights)

The total number of nights of stay for all rooms.

rooms\_data\[Object\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#rooms_data)

The guests’ information for the rooms.

bedding\_name\[String\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#bedding_name)

The bed type list.

To get all available bed types and their definitions, use the `bedding` field from the [Retrieve hotel static data](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-static-data/ "") call.

guest\_dataString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#guest_data)

adults\_numberInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#adults_number)

The number of adults in the room.

children\_numberInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#children_number)

The number of children in the room.

guests\[Object\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#guests)

The guests’ information.

first\_nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#first_name)

The guest first name.

ℹ️

- It is mandatory to provide the first name for at least one guest in each booked room.
- The minimum length is `1` character.
- The maximum length is `50` characters.
- Digits and non-word symbols are prohibited, field should contain only unicode letters (Latin, Cyrillic, Hebrew, Hindi, Bengali, Thai etc.), spaces or following special characters: `'-,.’`.

first\_name\_originalString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#first_name_original)

The guest first name in the original language sent in the booking request.

last\_nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#last_name)

The guest last name. For test purposes use the `Ratehawk` value.

ℹ️

- It is mandatory to provide the last name for at least one guest in each booked room.
- The minimum length is `1` character.
- The maximum length is `50` characters.
- Digits and non-word symbols are prohibited, field should contain only unicode letters (Latin, Cyrillic, Hebrew, Hindi, Bengali, Thai etc.), spaces or following special characters: `'-,.’`.

last\_name\_originalString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#last_name_original)

The guest last name in the original language sent in the booking request.

is\_childBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#is_child)

Whether the guest is a child or not.

ℹ️

Guests are considered adults unless `is_child` = `true`, even if their `age` is that of a child.

ageInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#age)

The child age in years.

ℹ️

- Specify the child’s age if there are children in the booking request (`is_child` = `true`).
- The minimum value is `0`.
- The maximum value is `17`.

meal\_nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#meal_name)

The meal type in the rate.

To get all available meal types and their definitions, use the `meals` field from the [Retrieve hotel static data](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-static-data/ "") call.

Has the `nomeal` value if no meal type is provided.

has\_breakfastBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#has_breakfast)

Whether breakfast is included to the rate or not.

no\_child\_mealBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#no_child_meal)

Whether the children meal is absent in the rate or not.

room\_idxInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#room_idx)

The room ID.

room\_nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#room_name)

The room name.

sourceString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#source)

The type of the web source where the booking has been made.

ℹ️

- The possible values:
  - `b2b-site` — a site.
  - `b2b-api` — an API service.
  - `b2b-card` — a site.
  - `b2b-handmade` — the ETG staff member source.
  - `b2b-mobile-app-andr`—an Android mobile application.
  - `b2b-mobile-app-ios`—an iOS mobile application.

statusString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#status)

The booking finishing status.

ℹ️

- The possible values:
  - `cancelled`.
  - `completed`.
  - `failed`.
  - `noshow`.
  - `rejected`.

supplier\_dataObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#supplier_data)

The supplier booking information.

confirmation\_idString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#confirmation_id)

The confirmation ID.

nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#name)

The booking supplier name.

order\_idString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#order_id)

The supplier unique booking ID.

taxes\[Object\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#taxes)

The taxes list.

amount\_taxObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount_tax)

The tax amount.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount)

The tax amount in the currency specified by the `currency_code` field.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#currency_code)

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

is\_includedBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#is_included)

Whether the tax is included by the supplier or not.

When it has:

- The `false` value, the tax is supposed to be paid at the hotel in this object currency.
- The `true` value, the tax is included in the price.

nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#name)

The ETG tax ID.

To get all available tax IDs and their definitions, use the `taxes` field from the [Retrieve hotel static data](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-static-data/ "") call.

total\_vatObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#total_vat)

The completed order VAT amount. Or the VAT cancellation fee of the canceled order which isn’t free of charge.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount)

The completed order VAT amount or the cancellation fee amount.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#currency_code)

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

includedBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#included)

Indicator of whether VAT is included in the order total.

ℹ️

Possible values:

- true — the total amount already includes VAT;
- false — VAT is charged in addition to the order total.

is\_packageBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#is_package)

Rates marked with `is_package = true` should be sold as a part of package, and the price for the hotel should not be shown separately.

partner\_dataString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#partner_data)

The partner booking information.

order\_commentString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#order_comment)

The partner booking internal comment.

The comment isn’t sent to the hotel and not processed by the ETG API support team. It is visible only to the partner itself.

ℹ️

- The minimum length is `1` character.
- The maximum length is `256` character.

order\_idInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#order_id)

utm\_termString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#utm_term)

The partner UTM term.

partner\_extra\_cookieString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#partner_extra_cookie)

The partner extra cookies.

amount\_payable\_with\_upsellsObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount_payable_with_upsells)

The completed order with upsell amount. Or the cancellation fee of the canceled order which isn’t free of charge.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount)

The amount of the completed order with upsell or the cancellation fee.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#currency_code)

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

cancellation\_infoObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#cancellation_info)

The booking cancellation information.

free\_cancellation\_beforeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#free_cancellation_before)

The date and time when the free cancellation policy expires.

Has the `null` value, if there is no free cancellation.

The timezone is in UTC±0.

policiesString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#policies)

The cancellation policies’ breakdown by periods.

end\_atString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#end_at)

The date and time when this cancellation policy expires.

Has the `null` value, if this cancellation policy takes effect from the `start_at` field value till the check-in date.

If the `start_at` and `end_at` fields have the `null` value, this cancellation policy:

- Has no time restrictions.
- Takes effect all the time.

The timezone is in UTC±0.

penaltyString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#penalty)

The penalty information.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount)

The penalty amount.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#currency_code)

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

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount_info)

The cancellation information.

Has the `null` value if the commission type has the `net` or `gross` value.

Has the object value if you:

- Have a net commission model.
- Have indicated a non-zero commission in your account.

amount\_commissionString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount_commission)

The commission amount.

amount\_grossString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount_gross)

The gross amount.

amount\_netString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount_net)

The net amount.

start\_atString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#start_at)

The date and time when this cancellation policy takes effect.

Has the `null` value, if this cancellation policy takes effect till the `end_at` field value.

The timezone is in UTC±0.

invoice\_idString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#invoice_id)

The [order group](https://docs.emergingtravel.com/docs/glossary/#order-group "") ID.

ℹ️

- The minimum length is `1` character.

is\_checkedBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#is_checked)

Whether the booking is additionally checked with the hotel by the support team or not.

meta\_dataObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#meta_data)

The booking additional information.

voucher\_order\_commentString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#voucher_order_comment)

The API support team comment added upon the partner request.

For example, information on early check-in or late check-out.

ℹ️

- The minimum length is `1` character.

payment\_dataObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#payment_data)

The order payment information.

payment\_typeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#payment_type)

The order payment type.

ℹ️

The possible values:

- `now`.
- `hotel`.
- `deposit`.

invoice\_idInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#invoice_id)

The [order group](https://docs.emergingtravel.com/docs/glossary/#order-group "") ID.

invoice\_id\_v2String

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#invoice_id_v2)

The [order group](https://docs.emergingtravel.com/docs/glossary/#order-group "") ID v2.

paid\_atString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#paid_at)

The date of the payment for the booking.

payment\_byString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#payment_by)

The information on the person who has paid for the booking.

payment\_dueString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#payment_due)

The deadline date after which the booking payment becomes overdue. In case it hasn’t been received yet.

payment\_pendingString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#payment_pending)

The date from which the ETG:

- Begins to wait for the payment.
- Will notify you with an email that the payment is pending.

upsells\[Object\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#upsells)

The order upsells’ information.

⚠️

- Only one early check-in and one late check-out can be requested and selected.

amount\_payableObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount_payable)

The completed order with upsell amount. Or the cancellation fee of the canceled order which isn’t free of charge.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount)

The amount of the completed order with upsell or the cancellation fee.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#currency_code)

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

amount\_payable\_vatObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount_payable_vat)

The completed order upsell VAT amount. Or the cancellation fee of the canceled order which isn’t free of charge.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount)

The completed order upsell VAT amount or the cancellation fee amount.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#currency_code)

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

amount\_refundedObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount_refunded)

The cancelled order upsell refunded amount.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount)

The cancelled order upsell refunded amount.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#currency_code)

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

amount\_sellObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount_sell)

The upsell amount.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount)

The upsell amount.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#currency_code)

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

amount\_sell\_b2b2cObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount_sell_b2b2c)

The upsell resale price for the user.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount)

The upsell resale price.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#currency_code)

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

cancelled\_atString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#cancelled_at)

The date and time of the order upsell cancellation.

created\_atString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#created_at)

The date and time of the order upsell completion.

free\_cancellation\_beforeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#free_cancellation_before)

The date and time before which the order upsell cancellation is free of charge.

infoObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#info)

The order upsell information.

order\_idInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#order_id)

The order upsell ID.

ℹ️

- The minimum value is `1`.

order\_typeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#order_type)

The order upsell type.

ℹ️

- The possible values:
  - `additional_service`.
  - `complimentary`.
  - `early_checkin`.
  - `extra_bed`.
  - `hotel_facilities`.
  - `insurance`.
  - `late_checkout`.
  - `meal_upgrade`.
  - `name_change`.
  - `room_service`.
  - `room_upgrade`.
  - `taxes_and_fees`.
  - `visa_support`.

payment\_dataObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#payment_data)

The order payment information.

invoice\_idInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#invoice_id)

The [order group](https://docs.emergingtravel.com/docs/glossary/#order-group "") ID.

invoice\_id\_v2String

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#invoice_id_v2)

The [order group](https://docs.emergingtravel.com/docs/glossary/#order-group "") ID v2.

paid\_atString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#paid_at)

The date of the payment for the upsell.

payment\_byString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#payment_by)

The information on the person who has paid for the upsell.

payment\_dueString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#payment_due)

The deadline date after which the upsell payment becomes overdue. In case it hasn’t been received yet.

payment\_pendingString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#payment_pending)

The date from which the ETG:

- Begins to wait for the payment.
- Will notify you with an email that the payment is pending.

payment\_typeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#payment_type)

The upsell payment type.

ℹ️

The possible values:

- `now`.
- `hotel`.
- `deposit`.

statusString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#status)

The upsell status.

ℹ️

- The possible values:
  - `awaiting_confirmation`.
  - `cancelled`.
  - `completed`.
  - `noshow`.
  - `recalled`.

typeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#type)

The upsell type.

ℹ️

- The possible values:
  - `additional_service`.
  - `complimentary`.
  - `early_checkin`.
  - `extra_bed`.
  - `hotel_facilities`.
  - `insurance`.
  - `late_checkout`.
  - `meal_upgrade`.
  - `name_change`.
  - `room_service`.
  - `room_upgrade`.
  - `taxes_and_fees`.
  - `visa_support`.

has\_ticketsBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#has_tickets)

Whether the booking has tickets (additional requests) or not.

user\_dataObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#user_data)

The information on the user who has created the booking.

emailString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#email)

The user email address.

phoneString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#phone)

The user phone number.

arrival\_datetimeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#arrival_datetime)

The date and time at which the user plans to check into the hotel.

user\_commentString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#user_comment)

The comment the user wrote when was filling out the booking form.

amount\_sell\_b2b2c\_commissionObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount_sell_b2b2c_commission)

The commission information from reselling the ETG rate. Works in a pair with the `amount_sell_b2b2c` field from the [Start booking process](https://docs.emergingtravel.com/docs/b2b-api/booking/start-booking-process/ "") call.

Has the `null` value if there is no setting. To discuss a change, contact the API support team.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#amount)

The commission amount.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/#currency_code)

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

## Response example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/\#response-example)

```json
{
  "data": {
    "current_page_number": 1,
    "total_orders": 870,
    "total_pages": 290,
    "found_orders": 550,
    "found_pages": 184,
    "orders": [\
      {\
        "agreement_number": null,\
        "amount_payable": {\
          "amount": "0.00",\
          "currency_code": "EUR"\
        },\
        "amount_payable_vat": {\
          "amount": "0.00",\
          "currency_code": "EUR"\
        },\
        "amount_refunded": {\
          "amount": "411.20",\
          "currency_code": "EUR"\
        },\
        "amount_sell": {\
          "amount": "411.20",\
          "currency_code": "EUR"\
        },\
        "amount_sell_b2b2c": {\
          "amount": "0.00",\
          "currency_code": "EUR"\
        },\
        "api_auth_key_id": 1234,\
        "cancelled_at": "2025-09-25T07:20:59",\
        "checkin_at": "2025-11-25",\
        "checkout_at": "2025-11-26",\
        "contract_slug": "only.look.no.book",\
        "created_at": "2025-09-25T07:10:54",\
        "hotel_data": {\
          "id": "test_hotel",\
          "hid": 8526976,\
          "order_id": null\
        },\
        "is_cancellable": false,\
        "modified_at": "2025-09-25T07:21:00",\
        "nights": 1,\
        "order_id": 931517609,\
        "order_type": "hotel",\
        "roomnights": 1,\
        "rooms_data": [\
          {\
            "bedding_name": [\
              "sofa-bed"\
            ],\
            "guest_data": {\
              "adults_number": 2,\
              "children_number": 0,\
              "guests": [\
                {\
                  "first_name": "Marty",\
                  "first_name_original": "Marty",\
                  "last_name": "Quatro",\
                  "last_name_original": "Quatro",\
                  "is_child": false,\
                  "age": null\
                },\
                {\
                  "first_name": "Marta",\
                  "first_name_original": "Marta",\
                  "last_name": "Quatro",\
                  "last_name_original": "Quatro",\
                  "is_child": false,\
                  "age": null\
                }\
              ]\
            },\
            "meal_name": "all-inclusive",\
            "has_breakfast": true,\
            "no_child_meal": false,\
            "room_idx": 0,\
            "room_name": "Quadruple Junior Suite (+ sofa, treatment program included, kitchen)"\
          }\
        ],\
        "source": "b2b-api",\
        "status": "cancelled",\
        "supplier_data": {\
          "confirmation_id": "925610135",\
          "name": "Extranet",\
          "order_id": "925610135"\
        },\
        "taxes": [\
          {\
            "amount_tax": {\
              "amount": "0.41",\
              "currency_code": "EUR"\
            },\
            "is_included": true,\
            "name": "city_tax"\
          },\
          {\
            "amount_tax": {\
              "amount": "1000.00",\
              "currency_code": "EUR"\
            },\
            "is_included": false,\
            "name": "cleaning_fee"\
          },\
          {\
            "amount_tax": {\
              "amount": "1.02",\
              "currency_code": "EUR"\
            },\
            "is_included": true,\
            "name": "hotel_fee"\
          },\
          {\
            "amount_tax": {\
              "amount": "100.00",\
              "currency_code": "EUR"\
            },\
            "is_included": false,\
            "name": "luxury_tax"\
          },\
          {\
            "amount_tax": {\
              "amount": "40.00",\
              "currency_code": "EUR"\
            },\
            "is_included": false,\
            "name": "resort_fee"\
          },\
          {\
            "amount_tax": {\
              "amount": "62.00",\
              "currency_code": "EUR"\
            },\
            "is_included": false,\
            "name": "service_fee"\
          },\
          {\
            "amount_tax": {\
              "amount": "31.00",\
              "currency_code": "EUR"\
            },\
            "is_included": false,\
            "name": "vat"\
          }\
        ],\
        "total_vat": {\
          "amount": "0.00",\
          "currency_code": "EUR",\
          "included": false\
        },\
        "is_package": false,\
        "partner_data": {\
          "order_comment": "partner_comment",\
          "order_id": "wasd12345"\
        },\
        "amount_payable_with_upsells": {\
          "amount": "0.00",\
          "currency_code": "EUR"\
        },\
        "cancellation_info": {\
          "free_cancellation_before": "2025-11-25T05:00:00",\
          "policies": [\
            {\
              "end_at": "2025-11-25T05:00:00",\
              "penalty": {\
                "amount": "0.00",\
                "currency_code": "EUR",\
                "amount_info": {\
                  "amount_commission": "0.00",\
                  "amount_gross": "0.00",\
                  "amount_net": "0.00"\
                }\
              },\
              "start_at": null\
            },\
            {\
              "end_at": null,\
              "penalty": {\
                "amount": "411.20",\
                "currency_code": "EUR",\
                "amount_info": {\
                  "amount_commission": "102.80",\
                  "amount_gross": "514.00",\
                  "amount_net": "411.20"\
                }\
              },\
              "start_at": "2025-11-25T05:00:00"\
            }\
          ]\
        },\
        "invoice_id": null,\
        "is_checked": false,\
        "meta_data": {\
          "voucher_order_comment": null\
        },\
        "payment_data": {\
          "payment_type": "deposit",\
          "invoice_id": null,\
          "invoice_id_v2": null,\
          "paid_at": null,\
          "payment_by": null,\
          "payment_due": "2025-12-04",\
          "payment_pending": "2025-12-01"\
        },\
        "upsells": [],\
        "has_tickets": false,\
        "user_data": {\
          "email": "asdfds@foo.com",\
          "arrival_datetime": null,\
          "user_comment": "comment"\
        },\
        "amount_sell_b2b2c_commission": {\
          "amount": "0.00",\
          "currency_code": "EUR"\
        }\
      },\
      {\
        "agreement_number": null,\
        "amount_payable": {\
          "amount": "0.00",\
          "currency_code": "EUR"\
        },\
        "amount_payable_vat": {\
          "amount": "0.00",\
          "currency_code": "EUR"\
        },\
        "amount_refunded": {\
          "amount": "411.20",\
          "currency_code": "EUR"\
        },\
        "amount_sell": {\
          "amount": "411.20",\
          "currency_code": "EUR"\
        },\
        "amount_sell_b2b2c": {\
          "amount": "0.00",\
          "currency_code": "EUR"\
        },\
        "api_auth_key_id": 1234,\
        "cancelled_at": "2025-09-18T12:38:00",\
        "checkin_at": "2025-12-25",\
        "checkout_at": "2025-12-26",\
        "contract_slug": "only.look.no.book",\
        "created_at": "2025-09-18T08:09:04",\
        "hotel_data": {\
          "id": "test_hotel",\
          "hid": 8526976,\
          "order_id": null\
        },\
        "is_cancellable": false,\
        "modified_at": "2025-09-18T12:38:01",\
        "nights": 1,\
        "order_id": 260453787,\
        "order_type": "hotel",\
        "roomnights": 1,\
        "rooms_data": [\
          {\
            "bedding_name": [\
              "sofa-bed"\
            ],\
            "guest_data": {\
              "adults_number": 2,\
              "children_number": 0,\
              "guests": [\
                {\
                  "first_name": "Marty",\
                  "first_name_original": "Marty",\
                  "last_name": "Quatro",\
                  "last_name_original": "Quatro",\
                  "is_child": false,\
                  "age": null\
                },\
                {\
                  "first_name": "Marta",\
                  "first_name_original": "Marta",\
                  "last_name": "Quatro",\
                  "last_name_original": "Quatro",\
                  "is_child": false,\
                  "age": null\
                }\
              ]\
            },\
            "meal_name": "half-board-lunch",\
            "has_breakfast": true,\
            "no_child_meal": false,\
            "room_idx": 0,\
            "room_name": "Quadruple Junior Suite (+ sofa, treatment program included, kitchen)"\
          }\
        ],\
        "source": "b2b-api",\
        "status": "cancelled",\
        "supplier_data": {\
          "confirmation_id": "361911424",\
          "name": "Extranet",\
          "order_id": "361911424"\
        },\
        "taxes": [\
          {\
            "amount_tax": {\
              "amount": "0.41",\
              "currency_code": "EUR"\
            },\
            "is_included": true,\
            "name": "city_tax"\
          },\
          {\
            "amount_tax": {\
              "amount": "2000.00",\
              "currency_code": "EUR"\
            },\
            "is_included": false,\
            "name": "cleaning_fee"\
          },\
          {\
            "amount_tax": {\
              "amount": "3.06",\
              "currency_code": "EUR"\
            },\
            "is_included": true,\
            "name": "hotel_fee"\
          },\
          {\
            "amount_tax": {\
              "amount": "5000.00",\
              "currency_code": "EUR"\
            },\
            "is_included": false,\
            "name": "luxury_tax"\
          },\
          {\
            "amount_tax": {\
              "amount": "40.00",\
              "currency_code": "EUR"\
            },\
            "is_included": false,\
            "name": "resort_fee"\
          },\
          {\
            "amount_tax": {\
              "amount": "22.00",\
              "currency_code": "EUR"\
            },\
            "is_included": false,\
            "name": "service_fee"\
          },\
          {\
            "amount_tax": {\
              "amount": "11.00",\
              "currency_code": "EUR"\
            },\
            "is_included": false,\
            "name": "vat"\
          }\
        ],\
        "total_vat": {\
          "amount": "0.00",\
          "currency_code": "EUR",\
          "included": false\
        },\
        "is_package": false,\
        "partner_data": {\
          "order_comment": "partner_comment",\
          "order_id": "tut"\
        },\
        "amount_payable_with_upsells": {\
          "amount": "0.00",\
          "currency_code": "EUR"\
        },\
        "cancellation_info": {\
          "free_cancellation_before": "2025-12-25T05:00:00",\
          "policies": [\
            {\
              "end_at": "2025-12-25T05:00:00",\
              "penalty": {\
                "amount": "0.00",\
                "currency_code": "EUR",\
                "amount_info": {\
                  "amount_commission": "0.00",\
                  "amount_gross": "0.00",\
                  "amount_net": "0.00"\
                }\
              },\
              "start_at": null\
            },\
            {\
              "end_at": null,\
              "penalty": {\
                "amount": "411.20",\
                "currency_code": "EUR",\
                "amount_info": {\
                  "amount_commission": "102.80",\
                  "amount_gross": "514.00",\
                  "amount_net": "411.20"\
                }\
              },\
              "start_at": "2025-12-25T05:00:00"\
            }\
          ]\
        },\
        "invoice_id": null,\
        "is_checked": false,\
        "meta_data": {\
          "voucher_order_comment": null\
        },\
        "payment_data": {\
          "payment_type": "deposit",\
          "invoice_id": null,\
          "invoice_id_v2": null,\
          "paid_at": null,\
          "payment_by": null,\
          "payment_due": "2026-01-15",\
          "payment_pending": "2026-01-12"\
        },\
        "upsells": [],\
        "has_tickets": false,\
        "user_data": {\
          "email": "asdfds@foo.com",\
          "arrival_datetime": null,\
          "user_comment": "comment"\
        },\
        "amount_sell_b2b2c_commission": null\
      },\
      {\
        "agreement_number": null,\
        "amount_payable": {\
          "amount": "0.00",\
          "currency_code": "EUR"\
        },\
        "amount_payable_vat": {\
          "amount": "0.00",\
          "currency_code": "EUR"\
        },\
        "amount_refunded": {\
          "amount": "30908.00",\
          "currency_code": "EUR"\
        },\
        "amount_sell": {\
          "amount": "30908.00",\
          "currency_code": "EUR"\
        },\
        "amount_sell_b2b2c": {\
          "amount": "0.00",\
          "currency_code": "EUR"\
        },\
        "api_auth_key_id": 1234,\
        "cancelled_at": "2025-09-16T14:15:45",\
        "checkin_at": "2025-09-29",\
        "checkout_at": "2025-09-30",\
        "contract_slug": "only.look.no.book",\
        "created_at": "2025-09-16T14:06:35",\
        "hotel_data": {\
          "id": "test_hotel_do_not_book",\
          "hid": 8473727,\
          "order_id": null\
        },\
        "is_cancellable": false,\
        "modified_at": "2025-09-16T14:15:46",\
        "nights": 1,\
        "order_id": 246069602,\
        "order_type": "hotel",\
        "roomnights": 2,\
        "rooms_data": [\
          {\
            "bedding_name": [\
              "double"\
            ],\
            "guest_data": {\
              "adults_number": 1,\
              "children_number": 0,\
              "guests": [\
                {\
                  "first_name": "Mikhail",\
                  "first_name_original": "Mikhail",\
                  "last_name": "Rudenko",\
                  "last_name_original": "Rudenko",\
                  "is_child": false,\
                  "age": null\
                }\
              ]\
            },\
            "meal_name": "nomeal",\
            "has_breakfast": false,\
            "no_child_meal": true,\
            "room_idx": 0,\
            "room_name": "Standard Double room (shared bathroom) (full double bed)"\
          },\
          {\
            "bedding_name": [\
              "double"\
            ],\
            "guest_data": {\
              "adults_number": 1,\
              "children_number": 0,\
              "guests": [\
                {\
                  "first_name": "Alan",\
                  "first_name_original": "Alan",\
                  "last_name": "Tashev",\
                  "last_name_original": "Tashev",\
                  "is_child": false,\
                  "age": null\
                }\
              ]\
            },\
            "meal_name": "nomeal",\
            "has_breakfast": false,\
            "no_child_meal": true,\
            "room_idx": 1,\
            "room_name": "Standard Double room (shared bathroom) (full double bed)"\
          }\
        ],\
        "source": "b2b-api",\
        "status": "cancelled",\
        "supplier_data": {\
          "confirmation_id": "853713014",\
          "name": "Extranet",\
          "order_id": "853713014"\
        },\
        "taxes": [\
          {\
            "amount_tax": {\
              "amount": "781.92",\
              "currency_code": "HNL"\
            },\
            "is_included": false,\
            "name": "city_tax"\
          },\
          {\
            "amount_tax": {\
              "amount": "9.20",\
              "currency_code": "EUR"\
            },\
            "is_included": true,\
            "name": "electricity_fee"\
          },\
          {\
            "amount_tax": {\
              "amount": "2015.08",\
              "currency_code": "HNL"\
            },\
            "is_included": false,\
            "name": "service_fee"\
          },\
          {\
            "amount_tax": {\
              "amount": "705.46",\
              "currency_code": "HNL"\
            },\
            "is_included": false,\
            "name": "vat"\
          }\
        ],\
        "total_vat": {\
          "amount": "0.00",\
          "currency_code": "EUR",\
          "included": false\
        },\
        "is_package": false,\
        "partner_data": {\
          "order_comment": "Tryin p-hash.",\
          "order_id": "52multi_book52"\
        },\
        "amount_payable_with_upsells": {\
          "amount": "0.00",\
          "currency_code": "EUR"\
        },\
        "cancellation_info": {\
          "free_cancellation_before": "2025-09-29T06:00:00",\
          "policies": [\
            {\
              "end_at": "2025-09-29T06:00:00",\
              "penalty": {\
                "amount": "0.00",\
                "currency_code": "EUR",\
                "amount_info": {\
                  "amount_commission": "0.00",\
                  "amount_gross": "0.00",\
                  "amount_net": "0.00"\
                }\
              },\
              "start_at": null\
            },\
            {\
              "end_at": null,\
              "penalty": {\
                "amount": "30908.00",\
                "currency_code": "EUR",\
                "amount_info": {\
                  "amount_commission": "7727.00",\
                  "amount_gross": "38635.00",\
                  "amount_net": "30908.00"\
                }\
              },\
              "start_at": "2025-09-29T06:00:00"\
            }\
          ]\
        },\
        "invoice_id": null,\
        "is_checked": false,\
        "meta_data": {\
          "voucher_order_comment": null\
        },\
        "payment_data": {\
          "payment_type": "deposit",\
          "invoice_id": null,\
          "invoice_id_v2": null,\
          "paid_at": null,\
          "payment_by": null,\
          "payment_due": "2025-11-06",\
          "payment_pending": "2025-10-31"\
        },\
        "upsells": [],\
        "has_tickets": false,\
        "user_data": {\
          "email": "mikhail.rudenko@emergingtravel.com",\
          "arrival_datetime": null,\
          "user_comment": null\
        },\
        "amount_sell_b2b2c_commission": null\
      }\
    ]
  },
  "debug": {
    "api_endpoint": {
      "endpoint": "api/b2b/v3/hotel/order/info",
      "is_active": true,
      "is_limited": true,
      "remaining": 29,
      "requests_number": 30,
      "reset": "2025-09-25T07:49:00",
      "seconds_number": 60
    },
    "request": {
      "ordering": {
        "ordering_type": "desc",
        "ordering_by": "created_at"
      },
      "pagination": {
        "page_size": "3",
        "page_number": "1"
      },
      "search": {
        "created_at": {
          "from_date": "2018-12-05T00:00"
        }
      },
      "language": "en"
    },
    "method": "POST",
    "real_ip": "2a09:bac0:1000:623::388:9b",
    "request_id": "319895058dad3241965e7cc5ffe9a884",
    "key_id": 1234,
    "api_key_id": 1234,
    "utcnow": "2025-09-25T07:48:08.032429"
  },
  "status": "ok",
  "error": null
}
```

## Errors [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/\#errors)

The `error` field has the value specified in the headers below.

### `page_out_of_range` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/post-booking/retrieve-bookings/\#page_out_of_range)

The `page_number` field value is greater than the `total_pages` field value.