[ETG API V3](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-incremental-hotel-reviews-dump/)

[Affiliate API](https://docs.emergingtravel.com/docs/affiliate-api/)

[Static content](https://docs.emergingtravel.com/docs/affiliate-api/static-content/)

Retrieve hotel reviews’ incremental dump

# Retrieve hotel reviews’ incremental dump

[#affiliate](https://docs.emergingtravel.com/tags/affiliate)

Sandbox Production

```
https://api-sandbox.worldota.net/api/b2b/v3/hotel/incremental_reviews/dump/
```

```
https://api.worldota.net/api/b2b/v3/hotel/incremental_reviews/dump/
```

The call gets the [dump](https://docs.emergingtravel.com/docs/glossary/#dump "") with the hotel reviews of the ETG clients whose reviews have been added from the previous update.

ℹ️

The dump:

- Is incremental.
- Should be updated every week.

The ETG generates **each archive for a single language**.

⚠️

- The dump download link you receive from the API is temporary and will expire **1 hour after being issued**. To download the dump, you must call the API method each time to obtain a fresh, valid link.
- The ETG can’t share the TripAdvisor reviews via the API.
- **Reviews indexing isn’t allowed.**

## Sandbox limitations [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-incremental-hotel-reviews-dump/\#limitations)

⚠️

Use only field values, IDs, API keys, and any static content from the sandbox environment within the sandbox. **Do not use sandbox data in test or production environments, and do not mix data or configuration between different environments.**

- The value of the `language` field is always set to `en`.
- The maximum number of items in the dump is `1000`.
- For all objects containing the `currency_code` field, its value is always `EUR`.

## Request example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-incremental-hotel-reviews-dump/\#request-example)

Sandbox Production

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api-sandbox.worldota.net/api/b2b/v3/hotel/incremental_reviews/dump/' \
--header 'Content-Type: application/json' \
--data '{
  "language": "en"
}'
```

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api.worldota.net/api/b2b/v3/hotel/incremental_reviews/dump/' \
--header 'Content-Type: application/json' \
--data '{
  "language": "en"
}'
```

## Request body [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-incremental-hotel-reviews-dump/\#request-body)

Expand this\|
Collapse this

languageStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-incremental-hotel-reviews-dump/#language)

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

## Response [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-incremental-hotel-reviews-dump/\#response)

Expand this\|
Collapse this

urlString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-incremental-hotel-reviews-dump/#url)

A direct link to download the dump file.

last\_updateDateTime

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-incremental-hotel-reviews-dump/#last_update)

The date and time when this dump was last updated (in UTC, [ISO 8601 format](https://www.iso.org/iso-8601-date-and-time-format.html "")).

## Response example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-incremental-hotel-reviews-dump/\#response-example)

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

## Errors [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-incremental-hotel-reviews-dump/\#errors)

The `error` field has the value specified in the headers below.

### `dump_not_ready` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-incremental-hotel-reviews-dump/\#dump_not_ready)

The dump is in processing. Try to send the request later.