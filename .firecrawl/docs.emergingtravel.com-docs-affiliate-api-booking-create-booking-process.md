[ETG API V3](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/)

[Affiliate API](https://docs.emergingtravel.com/docs/affiliate-api/)

[Booking](https://docs.emergingtravel.com/docs/affiliate-api/booking/)

Create booking process

# Create booking process

[#affiliate](https://docs.emergingtravel.com/tags/affiliate)

Sandbox Production

```
https://api-sandbox.worldota.net/api/b2b/v3/hotel/order/booking/form/
```

```
https://api.worldota.net/api/b2b/v3/hotel/order/booking/form/
```

ℹ️

- **This call is required**.
- Request this call right after the calls:
  - [Retrieve hotelpage](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/ "").
  - [Prebook rate from hotelpage step](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/prebook-rate-from-hotelpage-step/ "").
  - [Prebook rate from search step](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/prebook-rate-from-search-step/ "").
- After requesting this call, you must send the [Start booking process](https://docs.emergingtravel.com/docs/affiliate-api/booking/start-booking-process/ "") request.

The call creates a booking process. The booking process includes several stages. Their number depends on whether there are 3D Secure and fraud checks.

ℹ️

The limitations:

- The booking form lifetime is 60 minutes.

⚠️

The following applies only when using a test API key:

- All bookings for the test hotel (use `hid` = `8473727`or `id` = `test_hotel_do_not_book`) will be real with all financial responsibilities. Nevertheless, giveaway prices are available within their rates for testing purposes.
- All test bookings must be canceled.

## Sandbox limitations [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/\#limitations)

⚠️

Use only field values, IDs, API keys, and any static content from the sandbox environment within the sandbox. **Do not use sandbox data in test or production environments, and do not mix data or configuration between different environments.**

- The 3D Secure check is not supported in the sandbox.
- The input value for the `language` field is ignored and is always set to `en`.
- The following fields are not supported: `item_id`, `payment_type.type`, and `payment_types.recommended_price.show_currency_code`.
- For all objects with the `currency_code` field, the value is always `EUR`.

## Request example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/\#request-example)

Sandbox Production

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api-sandbox.worldota.net/api/b2b/v3/hotel/order/booking/form/' \
--header 'Content-Type: application/json' \
--data '{{
    "partner_order_id": "asd12399235",
    "book_hash": "h-372e7fa4-3a85-5a09-9f14-867766abf26c",
    "language": "en",
    "user_ip": "82.29.0.86"
}'
```

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api.worldota.net/api/b2b/v3/hotel/order/booking/form/' \
--header 'Content-Type: application/json' \
--data '{
    "partner_order_id": "asd12399235",
    "book_hash": "h-372e7fa4-3a85-5a09-9f14-867766abf26c",
    "language": "en",
    "user_ip": "82.29.0.86"
}'
```

## Request body [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/\#request-body)

Expand this\|
Collapse this

partner\_order\_idStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#partner_order_id)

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

book\_hashStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#book_hash)

The unique rate ID used to identify the selected rate.

ℹ️

Use the value of the `book_hash` field from one of the calls:

- [Prebook rate from hotelpage step](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/prebook-rate-from-hotelpage-step/ "").
- [Prebook rate from search step](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/prebook-rate-from-search-step/ "").

languageStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#language)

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

user\_ipStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#user_ip)

The end user IP address.

Will be used for credit card processing if you use payment type `now`.

## Response [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/\#response)

Expand this\|
Collapse this

order\_idInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#order_id)

The order ID created by the ETG.

ℹ️

- The minimum value is `1`.

partner\_order\_idString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#partner_order_id)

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

item\_idInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#item_id)

The order item ID.

Use this field value in the [Create credit card token](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/ "") call to allow the user pay with a bank card.

is\_gender\_specification\_requiredBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#is_gender_specification_required)

Whether the guests’ gender is required by the hotel or not.

upsell\_data\[Object\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#upsell_data)

The order upsell information.

⚠️

- Set these parameters only when the user really needs additional services.
- Only one early check-in and one late check-out should be requested and selected.

charge\_priceObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#charge_price)

The upsell price information.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#amount)

The upsell amount in the currency specified by the `currency_code` field.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#currency_code)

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

nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#name)

The upsell name.

ℹ️

- The possible values:
  - `early_checkin`.
  - `late_checkout`.

rule\_idInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#rule_id)

The upsell rule ID.

uidString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#uid)

The upsell ID.

dataObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#data)

The upsell time. The local time in the `HH:MM:SS` format.

payment\_types\[Object\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#payment_types)

The order payment information.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#amount)

The booking amount in the currency specified by the `currency_code` field.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#currency_code)

The amount currency code. Is the same as the charged (contract) currency code.

ℹ️

If the `payment_types` is `hotel`, the hotel `currency_code` will be used here.

is\_need\_credit\_card\_dataBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#is_need_credit_card_data)

Whether the credit card information is needed or not.

is\_need\_cvcBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#is_need_cvc)

Whether the CVC is needed or not.

recommended\_priceString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#recommended_price)

⚠️

This parameter is currently under development and will be available later. It can be ignored at the moment.

The price below which the rate can’t be sold on B2C website.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#amount)

The deposit amount in the currency specified by the `currency_code` field.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#currency_code)

The deposit amount currency code. Is the same as the charged (hotel) currency code.

show\_amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#show_amount)

The rate price in the request currency code of this object `show_currency_code` field value.

Isn’t necessarily the sum in the charged or payment currency code.

show\_currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#show_currency_code)

The request currency code.

Isn’t necessarily in the charged or payment currency code.

typeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/#type)

The payment type.

ℹ️

- The possible values:
  - `now`. Use it to allow the user to pay for the booking via the ETG payment system:

    1. Request the [Create booking process](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/ "") call and get the card details.
    2. Request the [Create credit card token](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/ "") call with the card details.
  - `hotel`. Use it to allow the user to pay for the booking upon check-in at the hotel. The user won’t be charged now.
  - `deposit`. Use it to allow you to charge the user bank card for the booking by yourself:

    1. You need to keep your ETG deposit sufficient. To increase funds, contact your account manager.
    2. The user makes a booking.
    3. You charge the user bank card.
    4. The ETG writes funds from your deposit by themselves during the reporting period.

## Response example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/\#response-example)

```json
{
    "data": {
        "order_id": 559350847,
        "partner_order_id": "asd12399235",
        "item_id": 128903852,
        "payment_types": [\
            {\
                "amount": "2000.00",\
                "currency_code": "INR",\
                "is_need_credit_card_data": false,\
                "is_need_cvc": false,\
                "type": "hotel",\
                "recommended_price": null\
            }\
        ],
        "is_gender_specification_required": false,
        "upsell_data": []
    },
    "debug": {
        "api_endpoint": {
            "endpoint": "api/b2b/v3/hotel/order/booking/form",
            "is_active": true,
            "is_limited": true,
            "remaining": 29,
            "requests_number": 30,
            "reset": "2025-10-21T12:22:00",
            "seconds_number": 60
        },
        "request": {
            "partner_order_id": "asd12399235",
            "book_hash": "h-372e7fa4-3a85-5a09-9f14-867766abf26c",
            "language": "en",
            "user_ip": "82.29.0.86"
        },
        "method": "POST",
        "real_ip": "104.30.161.77",
        "request_id": "26f502336760ea6e5a71ed6beae781f5",
        "key_id": 1234,
        "api_key_id": 1234,
        "utcnow": "2025-10-21T12:21:01.572537"
    },
    "status": "ok",
    "error": null
}
```

## Errors [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/\#errors)

The `error` field has the value specified in the headers below.

### `contract_mismatch` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/\#contract_mismatch)

An attempt to make the booking with a rate found with the different contract.

### `double_booking_form` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/\#double_booking_form)

An attempt to make a new booking with the `partner_order_id` that is already used for the API key contract and isn’t completed yet.

Make another request with a new `partner_order_id`.

### `duplicate_reservation` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/\#duplicate_reservation)

An attempt to make a new booking with the `partner_order_id` that is already used for the API key contract and is already completed with a successful or error status.

Make another request with a new `partner_order_id`.

### `hotel_not_found` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/\#hotel_not_found)

The hotel isn’t found.

### `reservation_is_not_allowed` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/\#reservation_is_not_allowed)

There is no permission to use this call for this contract. Contact your account manager.

### `rate_not_found` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/\#rate_not_found)

- The rate with the `book_hash` field value isn’t found.
- The `book_hash` field value has expired.

Send another search request and change the `book_hash` field value.

### `sandbox_restriction` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/\#sandbox_restriction)

An attempt to book the real hotel in the [test environment](https://docs.emergingtravel.com/docs/glossary/#test-environment "").

- To book the real hotel, use the [production environment](https://docs.emergingtravel.com/docs/glossary/#production-environment "").
- To book the test hotel, use the [test environment](https://docs.emergingtravel.com/docs/glossary/#test-environment "").

### `timeout`, `unknown`, and `5xx` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/\#timeout-unknown-and-5xx)

If you get errors `timeout`, `unknown`, or the `5xx` status code from this call:

- Make another request with a new `partner_order_id`.
- The number of calls should be limited to 10.
- If you get this error more than 10 times in a row, the issue is probably in automatically changed settings of your contract. Contact your account manager to resolve the issue. Otherwise, the ETG has temporary technical issues.

## Error Handling Diagram [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/\#error-handling-diagram)

Below is a sequence diagram describing how to handle errors during the booking creation process:

ℹ️

The number of retries should be limited to 10.

```
APIUserAPIUseralt[status == "ok"][error in retryableset][other error]loop[Retry with new partner_order_id (until status == "ok" or other error)]alt[status == "ok"][error in (duplicate_reservation, double_booking_form, unknown, timeout) orHTTP status code 5xx][other error]Create booking process requestResponse: "ok"Go to Start booking processRetry Create booking process with new partner_order_idResponseGo to Start booking processContinue retryShow error and stopResponse errorShow error and stop
```