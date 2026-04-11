[ETG API V3](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/)

[Affiliate API](https://docs.emergingtravel.com/docs/affiliate-api/)

[Booking](https://docs.emergingtravel.com/docs/affiliate-api/booking/)

Create credit card token

# Create credit card token

[#affiliate](https://docs.emergingtravel.com/tags/affiliate)

```
https://api.payota.net/api/public/v1/manage/init_partners
```

ℹ️

The call is **required** for bookings where the `is_need_credit_card_data` field was passed with the `true` value.

The call creates and returns a credit card token for the order payment. The [PCI DSS](https://www.pcisecuritystandards.org/ "") standard guarantees safe and secure processing.

## Request example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/\#request-example)

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api.payota.net/api/public/v1/manage/init_partners' \
--header 'Content-Type: application/json' \
--data '{
  "object_id": "32165487",
  "pay_uuid": "797870e3-e1f0-470a-87b3-38694f58bed1",
  "init_uuid": "c44ef1ba-595b-437f-ad14-74ce39a0f9ad",
  "user_last_name": "LastName",
  "cvc": "123",
  "is_cvc_required": true,
  "credit_card_data_core": {
    "year": "18",
    "card_number": "4111111111111111",
    "card_holder": "TEST",
    "month": "01"
  },
  "user_first_name": "Name"
}'
```

## Request body [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/\#request-body)

Expand this\|
Collapse this

object\_idStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/#object_id)

The booking order ID.

You can find this value of the `item_id` field in the response to the [Create booking process](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-booking-process/ "") call.

ℹ️

- The minimum length is \`1\` character.
- The maximum length is \`20\` characters.

pay\_uuidStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/#pay_uuid)

The external booking payment ID in the [UUID](https://en.wikipedia.org/wiki/Universally_unique_identifier "") format.

ℹ️

- The length is `36` characters.
- Must be unique for every payment. Otherwise, the ETG will return an error.
- The value matches the pattern: `^[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}$`.

init\_uuidStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/#init_uuid)

The external booking token ID in the [UUID](https://en.wikipedia.org/wiki/Universally_unique_identifier "") format.

ℹ️

- The length is `36` characters.
- Must be unique for every payment. Otherwise, the ETG will return an error.
- The value matches the pattern: `^[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}$`.

user\_first\_nameStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/#user_first_name)

The guest first name.

ℹ️

- The minimum length is `1` character.

user\_last\_nameStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/#user_last_name)

The guest last name.

ℹ️

- The minimum length is `1` character.

cvcStringoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/#cvc)

The CVC.

ℹ️

- The length is `3` characters.

is\_cvc\_requiredBooleanrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/#is_cvc_required)

Whether the CVC is required or not.

credit\_card\_data\_coreObjectrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/#credit_card_data_core)

The credit card information.

yearStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/#year)

The valid thru year.

ℹ️

- The length is `2` characters.

card\_numberStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/#card_number)

The credit card number without spaces.

ℹ️

- The minimum length is `13` characters.
- The maximum length is `19` characters.

card\_holderStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/#card_holder)

The cardholder name.

ℹ️

- The minimum length is `1` character.

monthStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/#month)

The valid thru month.

ℹ️

- The length is `2` characters.

## Response example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/\#response-example)

```json
{
  "status": "ok"
}
```

## Errors [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/\#errors)

The `error` field has the value specified in the headers below.

### `body_error` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/\#body_error)

The passed JSON isn’t valid.

### `validation_error` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/\#validation_error)

Not all required field values are passed.

### `invalid_pay_uuid` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/\#invalid_pay_uuid)

The `invalid_pay_uuid` field value doesn’t match the pattern.

### `invalid_init_uuid` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/\#invalid_init_uuid)

The `invalid_init_uuid` field value doesn’t match the pattern.

### `invalid_month` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/\#invalid_month)

The month is invalid. Try a different one.

### `invalid_year` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/\#invalid_year)

The year is invalid. Try a different one.

### `invalid_cvc` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/\#invalid_cvc)

The credit card data is invalid. Try a different one.

### `invalid_card_number` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/\#invalid_card_number)

The credit card data is invalid. Try a different one.

### `invalid_card_holder` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/\#invalid_card_holder)

The cardholder name is invalid. Try a different one.

### `invalid_is_cvc_required` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/\#invalid_is_cvc_required)

The `is_cvc_required` field value is required.

### `luhn_algorithm_error` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/booking/create-credit-card-token/\#luhn_algorithm_error)

The credit card number hasn’t passed the [Luhn algorithm](https://en.wikipedia.org/wiki/Luhn_algorithm "") check.