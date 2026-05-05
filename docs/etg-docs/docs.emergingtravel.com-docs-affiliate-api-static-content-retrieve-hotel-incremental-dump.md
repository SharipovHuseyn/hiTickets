[ETG API V3](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-incremental-dump/)

[Affiliate API](https://docs.emergingtravel.com/docs/affiliate-api/)

[Static content](https://docs.emergingtravel.com/docs/affiliate-api/static-content/)

Retrieve hotel incremental dump

# Retrieve hotel incremental dump

[#affiliate](https://docs.emergingtravel.com/tags/affiliate)

Sandbox Production

```
https://api-sandbox.worldota.net/api/b2b/v3/hotel/info/incremental_dump/
```

```
https://api.worldota.net/api/b2b/v3/hotel/info/incremental_dump/
```

The call gets the [dump](https://docs.emergingtravel.com/docs/glossary/#dump "") with the ETG hotels which content has changed in the previous day.

ℹ️

The dump:

- Is incremental.
- Should be updated every day.

The ETG generates **each archive for a single language**.

⚠️

- The dump download link you receive from the API is temporary and will expire **1 hour after being issued**. To download the dump, you must call the API method each time to obtain a fresh, valid link.
- **Indexing of any internal content such as photos, descriptions and others isn’t allowed.**
- Any public content such as a name, address, amenities and policies can be indexed.

## Sandbox limitations [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-incremental-dump/\#limitations)

⚠️

Use only field values, IDs, API keys, and any static content from the sandbox environment within the sandbox. **Do not use sandbox data in test or production environments, and do not mix data or configuration between different environments.**

- The value of the `language` field is always set to `en`.
- The inventory field supports the following values: `all`, `direct`, `preferable`, and `direct_fast`.
- The maximum number of items in the dump is `1000`.
- For all objects containing the `currency_code` field, its value is always `EUR`.

## Request example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-incremental-dump/\#request-example)

Sandbox Production

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api-sandbox.worldota.net/api/b2b/v3/hotel/info/incremental_dump/' \
--header 'Content-Type: application/json' \
--data '{
  "language": "en",
  "inventory": "all"
}'
```

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api.worldota.net/api/b2b/v3/hotel/info/incremental_dump/' \
--header 'Content-Type: application/json' \
--data '{
  "language": "en",
  "inventory": "all"
}'
```

## Request body [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-incremental-dump/\#request-body)

Expand this\|
Collapse this

languageStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-incremental-dump/#language)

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

inventoryStringoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-incremental-dump/#inventory)

The hotel list to get.

ℹ️

- The possible values:
  - `all` — all available [suppliers](https://docs.emergingtravel.com/docs/glossary/#supplier-types "").
  - `direct` — [Chains](https://docs.emergingtravel.com/docs/glossary/#direct-chains ""), [Extranet](https://docs.emergingtravel.com/docs/glossary/#direct-extranet ""), [DMC](https://docs.emergingtravel.com/docs/glossary/#destination-management-company ""), [Switch](https://docs.emergingtravel.com/docs/glossary/#switch ""), [Consolidator](https://docs.emergingtravel.com/docs/glossary/#consolidator ""), [Wholesaler](https://docs.emergingtravel.com/docs/glossary/#wholesaler "").
  - `direct_fast` — [Chains](https://docs.emergingtravel.com/docs/glossary/#direct-chains ""), [Extranet](https://docs.emergingtravel.com/docs/glossary/#direct-extranet "").
  - `direct_fast_extended` — [Chains](https://docs.emergingtravel.com/docs/glossary/#direct-chains ""), [Extranet](https://docs.emergingtravel.com/docs/glossary/#direct-extranet ""), [DMC](https://docs.emergingtravel.com/docs/glossary/#destination-management-company ""), [Switch](https://docs.emergingtravel.com/docs/glossary/#switch "").
  - `preferable` — all sellable hotels with availability within last 6 months.
- The default value is `all`.

## Response [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-incremental-dump/\#response)

Expand this\|
Collapse this

urlString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-incremental-dump/#url)

A direct link to download the dump file.

last\_updateDateTime

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-incremental-dump/#last_update)

The date and time when this dump was last updated (in UTC, [ISO 8601 format](https://www.iso.org/iso-8601-date-and-time-format.html "")).

## Response example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-incremental-dump/\#response-example)

```json
{
  "data": {
    "last_update": "2020-07-01T00:38:13Z",
    "url": "https://.../partner_feed_v3_en.jsonl.zst?..." // link valid for 1 hour
  },
  "debug": null,
  "error": null,
  "status": "ok"
}
```

## Errors [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-incremental-dump/\#errors)

The `error` field has the value specified in the headers below.

### `dump_not_ready` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-incremental-dump/\#dump_not_ready)

The dump is in processing. Try to send the request later.