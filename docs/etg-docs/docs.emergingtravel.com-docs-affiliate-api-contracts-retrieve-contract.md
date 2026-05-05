[ETG API V3](https://docs.emergingtravel.com/docs/affiliate-api/contracts/retrieve-contract/)

[Affiliate API](https://docs.emergingtravel.com/docs/affiliate-api/)

[Contracts](https://docs.emergingtravel.com/docs/affiliate-api/contracts/)

Retrieve contract

# Retrieve contract

[#affiliate](https://docs.emergingtravel.com/tags/affiliate)

```
https://api.worldota.net/api/b2b/v3/general/contract/data/info/
```

The call gets contracts information.

## Request example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/contracts/retrieve-contract/\#request-example)

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api.worldota.net/api/b2b/v3/general/contract/data/info/'
```

## Response [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/contracts/retrieve-contract/\#response)

Expand this\|
Collapse this

contract\_datasObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/contracts/retrieve-contract/#contract_datas)

The partner contract list.

active\_fromString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/contracts/retrieve-contract/#active_from)

The contract commencement date.

agreement\_dateString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/contracts/retrieve-contract/#agreement_date)

The contract agreement date.

agreement\_numberString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/contracts/retrieve-contract/#agreement_number)

The contract agreement number.

closing\_documents\_issuance\_typeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/contracts/retrieve-contract/#closing_documents_issuance_type)

The contract confirmatory accounting documents issuance type.

ℹ️

- The possible values:
  - `half_monthly`.
  - `monthly`.
  - `single_order`.
  - `weekly`.
  - `decadly`.

kindString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/contracts/retrieve-contract/#kind)

The contract kind.

ℹ️

- The possible values:
  - `informational-services`.
  - `agency`.
  - `services`.
  - `corp`.
  - `individual-contractor`.

legal\_entityObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/contracts/retrieve-contract/#legal_entity)

The contract legal entity information.

address\_actualString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/contracts/retrieve-contract/#address_actual)

The actual address.

address\_legalString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/contracts/retrieve-contract/#address_legal)

The legal (registered) address.

nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/contracts/retrieve-contract/#name)

The legal entity name.

taxpayer\_idString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/contracts/retrieve-contract/#taxpayer_id)

The taxpayer identification number.

terminated\_atString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/contracts/retrieve-contract/#terminated_at)

The contract termination date.

## Response example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/contracts/retrieve-contract/\#response-example)

```json
{
  "data":{
    "contract_datas":[\
      {\
        "active_from": "2018-07-02",\
        "agreement_date": "2018-06-29",\
        "agreement_number": "AFF-12980",\
        "closing_documents_issuance_type": "monthly",\
        "kind": "informational-services",\
        "legal_entity": {\
          "address_actual": "123 N Columbia Blvd",\
          "address_legal": "113 N Columbia Blvd",\
          "name": "123onetwothree",\
          "taxpayer_id": "1231231231"\
        },\
        "terminated_at": null\
      }\
    ]
  },
  "debug": null,
  "error": null,
  "status": "ok"
}
```

## Errors [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/contracts/retrieve-contract/\#errors)

The `error` field has the value specified in the headers below.

### `unauthorized` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/contracts/retrieve-contract/\#unauthorized)

The authorization error. Ensure your API key and credentials are correct.

### `unknown` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/contracts/retrieve-contract/\#unknown)

The internal ETG services’ timeout.