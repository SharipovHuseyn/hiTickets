[ETG API V3](https://docs.emergingtravel.com/docs/affiliate-api/documents/retrieve-acceptance-certificate/)

[Affiliate API](https://docs.emergingtravel.com/docs/affiliate-api/)

[Documents](https://docs.emergingtravel.com/docs/affiliate-api/documents/)

Retrieve acceptance certificate

# Retrieve acceptance certificate

[#affiliate](https://docs.emergingtravel.com/tags/affiliate)

```
https://api.worldota.net/api/b2b/v3/general/document/acceptance_certificate/download/
```

The call gets the acceptance certificate file of the month. The file is provided in [PDF](https://en.wikipedia.org/wiki/PDF "") format.

## Request example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/documents/retrieve-acceptance-certificate/\#request-example)

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api.worldota.net/api/b2b/v3/general/document/acceptance_certificate/download/?data={%22date%22%3A%222020-03-31%22}'
```

## Parameters [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/documents/retrieve-acceptance-certificate/\#parameters)

Expand this\|
Collapse this

dateString, Queryrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/documents/retrieve-acceptance-certificate/#date)

The month of the acceptance certificate for generating.

## Errors [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/documents/retrieve-acceptance-certificate/\#errors)

The `error` field has the value specified in the headers below.

### `failed_to_generate_document` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/documents/retrieve-acceptance-certificate/\#failed_to_generate_document)

The acceptance certificate is in generating. Try to request later.

### `invalid_report_date` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/documents/retrieve-acceptance-certificate/\#invalid_report_date)

The `date` field value is invalid. The valid date is in the past or today.

### `not_available` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/documents/retrieve-acceptance-certificate/\#not_available)

No acceptance certificate is available for your contract. Contact your account manager to create a certificate.