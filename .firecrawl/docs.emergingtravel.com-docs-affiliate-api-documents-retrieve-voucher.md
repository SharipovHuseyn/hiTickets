[ETG API V3](https://docs.emergingtravel.com/docs/affiliate-api/documents/retrieve-voucher/)

[Affiliate API](https://docs.emergingtravel.com/docs/affiliate-api/)

[Documents](https://docs.emergingtravel.com/docs/affiliate-api/documents/)

Retrieve voucher

# Retrieve voucher

[#affiliate](https://docs.emergingtravel.com/tags/affiliate)

```
https://api.worldota.net/api/b2b/v3/hotel/order/document/voucher/download/
```

The call gets the order voucher file. The file is provided in [PDF](https://en.wikipedia.org/wiki/PDF "") format.

## Request example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/documents/retrieve-voucher/\#request-example)

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api.worldota.net/api/b2b/v3/hotel/order/document/voucher/download/?data={%22partner_order_id%22%3A%22asd123%22%2C%22language%22%3A%22en%22}'
```

## Parameters [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/documents/retrieve-voucher/\#parameters)

Expand this\|
Collapse this

languageString, Queryrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/documents/retrieve-voucher/#language)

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

dateString, Queryrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/documents/retrieve-voucher/#date)

The external order ID.

ℹ️

- The minimum length is `1` character.

## Errors [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/documents/retrieve-voucher/\#errors)

The `error` field has the value specified in the headers below.

### `failed_to_generate_document` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/documents/retrieve-voucher/\#failed_to_generate_document)

The voucher is in generating. Try to request later.

### `order_not_found` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/documents/retrieve-voucher/\#order_not_found)

The order with the `partner_order_id` field value isn’t found.

### `pending` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/documents/retrieve-voucher/\#pending)

The voucher is in processing. Try to request later.

### `voucher_is_not_downloadable` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/documents/retrieve-voucher/\#voucher_is_not_downloadable)

The order is in processing. Try to request when the order will be completed and its cost will be paid.