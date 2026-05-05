[ETG API V3](https://docs.emergingtravel.com/docs/affiliate-api/endpoints/retrieve-endpoints/)

[Affiliate API](https://docs.emergingtravel.com/docs/affiliate-api/)

[Endpoints](https://docs.emergingtravel.com/docs/affiliate-api/endpoints/)

Retrieve endpoints

# Retrieve endpoints

Sandbox Production

```
https://api-sandbox.worldota.net/api/b2b/v3/overview/
```

```
https://api.worldota.net/api/b2b/v3/overview/
```

The call gets the list of the ETG API endpoints to which your API key has permission.

ℹ️

- Increasing limits is possible for a live key after separate approval, depending on the expected sales volume. Please contact our API support team for this.
- Limits are increased only after certification is completed.

## Sandbox limitations [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/endpoints/retrieve-endpoints/\#limitations)

⚠️

Use only field values, IDs, API keys, and any static content from the sandbox environment within the sandbox. **Do not use sandbox data in test or production environments, and do not mix data or configuration between different environments.**

Not every call is supported. The available call list depends on a sandbox API key.

## Request example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/endpoints/retrieve-endpoints/\#request-example)

Sandbox Production

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api-sandbox.worldota.net/api/b2b/v3/overview/'
```

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api.worldota.net/api/b2b/v3/overview/'
```

## Response [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/endpoints/retrieve-endpoints/\#response)

Expand this\|
Collapse this

endpointString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/endpoints/retrieve-endpoints/#endpoint)

The endpoint URI.

is\_activeBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/endpoints/retrieve-endpoints/#is_active)

Whether the endpoint is active or not.

is\_debug\_modeBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/endpoints/retrieve-endpoints/#is_debug_mode)

Whether the debug mode is available or not.

is\_limitedBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/endpoints/retrieve-endpoints/#is_limited)

Whether the endpoint has a limit for the request in seconds or not.

requests\_numberInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/endpoints/retrieve-endpoints/#requests_number)

The maximum number of requests that can be executed within seconds specified in the `seconds_number` field.

seconds\_numberInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/endpoints/retrieve-endpoints/#seconds_number)

The number of seconds within the request can be executed. Shouldn’t exceed the value of the `requests_number` field.

## Response example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/endpoints/retrieve-endpoints/\#response-example)

```json
{
  "data": [\
    {\
      "endpoint": "api/b2b/v3/hotel/incremental_reviews/dump/",\
      "is_active": true,\
      "is_debug_mode": false,\
      "is_limited": true,\
      "requests_number": 100,\
      "seconds_number": 86400\
    },\
    {\
      "endpoint": "api/b2b/v3/general/contract/data/info/",\
      "is_active": true,\
      "is_debug_mode": false,\
      "is_limited": true,\
      "requests_number": 30,\
      "seconds_number": 60\
    },\
    {\
      "endpoint": "api/b2b/v3/ordergroup/create/",\
      "is_active": true,\
      "is_debug_mode": false,\
      "is_limited": true,\
      "requests_number": 30,\
      "seconds_number": 60\
    },\
    {\
      "endpoint": "api/b2b/v3/ordergroup/order/add/",\
      "is_active": true,\
      "is_debug_mode": false,\
      "is_limited": true,\
      "requests_number": 30,\
      "seconds_number": 60\
    },\
    {\
      "endpoint": "api/b2b/v3/ordergroup/order/remove/",\
      "is_active": true,\
      "is_debug_mode": false,\
      "is_limited": true,\
      "requests_number": 30,\
      "seconds_number": 60\
    },\
    {\
      "endpoint": "api/b2b/v3/ordergroup/disband/",\
      "is_active": true,\
      "is_debug_mode": false,\
      "is_limited": true,\
      "requests_number": 30,\
      "seconds_number": 60\
    },\
    {\
      "endpoint": "api/b2b/v3/ordergroup/info/",\
      "is_active": true,\
      "is_debug_mode": false,\
      "is_limited": true,\
      "requests_number": 30,\
      "seconds_number": 60\
    }\
  ],
  "debug": null,
  "error": null,
  "status": "ok"
}
```