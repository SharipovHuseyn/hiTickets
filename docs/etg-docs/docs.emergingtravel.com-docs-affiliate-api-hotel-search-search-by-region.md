[ETG API V3](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/)

[Affiliate API](https://docs.emergingtravel.com/docs/affiliate-api/)

[Hotel search](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/)

Search by region

# Search by region

[#affiliate](https://docs.emergingtravel.com/tags/affiliate)

Sandbox Production

```
https://api-sandbox.worldota.net/api/b2b/v3/search/serp/region/
```

```
https://api.worldota.net/api/b2b/v3/search/serp/region/
```

The call gets hotels’ rates by the [SERP mechanism](https://docs.emergingtravel.com/docs/glossary/#search-engine-results-page "") and the given region.

⚠️

- Let users choose the rates from this call response isn’t recommended.
- A full match with a response from the [Retrieve hotelpage](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/ "") request isn’t expected.

## Sandbox limitations [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#limitations)

⚠️

Use only field values, IDs, API keys, and any static content from the sandbox environment within the sandbox. **Do not use sandbox data in test or production environments, and do not mix data or configuration between different environments.**

- The input value for the `language` field is ignored; it is always set to `en`.
- The possible values for the `region_id` field are: `2011`, `2395`, `2734`, and `6053839`.
- The value of the `currency` field is always set to `USD`.
- The maximum number of items in `hotels.rates` is `5`.
- The following fields are not supported:
  - `hotels.rates.payment_options.payment_types.cancellation_penalties.policies.commission_info.charge.amount_gross`
  - `hotels.rates.payment_options.payment_types.cancellation_penalties.policies.commission_info.charge.amount_commission`
- Internal search errors are not supported.

## Request example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#request-example)

Sandbox Production

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api-sandbox.worldota.net/api/b2b/v3/search/serp/region/' \
--header 'Content-Type: application/json' \
--data '{
  "checkin": "2026-10-22",
  "checkout": "2026-10-25",
  "residency": "gb",
  "language": "en",
  "guests": [\
    {\
      "adults": 2,\
      "children": []\
    }\
  ],
  "region_id": 6053839,
  "currency": "EUR",
  "filter": {
    "star_rating": [],
    "kind": [],
    "meal_type": [\
      "all-inclusive"\
    ]
  }
}'
```

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api.worldota.net/api/b2b/v3/search/serp/region/' \
--header 'Content-Type: application/json' \
--data '{
  "checkin": "2026-10-22",
  "checkout": "2026-10-25",
  "residency": "gb",
  "language": "en",
  "guests": [\
    {\
      "adults": 2,\
      "children": []\
    }\
  ],
  "region_id": 6053839,
  "currency": "EUR",
  "filter": {
    "star_rating": [],
    "kind": [],
    "meal_type": [\
      "all-inclusive"\
    ]
  }
}'
```

## Request body [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#request-body)

Expand this\|
Collapse this

checkinStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#checkin)

The check-in date. The value must be not later than 730 days from the day when the request is made.

checkoutStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#checkout)

The check-out date. The value must be not later than 30 days from the checkin field value.

currencyStringoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#currency)

The currency of all rooms’ prices.

If passed, the `show_amount` and `show_currency_amount` fields will have the currency of this field.

ℹ️

- The default value is the contract currency for prepaid rates.

hotels\_limitIntoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#hotels_limit)

The maximum number of the available hotels in the response.

languageStringoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#language)

The hotel data language.

ℹ️

- The default value is the contract language.
- The possible values:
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
  - `no` — Norwegian.
  - `pl` — Polish.
  - `pt` — Portuguese.
  - `pt_PT` — Portuguese (Portugal).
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

region\_idIntrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#region_id)

The region ID.

residencyStringrequired or optional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#residency)

The guests’ citizenship in the [ISO 3166-1 alpha-2](https://en.wikipedia.org/wiki/ISO_3166-1_alpha-2 "") format.

Use this field if there are doubts regarding the country or the hotel policy towards citizens.

ℹ️

The possible values:

- `ad` — Andorra.
- `ae` — United Arab Emirates.
- `af` — Afghanistan.
- `ag` — Antigua and Barbuda.
- `ai` — Anguilla.
- `al` — Albania.
- `am` — Armenia.
- `ao` — Angola.
- `aq` — Antarctica.
- `ar` — Argentina.
- `as` — American Samoa.
- `at` — Austria.
- `au` — Australia.
- `aw` — Aruba.
- `ax` — Åland Islands.
- `az` — Azerbaijan.
- `ba` — Bosnia and Herzegovina.
- `bb` — Barbados.
- `bd` — Bangladesh.
- `be` — Belgium.
- `bf` — Burkina Faso.
- `bg` — Bulgaria.
- `bh` — Bahrain.
- `bi` — Burundi.
- `bj` — Benin.
- `bl` — Saint Barthélemy.
- `bm` — Bermuda.
- `bn` — Brunei Darussalam.
- `bo` — Bolivia.
- `bq` — Bonaire, Sint Eustatius and Saba.
- `br` — Brazil.
- `bs` — Bahamas.
- `bt` — Bhutan.
- `bv` — Bouvet Island.
- `bw` — Botswana.
- `by` — Belarus.
- `bz` — Belize.
- `ca` — Canada.
- `cc` — Cocos (Keeling) Islands.
- `cd` — Democratic Republic of the Congo, also known as Congo-Kinshasa.
- `cf` — Central African Republic.
- `cg` — The Republic of the Congo, also known as Congo-Brazzaville.
- `ch` — Switzerland.
- `ci` — Côte d’Ivoire.
- `ck` — Cook Islands.
- `cl` — Chile.
- `cm` — Cameroon.
- `cn` — China.
- `co` — Colombia.
- `cr` — Costa Rica.
- `cu` — Cuba.
- `cv` — Cabo Verde.
- `cw` — Curaçao.
- `cx` — Christmas Island.
- `cy` — Cyprus.
- `cz` — Czechia.
- `de` — Germany.
- `dj` — Djibouti.
- `dk` — Denmark.
- `dm` — Dominica.
- `do` — Dominican Republic.
- `dz` — Algeria.
- `ec` — Ecuador.
- `ee` — Estonia.
- `eg` — Egypt.
- `eh` — Western Sahara.
- `er` — Eritrea.
- `es` — Spain.
- `et` — Ethiopia.
- `fi` — Finland.
- `fj` — Fiji.
- `fk` — Falkland Islands (Malvinas).
- `fm` — Micronesia.
- `fo` — Faroe Islands.
- `fr` — France.
- `ga` — Gabon.
- `gb` — United Kingdom of Great Britain and Northern Ireland.
- `gd` — Grenada.
- `ge` — Georgia.
- `gf` — French Guiana.
- `gg` — Guernsey.
- `gh` — Ghana.
- `gi` — Gibraltar.
- `gl` — Greenland.
- `gm` — Gambia.
- `gn` — Guinea.
- `gp` — Guadeloupe.
- `gq` — Equatorial Guinea.
- `gr` — Greece.
- `gs` — South Georgia and the South Sandwich Islands.
- `gt` — Guatemala.
- `gu` — Guam.
- `gw` — Guinea-Bissau.
- `gy` — Guyana.
- `hk` — Hong Kong.
- `hm` — Heard Island and McDonald Islands.
- `hn` — Honduras.
- `hr` — Croatia.
- `ht` — Haiti.
- `hu` — Hungary.
- `id` — Indonesia.
- `ie` — Ireland.
- `il` — Israel.
- `im` — Isle of Man.
- `in` — India.
- `io` — British Indian Ocean Territory.
- `iq` — Iraq.
- `ir` — Iran.
- `is` — Iceland.
- `it` — Italy.
- `je` — Bailiwick of Jersey.
- `jm` — Jamaica.
- `jo` — Jordan.
- `jp` — Japan.
- `ke` — Kenya.
- `kg` — Kyrgyzstan.
- `kh` — Cambodia.
- `ki` — Kiribati.
- `km` — Comoros.
- `kn` — Saint Kitts and Nevis.
- `kp` — North Korea.
- `kr` — South Korea.
- `kw` — Kuwait.
- `ky` — Cayman Islands.
- `kz` — Kazakhstan.
- `la` — Laos.
- `lb` — Lebanon.
- `lc` — Saint Lucia.
- `li` — Liechtenstein.
- `lk` — Sri Lanka.
- `lr` — Liberia.
- `ls` — Lesotho.
- `lt` — Lithuania.
- `lu` — Luxembourg.
- `lv` — Latvia.
- `ly` — Libya.
- `ma` — Morocco.
- `mc` — Monaco.
- `md` — Moldova.
- `me` — Montenegro.
- `mf` — Saint Martin.
- `mg` — Madagascar.
- `mh` — Marshall Islands.
- `mk` — North Macedonia.
- `ml` — Mali.
- `mm` — Myanmar.
- `mn` — Mongolia.
- `mo` — Macao.
- `mp` — Northern Mariana Islands.
- `mq` — Martinique.
- `mr` — Mauritania.
- `ms` — Montserrat.
- `mt` — Malta.
- `mu` — Mauritius.
- `mv` — Maldives.
- `mw` — Malawi.
- `mx` — Mexico.
- `my` — Malaysia.
- `mz` — Mozambique.
- `na` — Namibia.
- `nc` — New Caledonia.
- `ne` — Niger.
- `nf` — Norfolk Island.
- `ng` — Nigeria.
- `ni` — Nicaragua.
- `nl` — Netherlands.
- `no` — Norway.
- `np` — Nepal.
- `nr` — Nauru.
- `nu` — Niue.
- `nz` — New Zealand.
- `om` — Oman.
- `pa` — Panama.
- `pe` — Peru.
- `pf` — French Polynesia.
- `pg` — Papua New Guinea.
- `ph` — Philippines.
- `pk` — Pakistan.
- `pl` — Poland.
- `pm` — Saint Pierre and Miquelon.
- `pn` — Pitcairn.
- `pr` — Puerto Rico.
- `ps` — Palestine.
- `pt` — Portugal.
- `pw` — Palau.
- `py` — Paraguay.
- `qa` — Qatar.
- `re` — Réunion.
- `ro` — Romania.
- `rs` — Serbia.
- `ru` — Russian Federation.
- `rw` — Rwanda.
- `sa` — Saudi Arabia.
- `sb` — Solomon Islands.
- `sc` — Seychelles.
- `sd` — Sudan.
- `se` — Sweden.
- `sg` — Singapore.
- `sh` — Saint Helena, Ascension and Tristan da Cunha.
- `si` — Slovenia.
- `sj` — Svalbard and Jan Mayen.
- `sk` — Slovakia.
- `sl` — Sierra Leone.
- `sm` — San Marino.
- `sn` — Senegal.
- `so` — Somalia.
- `sr` — Suriname.
- `ss` — South Sudan.
- `st` — Sao Tome and Principe.
- `sv` — El Salvador.
- `sx` — Sint Maarten.
- `sy` — Syrian Arab Republic.
- `sz` — Eswatini.
- `tc` — Turks and Caicos Islands.
- `td` — Chad.
- `tf` — French Southern Territories.
- `tg` — Togo.
- `th` — Thailand.
- `tj` — Tajikistan.
- `tk` — Tokelau.
- `tl` — Timor-Leste.
- `tm` — Turkmenistan.
- `tn` — Tunisia.
- `to` — Tonga.
- `tr` — Turkey.
- `tt` — Trinidad and Tobago.
- `tv` — Tuvalu.
- `tw` — Taiwan.
- `tz` — Tanzania.
- `ua` — Ukraine.
- `ug` — Uganda.
- `um` — United States Minor Outlying Islands.
- `us` — United States of America.
- `uy` — Uruguay.
- `uz` — Uzbekistan.
- `va` — Holy See.
- `vc` — Saint Vincent and the Grenadines.
- `ve` — Venezuela.
- `vg` — Virgin Islands (British).
- `vi` — Virgin Islands (U.S.).
- `vn` — Vietnam.
- `vu` — Vanuatu.
- `wf` — Wallis and Futuna.
- `ws` — Samoa.
- `xk` — Kosovo.
- `ye` — Yemen.
- `yt` — Mayotte.
- `za` — South Africa.
- `zm` — Zambia.
- `zw` — Zimbabwe.

timeoutFloatoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#timeout)

The maximum amount of time in seconds within which searching for rates will be executed.

ℹ️

- The maximum value is `100`.

guests\[Object\]required

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#guests)

The list of guests in the rooms.

ℹ️

- One list item represents one room.

- The maximum number of guests per room is `10`:
  - Maximum number of adults per room is `6`.
  - Maximum number of children per room is `4`.
- The maximum number of rooms per request is `9`.

- The multiroom search:


  - Each request should have from `2` to `9` rooms.
  - A request may contain rooms with different number of guests.
  - Once the request is sent, you can’t:
    - Change the number of guests or rooms.
    - Cancel one of the guests or rooms.

The ETG API returns rooms suitable for the maximum number of the requested guests.

adultsIntrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#adults)

The number of adult guests in one room.

ℹ️

- The minimum value is `1`.
- The maximum value is `6`.

children\[Int\]optional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#children)

The age list of the children who will stay in the room.

ℹ️

- The maximum age per child is `17` years.
- The maximum number of children in the room is `4`.

filter\[Object\]optional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#filter)

Filter parameters for the search request. Allows you to specify additional conditions to refine the search results. Each field represents a particular filter criterion.

star\_rating\[Int\]optional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#star_rating)

The hotel rating on a scale from `1` to `5`. Has the `0` value for no available rating.

ℹ️

The list of possible `star_rating` field values is obtained from the call [Retrieve filter values](https://docs.emergingtravel.com/docs/content-api/retrieve-filter-values/#star_rating "").

kind\[String\]optional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#kind)

The hotel type.

ℹ️

The list of possible `kind` field values is obtained from the call [Retrieve filter values](https://docs.emergingtravel.com/docs/content-api/retrieve-filter-values/#kind "").

meal\_typeStringoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#meal_type)

Meal type included in the rate. You can specify multiple values to return rates that match any of the provided meal types.

ℹ️

The list of possible `meal_type` field values is obtained from the call [Retrieve hotel static data](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-static-data/#meals "").

price\_fromIntoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#price_from)

Minimum rate price. The value must be an integer greater than `0` and less than the value of `price_to`.

Filtering is applied to rate prices in the search currency (`show_amount`).

price\_toIntoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#price_to)

Maximum rate price. The value must be an integer greater than `0` and greater than the value of `price_from`.

Filtering is applied to rate prices in the search currency (`show_amount`).

## Response [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#response)

Expand this\|
Collapse this

total\_hotelsInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#total_hotels)

The total number of unique hotels.

hotels\[Object\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#hotels)

The list of hotels and their rates.

idString

deprecated

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#id)

The unique hotel ID in the legacy string format.

ℹ️

- Either this field or the `hid` field is required.

hidInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#hid)

The unique hotel ID in the new numeric format.

ℹ️

- Each ID is an integer no longer than 10 digits.
- We are gradually migrating all clients to use this format.

rates\[Object\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#rates)

The list of available hotel rates.

allotmentInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#allotment)

The number of rooms available for the rate.

amenities\_data\[String\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#amenities_data)

The room amenity list.

To get all available room amenities and their definitions, use the `room_amenities` field from the [Retrieve hotel static data](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-static-data/ "") call.

any\_residencyBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#any_residency)

Whether the rate is allowed to be booked by the guest with any kind of residency or not.

Use it if you don’t collect the guests’ residency.

search\_hashString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#search_hash)

The unique search rate ID used to identify the selected rate.

ℹ️

- Use this value in the `hash` field of the [Prebook rate from search step](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/prebook-rate-from-search-step/ "") call.
- The value lifetime is 38 minutes after you have got the rate from the search results.
- If an outdated or invalid hash is used, an error will be returned.

daily\_prices\[String\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#daily_prices)

The list of daily rate prices breakdown in the request currency.

depositObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#deposit)

The deposit information of the order.

Has a value if the rate `payment_types.type` field has the `hotel` value.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#amount)

The deposit amount in the currency specified by the `currency_code` field.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#currency_code)

The deposit amount currency code. Is the same as the charged (hotel) currency code.

is\_refundableBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#is_refundable)

Whether the deposit is refundable or not.

match\_hashString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#match_hash)

The `match_hash` field of the rate from the call made by the SERP mechanism.

Use this field if you are:

- Showing rates to the users from the call made by the [SERP mechanism](https://docs.emergingtravel.com/docs/glossary/#search-engine-results-page "").
- Making a booking from these rates.
- Using this call response as actual data on the rate.
- Using this call response to actualize the exact rate from the calls made by the SERP mechanism.

Usage of this field can help the ETG collect analytics for SERP-HP matching.

mealString

deprecated

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#meal)

⚠️

Use the `meal_data` field instead.

The meal type.

If there is no meal type provided by the rate source, the `nomeal` value is returned.

To get all available meals and their definitions, use the `meals` field from the [Retrieve hotel static data](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-static-data/ "") call.

meal\_dataObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#meal_data)

The rate meals information.

valueString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#value)

The meal type in the rate.

To get all available meal types and their definitions, use the `meals` field from the [Retrieve hotel static data](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-static-data/ "") call.

Has the `nomeal` value if no meal type is provided.

has\_breakfastBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#has_breakfast)

Whether breakfast is included to the rate or not.

no\_child\_mealBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#no_child_meal)

Whether the children meal is absent in the rate or not.

no\_showObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#no_show)

The no-show penalty information.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#amount)

The no-show penalty amount in the currency specified by the `currency_code` field.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#currency_code)

The no-show penalty amount currency code. Is the same as the charged (hotel) currency code.

from\_timeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#from_time)

The time in the hotel timezone from which the no-show penalty is charged, in `HH:MM:SS` format (24-hour).

payment\_optionsObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#payment_options)

The accepted payment options with the specified amount to be charged.

For a booking, this amount in the requested currency should be paid.

payment\_typesString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#payment_types)

The list with accepted payment options.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#amount)

The amount to be charged for the booking in the contract currency code.

byString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#by)

Whether the booking can be paid by a card or not.

ℹ️

- The possible values:
  - `credit_card`
  - `null`

cancellation\_penaltiesString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#cancellation_penalties)

The cancellation rules and commission information.

free\_cancellation\_beforeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#free_cancellation_before)

The date and time when the free cancellation policy expires.

Has the `null` value, if there is no free cancellation.

The timezone is in UTC±0.

policiesString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#policies)

The cancellation policies breakdown by periods.

amount\_chargeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#amount_charge)

The cancellation penalty amount in the contract currency.

amount\_showString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#amount_show)

The cancellation penalty amount in the request currency.

end\_atString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#end_at)

The date and time when this cancellation policy expires.

Has the `null` value, if it is in the time from the `start_at` field value till check-in.

If the `start_at` and `end_at` fields have the `null` value, this particular cancellation policy:

- Has no time restrictions.
- Is in effect all the time.

The timezone is in UTC±0.

start\_atString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#start_at)

The date and time when this cancellation policy takes effect.

Has the `null` value, if it is in effect till the `end_at` field value.

The timezone is in UTC±0.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#currency_code)

The amount currency code. Is the same as the charged (contract) currency code.

ℹ️

If the `payment_types` is `hotel`, the hotel `currency_code` will be used here.

is\_need\_credit\_card\_dataBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#is_need_credit_card_data)

Whether the credit card information is needed or not.

is\_need\_cvcBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#is_need_cvc)

Whether the CVC is needed or not.

typeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#type)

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

show\_amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#show_amount)

The rate price in the request currency code of this object `show_currency_code` field value.

Isn’t necessarily the sum in the charged or payment currency code.

show\_currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#show_currency_code)

The currency code in the request body.

tax\_dataObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#tax_data)

The tax information.

taxesObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#taxes)

The taxes list.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#amount)

The tax amount in the currency specified by the `currency_code` field.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#currency_code)

The tax amount currency code in the [ISO 4217](https://en.wikipedia.org/wiki/ISO_4217 "") format.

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

included\_by\_supplierBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#included_by_supplier)

Whether the tax is included by the supplier or not.

When it has:

- The `false` value, the tax is supposed to be paid at the hotel in this object currency.
- The `true` value, the tax is included in the price.

nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#name)

The ETG tax ID.

To get all available tax IDs and their definitions, use the `taxes` field from the [Retrieve hotel static data](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-static-data/ "") call.

rg\_extObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#rg_ext)

The hotel room type.

Use this field to get extra data on the room from the hotel static data. For example, room images, descriptions.

balconyInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#balcony)

Whether there is a balcony or not.

ℹ️

The possible values:

- `0` — no balcony.
- `1` — a balcony.

bathroomInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#bathroom)

The room bathroom information.

ℹ️

The possible values:

- `0` — undefined.
- `1` — a shared bathroom.
- `2` — a private bathroom.
- `3` — an external private bathroom.

beddingInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#bedding)

The room bedding information.

ℹ️

The possible values:

- `0` — undefined.
- `1` — a bunk bed.
- `2` — a single bed.
- `3` — a double bed.
- `4` — a twin bed.
- `7` — multiple beds.

bedroomsInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#bedrooms)

The bedroom number.

ℹ️

The possible values:

- `0` — undefined.
- `1` — 1 bedroom.
- `2` — 2 bedrooms.
- `3` — 3 bedrooms.
- `4` — 4 bedrooms.
- `5` — 5 bedrooms.
- `6` — 6 bedrooms.

capacityInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#capacity)

The maximum number of main bed places without additional charges and excluding extra beds, cots, etc.

ℹ️

The possible values:

- `0` — undefined.
- `1` — single.
- `2` — double.
- `3` — triple.
- `4` — quadruple.
- `5` — quintuple.
- `6` — sextuplet.

classInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#class)

The room class information.

ℹ️

The possible values:

- `0` — run of house.
- `1` — dorm.
- `2` — capsule.
- `3` — room.
- `4` — junior suite.
- `5` — suite.
- `6` — apartment.
- `7` — studio.
- `8` — villa.
- `9` — cottage.
- `17` — bungalow.
- `18` — chalet.
- `19` — camping.
- `20` — tent.

clubInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#club)

Whether it is a club room or not.

ℹ️

The possible values:

- `0` — not a club room.
- `1` — a club room.

familyInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#family)

Whether it is a family room or not.

ℹ️

The possible values:

- `0` — not a family room.
- `1` — a family room.

floorInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#floor)

The room floor Information.

ℹ️

The possible values:

- `0` — undefined.
- `1` — a penthouse floor.
- `2` — a duplex floor.
- `3` — a basement floor.
- `4` — an attic floor.

qualityInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#quality)

The room quality information.

ℹ️

The possible values:

- `0` — undefined.
- `1` — economy.
- `2` — standard.
- `3` — comfort.
- `4` — business.
- `5` — superior.
- `6` — deluxe.
- `7` — premier.
- `8` — executive.
- `9` — presidential.
- `17` — premium.
- `18` — classic.
- `19` — ambassador.
- `20` — grand.
- `21` — luxury.
- `22` — platinum.
- `23` — prestige.
- `24` — privilege.
- `25` — royal.

sexInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#sex)

The room gender restrictions.

ℹ️

The possible values:

- `0` — undefined.
- `1` — male.
- `2` — female.
- `3` — mixed.

viewInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#view)

The room view information.

ℹ️

The possible values:

- `0` — undefined.
- `1` — bay view.
- `2` — bosphorus view.
- `3` — burj-khalifa view.
- `4` — canal view.
- `5` — city view.
- `6` — courtyard view.
- `7` — dubai-marina view.
- `8` — garden view.
- `9` — golf view.
- `17` — harbour view.
- `18` — inland view.
- `19` — kremlin view.
- `20` — lake view.
- `21` — land view.
- `22` — mountain view.
- `23` — ocean view.
- `24` — panoramic view.
- `25` — park view.
- `26` — partial-ocean view.
- `27` — partial-sea view.
- `28` — partial view.
- `29` — pool view.
- `30` — river view.
- `31` — sea view.
- `32` — sheikh-zayed view.
- `33` — street view.
- `34` — sunrise view.
- `35` — sunset view.
- `36` — water view.
- `37` — with view.
- `38` — beachfront.
- `39` — ocean front.
- `40` — sea front.

room\_data\_transObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#room_data_trans)

The room information in the request language.

bathroomString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#bathroom)

The room bathroom information.

Has the `null` value, if it is a private bathroom.

bedding\_typeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#bedding_type)

The room bedding information.

main\_nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#main_name)

The room name.

main\_room\_typeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#main_room_type)

The room type.

misc\_room\_typeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#misc_room_type)

The room additional information.

legal\_infoObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#legal_info)

The hotel and service provider legal information.

ℹ️

The information provided depends on the supplier of the specific rate.

Has the value different from `null` for only countries where it is mandatory to have this information.

Has the `null` value for the calls made by the [SERP mechanism](https://docs.emergingtravel.com/docs/glossary/#search-engine-results-page "").

hotelObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#hotel)

The hotel legal information.

nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#name)

The hotel legal name.

addressString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#address)

The hotel legal address.

taxpayer\_numberString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#taxpayer_number)

The Taxpayer Personal Identification Number (INN) of the hotel.

ℹ️

- The length is `10` characters.

state\_registration\_numberString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#state_registration_number)

The State Registration Number for Companies (OGRN) of the hotel.

ℹ️

- The length is `13` characters.

work\_timeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#work_time)

The hotel legal address working hours.

providerObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#provider)

The service provider legal information.

nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#name)

The service provider legal name.

addressString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#address)

The service provider legal address.

taxpayer\_numberString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#taxpayer_number)

The Taxpayer Personal Identification Number (INN) of the service provider.

ℹ️

- The length is `10` characters.

state\_registration\_numberString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#state_registration_number)

The State Registration Number for Companies (OGRN) of the service provider.

ℹ️

- The length is `13` characters.

is\_packageBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#is_package)

Rates marked with `is_package = true` should be sold as a part of package, and the price for the hotel should not be shown separately.

room\_nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#room_name)

The room name in the request language.

room\_name\_infoObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#room_name_info)

The optional object that may help to resolve certain matching problems. To get access to the object, contact your account manager.

serp\_filters\[String\]

deprecated

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/#serp_filters)

The list of hotel amenities. Accepts a list of limited hotel amenities of amenity values. This limit is not stable and may vary between different rates within the same hotel — some values may be applicable for one rate but not considered for another.

ℹ️

Supported values:

- has\_airport\_transfer.
- has\_parking.
- air-conditioning.
- has\_internet.
- has\_breakfast.

## Response example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#response-example)

```json
{
  "data": {
    "hotels": [\
      {\
        "id": "moevenpick_hotel_jumeirah_beach",\
        "hid": 7459783,\
        "rates": [\
          {\
            "match_hash": "m-5bfdc723-7699-564a-861b-bb9fb2779ad5",\
            "search_hash": null,\
            "daily_prices": [\
              "413.67",\
              "413.67",\
              "413.67"\
            ],\
            "meal": "all-inclusive",\
            "meal_data": {\
              "value": "all-inclusive",\
              "has_breakfast": true,\
              "no_child_meal": false\
            },\
            "payment_options": {\
              "payment_types": [\
                {\
                  "amount": "112290.00",\
                  "show_amount": "1241.00",\
                  "currency_code": "INR",\
                  "show_currency_code": "EUR",\
                  "by": "credit_card",\
                  "is_need_credit_card_data": true,\
                  "is_need_cvc": true,\
                  "type": "now",\
                  "tax_data": {\
                    "taxes": [\
                      {\
                        "name": "city_tax",\
                        "included_by_supplier": false,\
                        "amount": "60.00",\
                        "currency_code": "AED"\
                      },\
                      {\
                        "name": "occupancy_tax",\
                        "included_by_supplier": true,\
                        "amount": "70.61",\
                        "currency_code": "EUR"\
                      },\
                      {\
                        "name": "service_fee",\
                        "included_by_supplier": true,\
                        "amount": "111.21",\
                        "currency_code": "EUR"\
                      },\
                      {\
                        "name": "vat",\
                        "included_by_supplier": true,\
                        "amount": "50.44",\
                        "currency_code": "EUR"\
                      }\
                    ]\
                  },\
                  "cancellation_penalties": {\
                    "policies": [\
                      {\
                        "start_at": null,\
                        "end_at": "2026-10-12T08:00:00",\
                        "amount_charge": "0.00",\
                        "amount_show": "0.00"\
                      },\
                      {\
                        "start_at": "2026-10-12T08:00:00",\
                        "end_at": null,\
                        "amount_charge": "112290.00",\
                        "amount_show": "1241.00"\
                      }\
                    ],\
                    "free_cancellation_before": "2026-10-12T08:00:00"\
                  }\
                }\
              ]\
            },\
            "rg_ext": {\
              "class": 3,\
              "quality": 5,\
              "sex": 0,\
              "bathroom": 2,\
              "bedding": 3,\
              "family": 0,\
              "capacity": 2,\
              "club": 0,\
              "bedrooms": 0,\
              "balcony": 1,\
              "view": 0,\
              "floor": 0\
            },\
            "room_name": "Superior Double room with balcony (full double bed) (bed type is subject to availability)",\
            "room_name_info": null,\
            "serp_filters": [\
              "has_bathroom"\
            ],\
            "allotment": 1,\
            "amenities_data": [\
              "non-smoking",\
              "not-guaranteed"\
            ],\
            "any_residency": false,\
            "deposit": null,\
            "no_show": null,\
            "room_data_trans": {\
              "main_room_type": "Superior Double room with balcony",\
              "main_name": "Superior Double room with balcony",\
              "bathroom": null,\
              "bedding_type": "full double bed",\
              "misc_room_type": "bed type is subject to availability"\
            },\
            "legal_info": null,\
            "is_package": false\
          }\
        ]\
      },\
      {\
        "id": "viceroy_palm_jumeirah_dubai",\
        "hid": 8663182,\
        "rates": [\
          {\
            "match_hash": "m-9e2436ca-0e31-5af7-b6e5-e9ae08704277",\
            "search_hash": null,\
            "daily_prices": [\
              "722.00",\
              "722.00",\
              "722.00"\
            ],\
            "meal": "all-inclusive",\
            "meal_data": {\
              "value": "all-inclusive",\
              "has_breakfast": true,\
              "no_child_meal": false\
            },\
            "payment_options": {\
              "payment_types": [\
                {\
                  "amount": "195914.00",\
                  "show_amount": "2166.00",\
                  "currency_code": "INR",\
                  "show_currency_code": "EUR",\
                  "by": "credit_card",\
                  "is_need_credit_card_data": true,\
                  "is_need_cvc": true,\
                  "type": "now",\
                  "tax_data": {\
                    "taxes": [\
                      {\
                        "name": "city_tax",\
                        "included_by_supplier": false,\
                        "amount": "60.00",\
                        "currency_code": "AED"\
                      },\
                      {\
                        "name": "occupancy_tax",\
                        "included_by_supplier": true,\
                        "amount": "123.24",\
                        "currency_code": "EUR"\
                      },\
                      {\
                        "name": "service_fee",\
                        "included_by_supplier": true,\
                        "amount": "194.11",\
                        "currency_code": "EUR"\
                      },\
                      {\
                        "name": "vat",\
                        "included_by_supplier": true,\
                        "amount": "88.03",\
                        "currency_code": "EUR"\
                      }\
                    ]\
                  },\
                  "cancellation_penalties": {\
                    "policies": [\
                      {\
                        "start_at": null,\
                        "end_at": "2026-09-29T06:00:00",\
                        "amount_charge": "0.00",\
                        "amount_show": "0.00"\
                      },\
                      {\
                        "start_at": "2026-09-29T06:00:00",\
                        "end_at": null,\
                        "amount_charge": "195914.00",\
                        "amount_show": "2166.00"\
                      }\
                    ],\
                    "free_cancellation_before": "2026-09-29T06:00:00"\
                  }\
                }\
              ]\
            },\
            "rg_ext": {\
              "class": 3,\
              "quality": 5,\
              "sex": 0,\
              "bathroom": 2,\
              "bedding": 3,\
              "family": 0,\
              "capacity": 2,\
              "club": 0,\
              "bedrooms": 0,\
              "balcony": 0,\
              "view": 0,\
              "floor": 0\
            },\
            "room_name": "Superior Double room (full double bed) (bed type is subject to availability)",\
            "room_name_info": null,\
            "serp_filters": [\
              "has_bathroom"\
            ],\
            "allotment": 1,\
            "amenities_data": [\
              "not-guaranteed",\
              "non-smoking"\
            ],\
            "any_residency": false,\
            "deposit": null,\
            "no_show": null,\
            "room_data_trans": {\
              "main_room_type": "Superior Double room",\
              "main_name": "Superior Double room",\
              "bathroom": null,\
              "bedding_type": "full double bed",\
              "misc_room_type": "bed type is subject to availability"\
            },\
            "legal_info": null,\
            "is_package": false\
          }\
        ]\
      },\
      {\
        "id": "amwaj_rotana__jumeirah_beach_residence__dubai",\
        "hid": 7488439,\
        "rates": [\
          {\
            "match_hash": "m-6b8fbea3-0d6d-5e63-8815-fbbd3ccd2056",\
            "search_hash": null,\
            "daily_prices": [\
              "666.98",\
              "684.86",\
              "686.16"\
            ],\
            "meal": "all-inclusive",\
            "meal_data": {\
              "value": "all-inclusive",\
              "has_breakfast": true,\
              "no_child_meal": false\
            },\
            "payment_options": {\
              "payment_types": [\
                {\
                  "amount": "184342.00",\
                  "show_amount": "2038.00",\
                  "currency_code": "INR",\
                  "show_currency_code": "EUR",\
                  "by": "credit_card",\
                  "is_need_credit_card_data": true,\
                  "is_need_cvc": true,\
                  "type": "now",\
                  "tax_data": {\
                    "taxes": [\
                      {\
                        "name": "city_tax",\
                        "included_by_supplier": false,\
                        "amount": "60.00",\
                        "currency_code": "AED"\
                      },\
                      {\
                        "name": "occupancy_tax",\
                        "included_by_supplier": true,\
                        "amount": "115.96",\
                        "currency_code": "EUR"\
                      },\
                      {\
                        "name": "service_fee",\
                        "included_by_supplier": true,\
                        "amount": "182.64",\
                        "currency_code": "EUR"\
                      },\
                      {\
                        "name": "vat",\
                        "included_by_supplier": true,\
                        "amount": "82.83",\
                        "currency_code": "EUR"\
                      }\
                    ]\
                  },\
                  "cancellation_penalties": {\
                    "policies": [\
                      {\
                        "start_at": null,\
                        "end_at": "2026-10-20T20:00:00",\
                        "amount_charge": "0.00",\
                        "amount_show": "0.00"\
                      },\
                      {\
                        "start_at": "2026-10-20T20:00:00",\
                        "end_at": null,\
                        "amount_charge": "184342.00",\
                        "amount_show": "2038.00"\
                      }\
                    ],\
                    "free_cancellation_before": "2026-10-20T20:00:00"\
                  }\
                }\
              ]\
            },\
            "rg_ext": {\
              "class": 3,\
              "quality": 2,\
              "sex": 0,\
              "bathroom": 2,\
              "bedding": 3,\
              "family": 0,\
              "capacity": 2,\
              "club": 0,\
              "bedrooms": 0,\
              "balcony": 1,\
              "view": 27,\
              "floor": 0\
            },\
            "room_name": "Double room with balcony and with partial sea view (full double bed) (king size bed)",\
            "room_name_info": null,\
            "serp_filters": [\
              "has_bathroom"\
            ],\
            "allotment": 31,\
            "amenities_data": [\
              "king-bed",\
              "non-smoking"\
            ],\
            "any_residency": false,\
            "deposit": null,\
            "no_show": {\
              "amount": "2838.00",\
              "currency_code": "AED",\
              "from_time": "12:00:00"\
            },\
            "room_data_trans": {\
              "main_room_type": "Double room with balcony and with partial sea view",\
              "main_name": "Double room with balcony and with partial sea view",\
              "bathroom": null,\
              "bedding_type": "full double bed",\
              "misc_room_type": "king size bed"\
            },\
            "legal_info": null,\
            "is_package": false\
          }\
        ]\
      }\
    ],
    "total_hotels": 3
  },
  "debug": {
    "api_endpoint": {
      "endpoint": "api/b2b/v3/search/serp/region",
      "is_active": true,
      "is_limited": true,
      "remaining": 9,
      "requests_number": 10,
      "reset": "2026-02-20T10:57:00",
      "seconds_number": 60
    },
    "request": {
      "checkin": "2026-10-22",
      "checkout": "2026-10-25",
      "residency": "gb",
      "language": "en",
      "guests": [\
        {\
          "adults": 2,\
          "children": []\
        }\
      ],
      "region_id": 6053839,
      "currency": "EUR",
      "filter": {
        "star_rating": [],
        "kind": [],
        "meal_type": [\
          "all-inclusive"\
        ]
      }
    },
    "method": "POST",
    "real_ip": "104.30.161.77",
    "request_id": "4912291d500aa4d7a3b29568e2bfa794",
    "key_id": 1234,
    "api_key_id": 1234,
    "utcnow": "2026-02-20T10:56:42.580109"
  },
  "status": "ok",
  "error": null
}
```

## Errors [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#errors)

### Invalid JSON [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#invalid-json)

The `error` field has the `invalid_json_format` value. The `debug.validation_error` field has the value specified in the headers below.

#### `body_must_be_json` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#body_must_be_json)

The passed JSON isn’t valid.

### Invalid parameters or request body [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#invalid-parameters-or-request-body)

For these, the `error` field has the `invalid_params` value. The `debug.validation_error` field has the value specified in the headers below.

#### `date should be ISO8601 (YYYY-MM-DD)` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#date-should-be-iso8601-yyyy-mm-dd)

The passed `checkin` and `checkout` fields have an invalid format. The valid format is `YYYY-MM-DD`.

#### `checkin date must be current or future date` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#checkin-date-must-be-current-or-future-date)

The `checkin` field value is in the past. Provide the current or future date.

#### `checkin date must be less than or equal to 730 days since today` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#checkin-date-must-be-less-than-or-equal-to-730-days-since-today)

The `checkin` field value should be no later than 730 days from the day of the request.

#### `checkout date must be less than or equal to %d days since today` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#checkout-date-must-be-less-than-or-equal-to-d-days-since-today)

The `checkout` field value should be no later than 30 days from the `checkin` field value.

#### `checkout date must be after checkin date` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#checkout-date-must-be-after-checkin-date)

The `checkout` field value should be later than the `checkin` field value.

#### `checkout cannot be later than X days since checkin` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#checkout-cannot-be-later-than-x-days-since-checkin)

The `checkout` field value should be no later than 30 days from the `checkin` field value.

#### `residency is required` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#residency-is-required)

The `residency` field is required.

#### `residency must be one of X` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#residency-must-be-one-of-x)

The `residency` field has an invalid format. The valid format is in the [ISO 3166-1 alpha-2](https://en.wikipedia.org/wiki/ISO_3166-1_alpha-2 "").

#### `unknown currency` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#unknown-currency)

The currency field has an invalid format. The valid format is in the [ISO 4217](https://en.wikipedia.org/wiki/ISO_4217 "").

#### `early checkin date must be equal checkin date` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#early-checkin-date-must-be-equal-checkin-date)

The `upsells.early_checkin.time` field value should be the same as the `checkin` field value.

#### `late checkout date must be equal checkout date` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#late-checkout-date-must-be-equal-checkout-date)

The `upsells.late_checkout.time` field value should be the same as the `checkout` field value.

#### `early checkin must be in datetime format` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#early-checkin-must-be-in-datetime-format)

The `checkin` field has an invalid format. The valid formats are:

- `2006-01-02`.
- `2006-01-02 15:04`.
- `2006-01-02T15:04`.
- `2006-01-02 15:04:05`.
- `2006-01-02T15:04:05`.
- `2006-01-02T15:04:05-07:00`.
- `2006-01-02T15:04:05Z07:00`.

#### `late checkout must be in datetime format` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#late-checkout-must-be-in-datetime-format)

The `checkout` field has an invalid format. The valid formats are:

- `2006-01-02`.
- `2006-01-02 15:04`.
- `2006-01-02T15:04`.
- `2006-01-02 15:04:05`.
- `2006-01-02T15:04:05`.
- `2006-01-02T15:04:05-07:00`.
- `2006-01-02T15:04:05Z07:00`.

#### `guests number must be positive` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#guests-number-must-be-positive)

The `guests` field value must be positive.

#### `too many rooms, value should be no more than X` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#too-many-rooms-value-should-be-no-more-than-x)

The item number of the `guests` field must be between `1` and `9`.

#### `adults number per room must be in range 1 to X inc` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#adults-number-per-room-must-be-in-range-1-to-x-inc)

The `adults` field value must be between `1` and `6`.

#### `children number per room must be not greater then X` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#children-number-per-room-must-be-not-greater-then-x)

The `children` field value must be between `1` and `4`.

#### `child's age must be in range 0 to X incl` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#childs-age-must-be-in-range-0-to-x-incl)

The `age` field value must be between `0` and `17`.

#### `region_id value should be greater than 0` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#region_id-value-should-be-greater-than-0)

The `region_id` field value is invalid. The valid value is equal to or greater than `0`.

#### `hotels_limit value should be greater than or equal to 0` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#hotels_limit-value-should-be-greater-than-or-equal-to-0)

The `hotels_limit` field value is invalid. The valid value is equal to or greater than `0`.

#### `hotels_not_found` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#hotels_not_found)

The hotels aren’t found or an internal error has occurred.

#### `invalid region_id field, this region cannot be searched` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#invalid-region_id-field-this-region-cannot-be-searched)

The `region_id` field value is invalid. The valid values are in the [Retrieve regions’ dump](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-regions-dump/ "") call response.

### Internal search error [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/search-by-region/\#internal-search-error)

The `error` field has the `core_search_error` value. The `debug.validation_error` field has the `null` value.

The error occurs if the ETG has:

- An internal search error.
- A region search error.

The number of recurrent identical requests must be limited.