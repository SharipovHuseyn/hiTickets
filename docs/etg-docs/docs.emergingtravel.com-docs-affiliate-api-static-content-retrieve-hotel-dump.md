[ETG API V3](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-dump/)

[Affiliate API](https://docs.emergingtravel.com/docs/affiliate-api/)

[Static content](https://docs.emergingtravel.com/docs/affiliate-api/static-content/)

Retrieve hotel dump

# Retrieve hotel dump

[#affiliate](https://docs.emergingtravel.com/tags/affiliate)

Sandbox Production

```
https://api-sandbox.worldota.net/api/b2b/v3/hotel/info/dump/
```

```
https://api.worldota.net/api/b2b/v3/hotel/info/dump/
```

ℹ️

**The call is required**.

The call gets the [dump](https://docs.emergingtravel.com/docs/glossary/#dump "") of all available ETG hotels as a **single archive for a single language**. The link to the archive is passed in the `url` response field. You must open the link to start the downloading. The dump format is the [Zstd](https://facebook.github.io/zstd/ "").

The ETG updates the data every week. To renew your local dump, use the [Retrieve hotel incremental dump](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-incremental-dump/ "") call.

⚠️

- The dump download link you receive from the API is temporary and will expire **1 hour after being issued**. To download the dump, you must call the API method each time to obtain a fresh, valid link.
- Any internal content such as photos, descriptions, and others **can’t be indexed**. It isn’t allowed.
- Any public content such as name, address, amenities, and policies **can be indexed**.

## Sandbox limitations [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-dump/\#limitations)

- The value of the `language` field is always set to `en`.
- The `inventory` field supports the following values: `all`, `direct`, `preferable`, and `direct_fast`.
- In the sandbox dump, the number of items is always `1000`.
- For all objects containing the `currency_code` field, its value is always `EUR`.

## Request example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-dump/\#request-example)

Sandbox Production

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api-sandbox.worldota.net/api/b2b/v3/hotel/info/dump/' \
--header 'Content-Type: application/json' \
--data '{
  "inventory": "all",
  "language": "en"
}'
```

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api.worldota.net/api/b2b/v3/hotel/info/dump/' \
--header 'Content-Type: application/json' \
--data '{
  "inventory": "all",
  "language": "en"
}'
```

## Request body [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-dump/\#request-body)

Expand this\|
Collapse this

languageStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-dump/#language)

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

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-dump/#inventory)

The hotel list to get.

ℹ️

- The possible values:
  - `all` — all available [suppliers](https://docs.emergingtravel.com/docs/glossary/#supplier-types "").
  - `direct` — [Chains](https://docs.emergingtravel.com/docs/glossary/#direct-chains ""), [Extranet](https://docs.emergingtravel.com/docs/glossary/#direct-extranet ""), [DMC](https://docs.emergingtravel.com/docs/glossary/#destination-management-company ""), [Switch](https://docs.emergingtravel.com/docs/glossary/#switch ""), [Consolidator](https://docs.emergingtravel.com/docs/glossary/#consolidator ""), [Wholesaler](https://docs.emergingtravel.com/docs/glossary/#wholesaler "").
  - `direct_fast` — [Chains](https://docs.emergingtravel.com/docs/glossary/#direct-chains ""), [Extranet](https://docs.emergingtravel.com/docs/glossary/#direct-extranet "").
  - `direct_fast_extended` — [Chains](https://docs.emergingtravel.com/docs/glossary/#direct-chains ""), [Extranet](https://docs.emergingtravel.com/docs/glossary/#direct-extranet ""), [DMC](https://docs.emergingtravel.com/docs/glossary/#destination-management-company ""), [Switch](https://docs.emergingtravel.com/docs/glossary/#switch "").
  - `preferable` — all sellable hotels that had at least one available rate in the last 6 months.
  - `top` — the 500k top hotels by their paid bookings.
- The default value is `all`.

## Response [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-dump/\#response)

Expand this\|
Collapse this

urlString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-dump/#url)

A direct link to download the dump file.

last\_updateDateTime

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-dump/#last_update)

The date and time when this dump was last updated (in UTC, [ISO 8601 format](https://www.iso.org/iso-8601-date-and-time-format.html "")).

## Response example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-dump/\#response-example)

```json
{
  "data": {
    "last_update": "2024-07-01T00:38:13Z",
    "url": "https://.../partner_feed_v3_en.jsonl.zst?..." // link valid for 1 hour
  },
  "debug": null,
  "error": null,
  "status": "ok"
}
```

## Dump file structure [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-dump/\#dump-file-structure)

The dump is a [Zstd](https://facebook.github.io/zstd/ "") archive that contains a file with a list of objects line by line:

```json
{
  "address": "Gabriele-Tergit-Promenade 19, Berlin",
  "amenity_groups": [\
    {\
      "amenities": [\
        "Common kitchen",\
        "Kitchen"\
      ]\
    }\
  ]
},
{
  "address": "Passeig De Gracia, 68, Barcelona",
  "amenity_groups": [\
    {\
      "amenities": [\
        "Common kitchen",\
        "Kitchen"\
      ]\
    }\
  ]
},
{
  "address": "Great Cumberland Place, London",
  "amenity_groups": [\
    {\
     "amenities": [\
        "Cable TV",\
        "Locker"\
      ]\
    }\
  ]
}
```

### Field details [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-dump/\#field-details)

The entire dump structure is described in the response of the [Retrieve hotel content](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#response "") call.

To decompress the archive you can use, for example, a [Zstandard plugin](https://formulae.brew.sh/formula/zstd "") or [7-zip archive manager with Zstandard](https://mcmilk.de/projects/7-Zip-zstd/ "").

## Errors [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-dump/\#errors)

The `error` field has the value specified in the headers below.

### `dump_not_ready` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-dump/\#dump_not_ready)

The dump is being updated. Try to download the archive later.