[ETG API V3](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/)

[Affiliate API](https://docs.emergingtravel.com/docs/affiliate-api/)

[Hotel search](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/)

Retrieve hotelpage

# Retrieve hotelpage

[#affiliate](https://docs.emergingtravel.com/tags/affiliate)

Sandbox Production

```
https://api-sandbox.worldota.net/api/b2b/v3/search/hp/
```

```
https://api.worldota.net/api/b2b/v3/search/hp/
```

ℹ️

- **This call is required** for the [Recommended Flow (Prebook from Hotelpage)](https://docs.emergingtravel.com/docs/integration-guide/#recommended-workflow "").
- Request this call only when the user has chosen the hotel.
- Don’t request this call for each of the hotels found from the calls made by the SERP mechanism.

The call gets the hotel available rates. Show this information to the user when they have chosen the hotel and want to see the rates.

ℹ️

The limitations:

- The recommended rate lifetime is 30 minutes.
- The actual rate lifetime is longer and depends on different internal factors.

## Sandbox limitations [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/\#limitations)

⚠️

Use only field values, IDs, API keys, and any static content from the sandbox environment within the sandbox. **Do not use sandbox data in test or production environments, and do not mix data or configuration between different environments.**

- The value of the `language` field is always set to `en`.
- The value of the `currency` field is always set to `USD`.
- The maximum number of items in `hotels.rates` is `5`.
- The following fields are not supported:
  - `hotels.rates.payment_options.payment_types.cancellation_penalties.policies.commission_info.charge.amount_gross`.
  - `hotels.rates.payment_options.payment_types.cancellation_penalties.policies.commission_info.charge.amount_commission`.

## Request example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/\#request-example)

Sandbox Production

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api-sandbox.worldota.net/api/b2b/v3/search/hp/' \
--header 'Content-Type: application/json' \
--data '{
    "checkin": "2026-11-22",
    "checkout": "2026-11-25",
    "residency": "gb",
    "language": "en",
    "guests": [\
        {\
            "adults": 2,\
            "children": []\
        }\
    ],
    "hid": 10004834,
    "currency": "USD",
    "filter": {
        "star_rating": [\
            4\
        ],
        "kind": [\
            "Hotel"\
        ],
        "meal_type": [\
            "all-inclusive",\
            "super-all-inclusive",\
            "soft-all-inclusive",\
            "ultra-all-inclusive"\
        ]
    }
}'
```

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api.worldota.net/api/b2b/v3/search/hp/' \
--header 'Content-Type: application/json' \
--data '{
    "checkin": "2026-11-22",
    "checkout": "2026-11-25",
    "residency": "gb",
    "language": "en",
    "guests": [\
        {\
            "adults": 2,\
            "children": []\
        }\
    ],
    "hid": 10004834,
    "currency": "USD",
    "filter": {
        "star_rating": [\
            4\
        ],
        "kind": [\
            "Hotel"\
        ],
        "meal_type": [\
            "all-inclusive",\
            "super-all-inclusive",\
            "soft-all-inclusive",\
            "ultra-all-inclusive"\
        ]
    }
}'
```

## Request body [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/\#request-body)

Expand this\|
Collapse this

checkinStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#checkin)

The check-in date. The value must be not later than 730 days from the day when the request is made.

checkoutStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#checkout)

The check-out date. The value must be not later than 30 days from the checkin field value.

currencyStringoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#currency)

The currency of all rooms’ prices.

If passed, the `show_amount` and `show_currency_amount` fields will have the currency of this field.

ℹ️

- The default value is the contract currency for prepaid rates.

idStringrequired or optional

deprecated

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#id)

The unique hotel ID in the legacy string format.

ℹ️

- Either this field or the `hid` field is required.

hidIntrequired or optional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#hid)

The unique hotel ID in the new numeric format.

ℹ️

- Each ID is an integer no longer than 10 digits.
- We are gradually migrating all clients to use this format.

languageStringoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#language)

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

match\_hashStringoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#match_hash)

The `match_hash` field of the rate from the call made by the SERP mechanism.

Use this field if you are:

- Showing rates to the users from the call made by the [SERP mechanism](https://docs.emergingtravel.com/docs/glossary/#search-engine-results-page "").
- Making a booking from these rates.
- Using this call response as actual data on the rate.
- Using this call response to actualize the exact rate from the calls made by the SERP mechanism.

Usage of this field can help the ETG collect analytics for SERP-HP matching.

residencyStringrequired or optional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#residency)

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

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#timeout)

The maximum amount of time in seconds within which searching for rates will be executed.

ℹ️

- The maximum value is `100`.

guests\[Object\]optional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#guests)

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

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#adults)

The number of adult guests in one room.

ℹ️

- The minimum value is `1`.
- The maximum value is `6`.

children\[Int\]optional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#children)

The age list of the children who will stay in the room.

ℹ️

- The maximum age per child is `17` years.
- The maximum number of children in the room is `4`.

filter\[Object\]optional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#filter)

Filter parameters for the search request. Allows you to specify additional conditions to refine the search results. Each field represents a particular filter criterion.

star\_rating\[Int\]optional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#star_rating)

The hotel rating on a scale from `1` to `5`. Has the `0` value for no available rating.

ℹ️

The list of possible `star_rating` field values is obtained from the call [Retrieve filter values](https://docs.emergingtravel.com/docs/content-api/retrieve-filter-values/#star_rating "").

kind\[String\]optional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#kind)

The hotel type.

ℹ️

The list of possible `kind` field values is obtained from the call [Retrieve filter values](https://docs.emergingtravel.com/docs/content-api/retrieve-filter-values/#kind "").

meal\_typeStringoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#meal_type)

Meal type included in the rate. You can specify multiple values to return rates that match any of the provided meal types.

ℹ️

The list of possible `meal_type` field values is obtained from the call [Retrieve hotel static data](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-static-data/#meals "").

price\_fromIntoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#price_from)

Minimum rate price. The value must be an integer greater than `0` and less than the value of `price_to`.

Filtering is applied to rate prices in the search currency (`show_amount`).

price\_toIntoptional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#price_to)

Maximum rate price. The value must be an integer greater than `0` and greater than the value of `price_from`.

Filtering is applied to rate prices in the search currency (`show_amount`).

## Response [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/\#response)

Expand this\|
Collapse this

hotels\[Object\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#hotels)

The list of hotels and their rates.

idString

deprecated

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#id)

The unique hotel ID in the legacy string format.

ℹ️

- Either this field or the `hid` field is required.

hidInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#hid)

The unique hotel ID in the new numeric format.

ℹ️

- Each ID is an integer no longer than 10 digits.
- We are gradually migrating all clients to use this format.

rates\[Object\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#rates)

The list of available hotel rates.

allotmentInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#allotment)

The number of rooms available for the rate.

amenities\_data\[String\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#amenities_data)

The room amenity list.

To get all available room amenities and their definitions, use the `room_amenities` field from the [Retrieve hotel static data](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-static-data/ "") call.

any\_residencyBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#any_residency)

Whether the rate is allowed to be booked by the guest with any kind of residency or not.

Use it if you don’t collect the guests’ residency.

book\_hashString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#book_hash)

The unique rate ID used to identify the selected rate.

ℹ️

- Use this value in the `hash` field of the [Prebook rate from hotelpage step](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/prebook-rate-from-hotelpage-step/ "") call.
- The value lifetime is 24 hours after you have got the available rate.

daily\_prices\[String\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#daily_prices)

The list of daily rate prices breakdown in the request currency.

depositObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#deposit)

The deposit information of the order.

Has a value if the rate `payment_types.type` field has the `hotel` value.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#amount)

The deposit amount in the currency specified by the `currency_code` field.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#currency_code)

The deposit amount currency code. Is the same as the charged (hotel) currency code.

match\_hashString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#match_hash)

The `match_hash` field of the rate from the call made by the SERP mechanism.

Use this field if you are:

- Showing rates to the users from the call made by the [SERP mechanism](https://docs.emergingtravel.com/docs/glossary/#search-engine-results-page "").
- Making a booking from these rates.
- Using this call response as actual data on the rate.
- Using this call response to actualize the exact rate from the calls made by the SERP mechanism.

Usage of this field can help the ETG collect analytics for SERP-HP matching.

mealString

deprecated

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#meal)

⚠️

Use the `meal_data` field instead.

The meal type.

If there is no meal type provided by the rate source, the `nomeal` value is returned.

To get all available meals and their definitions, use the `meals` field from the [Retrieve hotel static data](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-static-data/ "") call.

meal\_dataObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#meal_data)

The rate meals information.

valueString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#value)

The meal type in the rate.

To get all available meal types and their definitions, use the `meals` field from the [Retrieve hotel static data](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-static-data/ "") call.

Has the `nomeal` value if no meal type is provided.

has\_breakfastBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#has_breakfast)

Whether breakfast is included to the rate or not.

no\_child\_mealBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#no_child_meal)

Whether the children meal is absent in the rate or not.

no\_showObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#no_show)

The no-show penalty information.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#amount)

The no-show penalty amount in the currency specified by the `currency_code` field.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#currency_code)

The no-show penalty amount currency code. Is the same as the charged (hotel) currency code.

from\_timeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#from_time)

The time in the hotel timezone from which the no-show penalty is charged, in `HH:MM:SS` format (24-hour).

payment\_optionsObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#payment_options)

The accepted payment options with the specified amount to be charged.

For a booking, this amount in the requested currency should be paid.

payment\_typesString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#payment_types)

The list with accepted payment options.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#amount)

The amount to be charged for the booking in the contract currency code.

byString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#by)

Whether the booking can be paid by a card or not.

ℹ️

- The possible values:
  - `credit_card`
  - `null`

cancellation\_penaltiesString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#cancellation_penalties)

The cancellation rules and commission information.

free\_cancellation\_beforeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#free_cancellation_before)

The date and time when the free cancellation policy expires.

Has the `null` value, if there is no free cancellation.

The timezone is in UTC±0.

policiesString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#policies)

The cancellation policies breakdown by periods.

amount\_chargeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#amount_charge)

The cancellation penalty amount in the contract currency.

amount\_showString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#amount_show)

The cancellation penalty amount in the request currency.

end\_atString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#end_at)

The date and time when this cancellation policy expires.

Has the `null` value, if it is in the time from the `start_at` field value till check-in.

If the `start_at` and `end_at` fields have the `null` value, this particular cancellation policy:

- Has no time restrictions.
- Is in effect all the time.

The timezone is in UTC±0.

start\_atString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#start_at)

The date and time when this cancellation policy takes effect.

Has the `null` value, if it is in effect till the `end_at` field value.

The timezone is in UTC±0.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#currency_code)

The amount currency code. Is the same as the charged (contract) currency code.

ℹ️

If the `payment_types` is `hotel`, the hotel `currency_code` will be used here.

is\_need\_credit\_card\_dataBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#is_need_credit_card_data)

Whether the credit card information is needed or not.

is\_need\_cvcBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#is_need_cvc)

Whether the CVC is needed or not.

typeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#type)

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

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#show_amount)

The rate price in the request currency code of this object `show_currency_code` field value.

Isn’t necessarily the sum in the charged or payment currency code.

show\_currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#show_currency_code)

The currency code in the request body.

tax\_dataObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#tax_data)

The tax information.

taxesObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#taxes)

The taxes list.

amountString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#amount)

The tax amount in the currency specified by the `currency_code` field.

currency\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#currency_code)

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

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#included_by_supplier)

Whether the tax is included by the supplier or not.

When it has:

- The `false` value, the tax is supposed to be paid at the hotel in this object currency.
- The `true` value, the tax is included in the price.

nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#name)

The ETG tax ID.

To get all available tax IDs and their definitions, use the `taxes` field from the [Retrieve hotel static data](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-static-data/ "") call.

rg\_extObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#rg_ext)

The hotel room type.

Use this field to get extra data on the room from the hotel static data. For example, room images, descriptions.

balconyInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#balcony)

Whether there is a balcony or not.

ℹ️

The possible values:

- `0` — no balcony.
- `1` — a balcony.

bathroomInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#bathroom)

The room bathroom information.

ℹ️

The possible values:

- `0` — undefined.
- `1` — a shared bathroom.
- `2` — a private bathroom.
- `3` — an external private bathroom.

beddingInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#bedding)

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

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#bedrooms)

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

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#capacity)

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

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#class)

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

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#club)

Whether it is a club room or not.

ℹ️

The possible values:

- `0` — not a club room.
- `1` — a club room.

familyInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#family)

Whether it is a family room or not.

ℹ️

The possible values:

- `0` — not a family room.
- `1` — a family room.

floorInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#floor)

The room floor Information.

ℹ️

The possible values:

- `0` — undefined.
- `1` — a penthouse floor.
- `2` — a duplex floor.
- `3` — a basement floor.
- `4` — an attic floor.

qualityInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#quality)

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

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#sex)

The room gender restrictions.

ℹ️

The possible values:

- `0` — undefined.
- `1` — male.
- `2` — female.
- `3` — mixed.

viewInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#view)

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

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#room_data_trans)

The room information in the request language.

bathroomString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#bathroom)

The room bathroom information.

Has the `null` value, if it is a private bathroom.

bedding\_typeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#bedding_type)

The room bedding information.

main\_nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#main_name)

The room name.

main\_room\_typeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#main_room_type)

The room type.

misc\_room\_typeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#misc_room_type)

The room additional information.

legal\_infoObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#legal_info)

The hotel and service provider legal information.

ℹ️

The information provided depends on the supplier of the specific rate.

Has the value different from `null` for only countries where it is mandatory to have this information.

Has the `null` value for the calls made by the [SERP mechanism](https://docs.emergingtravel.com/docs/glossary/#search-engine-results-page "").

hotelObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#hotel)

The hotel legal information.

nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#name)

The hotel legal name.

addressString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#address)

The hotel legal address.

taxpayer\_numberString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#taxpayer_number)

The Taxpayer Personal Identification Number (INN) of the hotel.

ℹ️

- The length is `10` characters.

state\_registration\_numberString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#state_registration_number)

The State Registration Number for Companies (OGRN) of the hotel.

ℹ️

- The length is `13` characters.

work\_timeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#work_time)

The hotel legal address working hours.

providerObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#provider)

The service provider legal information.

nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#name)

The service provider legal name.

addressString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#address)

The service provider legal address.

taxpayer\_numberString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#taxpayer_number)

The Taxpayer Personal Identification Number (INN) of the service provider.

ℹ️

- The length is `10` characters.

state\_registration\_numberString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#state_registration_number)

The State Registration Number for Companies (OGRN) of the service provider.

ℹ️

- The length is `13` characters.

room\_nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#room_name)

The room name in the request language.

room\_name\_infoObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#room_name_info)

The optional object that may help to resolve certain matching problems. To get access to the object, contact your account manager.

serp\_filters\[String\]

deprecated

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#serp_filters)

The list of hotel amenities. Accepts a list of limited hotel amenities of amenity values. This limit is not stable and may vary between different rates within the same hotel — some values may be applicable for one rate but not considered for another.

ℹ️

Supported values:

- has\_airport\_transfer.
- has\_parking.
- air-conditioning.
- has\_internet.
- has\_breakfast.

is\_packageBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/#is_package)

Rates marked with `is_package = true` should be sold as a part of package, and the price for the hotel should not be shown separately.

## Response example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/\#response-example)

```json
{
  "data": {
    "hotels": [\
      {\
        "id": "conrad_los_angeles",\
        "hid": 10004834,\
        "rates": [\
          {\
            "book_hash": "h-f694b867-9653-45fd-a532-41912645069f",\
            "match_hash": "m-d3265c19-1a2e-5ecc-8ccd-c40d25a6b8da",\
            "daily_prices": [\
              "295.00",\
              "295.00",\
              "295.00"\
            ],\
            "meal": "all-inclusive",\
            "meal_data": {\
              "value": "all-inclusive",\
              "has_breakfast": false,\
              "no_child_meal": true\
            },\
            "payment_options": {\
              "payment_types": [\
                {\
                  "amount": "885.00",\
                  "show_amount": "885.00",\
                  "currency_code": "USD",\
                  "show_currency_code": "USD",\
                  "by": null,\
                  "is_need_credit_card_data": false,\
                  "is_need_cvc": false,\
                  "type": "deposit",\
                  "vat_data": {\
                    "included": true,\
                    "applied": true,\
                    "amount": "88.50",\
                    "currency_code": "USD",\
                    "value": "88.50"\
                  },\
                  "tax_data": {\
                    "taxes": [\
                      {\
                        "name": "city_tax",\
                        "included_by_supplier": false,\
                        "amount": "44.25",\
                        "currency_code": "HNL"\
                      },\
                      {\
                        "name": "occupancy_tax",\
                        "included_by_supplier": false,\
                        "amount": "35.40",\
                        "currency_code": "HNL"\
                      },\
                      {\
                        "name": "resort_fee",\
                        "included_by_supplier": true,\
                        "amount": "17.70",\
                        "currency_code": "USD"\
                      },\
                      {\
                        "name": "service_fee",\
                        "included_by_supplier": true,\
                        "amount": "88.50",\
                        "currency_code": "USD"\
                      }\
                    ]\
                  },\
                  "perks": {},\
                  "commission_info": {\
                    "show": {\
                      "amount_gross": "885.00",\
                      "amount_net": "885.00",\
                      "amount_commission": "0.00"\
                    },\
                    "charge": {\
                      "amount_gross": "885.00",\
                      "amount_net": "885.00",\
                      "amount_commission": "0.00"\
                    }\
                  },\
                  "cancellation_penalties": {\
                    "policies": [\
                      {\
                        "start_at": null,\
                        "end_at": null,\
                        "amount_charge": "885.00",\
                        "amount_show": "885.00",\
                        "commission_info": {\
                          "show": {\
                            "amount_gross": "983.33",\
                            "amount_net": "885.00",\
                            "amount_commission": "98.33"\
                          },\
                          "charge": {\
                            "amount_gross": "983.33",\
                            "amount_net": "885.00",\
                            "amount_commission": "98.33"\
                          }\
                        }\
                      }\
                    ],\
                    "free_cancellation_before": null\
                  },\
                  "recommended_price": null\
                }\
              ]\
            },\
            "bar_rate_price_data": null,\
            "rg_ext": {\
              "class": 4,\
              "quality": 0,\
              "sex": 0,\
              "bathroom": 1,\
              "bedding": 1,\
              "family": 0,\
              "capacity": 2,\
              "club": 0,\
              "bedrooms": 1,\
              "balcony": 0,\
              "view": 0,\
              "floor": 0\
            },\
            "room_name": "Junior Suite",\
            "room_name_info": null,\
            "serp_filters": [\
              "has_bathroom"\
            ],\
            "sell_price_limits": null,\
            "allotment": 2,\
            "amenities_data": [\
              "king-bed",\
              "non-smoking"\
            ],\
            "any_residency": true,\
            "deposit": null,\
            "no_show": {\
              "amount": "0.00",\
              "currency_code": "USD",\
              "from_time": "00:00:00"\
            },\
            "room_data_trans": {\
              "main_room_type": "Junior Suite",\
              "main_name": "Junior Suite",\
              "bathroom": null,\
              "bedding_type": null,\
              "misc_room_type": null\
            },\
            "legal_info": null,\
            "is_package": false\
          },\
          {\
            "book_hash": "h-602bcf2f-aa52-457d-99f8-bd0fa563f068",\
            "match_hash": "m-97f6655b-0caa-557c-937e-411a57cea01d",\
            "daily_prices": [\
              "294.00",\
              "294.00",\
              "294.00"\
            ],\
            "meal": "soft-all-inclusive",\
            "meal_data": {\
              "value": "soft-all-inclusive",\
              "has_breakfast": false,\
              "no_child_meal": true\
            },\
            "payment_options": {\
              "payment_types": [\
                {\
                  "amount": "882.00",\
                  "show_amount": "882.00",\
                  "currency_code": "USD",\
                  "show_currency_code": "USD",\
                  "by": null,\
                  "is_need_credit_card_data": false,\
                  "is_need_cvc": false,\
                  "type": "deposit",\
                  "vat_data": {\
                    "included": true,\
                    "applied": true,\
                    "amount": "88.20",\
                    "currency_code": "USD",\
                    "value": "88.20"\
                  },\
                  "tax_data": {\
                    "taxes": [\
                      {\
                        "name": "city_tax",\
                        "included_by_supplier": false,\
                        "amount": "44.10",\
                        "currency_code": "HNL"\
                      },\
                      {\
                        "name": "occupancy_tax",\
                        "included_by_supplier": false,\
                        "amount": "35.28",\
                        "currency_code": "HNL"\
                      },\
                      {\
                        "name": "resort_fee",\
                        "included_by_supplier": true,\
                        "amount": "17.64",\
                        "currency_code": "USD"\
                      },\
                      {\
                        "name": "service_fee",\
                        "included_by_supplier": true,\
                        "amount": "88.20",\
                        "currency_code": "USD"\
                      }\
                    ]\
                  },\
                  "perks": {},\
                  "commission_info": {\
                    "show": {\
                      "amount_gross": "882.00",\
                      "amount_net": "882.00",\
                      "amount_commission": "0.00"\
                    },\
                    "charge": {\
                      "amount_gross": "882.00",\
                      "amount_net": "882.00",\
                      "amount_commission": "0.00"\
                    }\
                  },\
                  "cancellation_penalties": {\
                    "policies": [\
                      {\
                        "start_at": null,\
                        "end_at": null,\
                        "amount_charge": "882.00",\
                        "amount_show": "882.00",\
                        "commission_info": {\
                          "show": {\
                            "amount_gross": "980.00",\
                            "amount_net": "882.00",\
                            "amount_commission": "98.00"\
                          },\
                          "charge": {\
                            "amount_gross": "980.00",\
                            "amount_net": "882.00",\
                            "amount_commission": "98.00"\
                          }\
                        }\
                      }\
                    ],\
                    "free_cancellation_before": null\
                  },\
                  "recommended_price": null\
                }\
              ]\
            },\
            "bar_rate_price_data": null,\
            "rg_ext": {\
              "class": 4,\
              "quality": 0,\
              "sex": 0,\
              "bathroom": 1,\
              "bedding": 1,\
              "family": 0,\
              "capacity": 2,\
              "club": 0,\
              "bedrooms": 1,\
              "balcony": 0,\
              "view": 0,\
              "floor": 0\
            },\
            "room_name": "Junior Suite",\
            "room_name_info": null,\
            "serp_filters": [\
              "has_bathroom"\
            ],\
            "sell_price_limits": null,\
            "allotment": 2,\
            "amenities_data": [\
              "king-bed",\
              "non-smoking"\
            ],\
            "any_residency": true,\
            "deposit": null,\
            "no_show": {\
              "amount": "0.00",\
              "currency_code": "USD",\
              "from_time": "00:00:00"\
            },\
            "room_data_trans": {\
              "main_room_type": "Junior Suite",\
              "main_name": "Junior Suite",\
              "bathroom": null,\
              "bedding_type": null,\
              "misc_room_type": null\
            },\
            "legal_info": null,\
            "is_package": false\
          },\
          {\
            "book_hash": "h-dac872e2-9866-4474-af3c-0beb046fb3ca",\
            "match_hash": "m-1354f212-93d4-5f27-b32a-0ae84d21a580",\
            "daily_prices": [\
              "297.00",\
              "297.00",\
              "297.00"\
            ],\
            "meal": "ultra-all-inclusive",\
            "meal_data": {\
              "value": "ultra-all-inclusive",\
              "has_breakfast": false,\
              "no_child_meal": true\
            },\
            "payment_options": {\
              "payment_types": [\
                {\
                  "amount": "891.00",\
                  "show_amount": "891.00",\
                  "currency_code": "USD",\
                  "show_currency_code": "USD",\
                  "by": null,\
                  "is_need_credit_card_data": false,\
                  "is_need_cvc": false,\
                  "type": "deposit",\
                  "vat_data": {\
                    "included": true,\
                    "applied": true,\
                    "amount": "89.10",\
                    "currency_code": "USD",\
                    "value": "89.10"\
                  },\
                  "tax_data": {\
                    "taxes": [\
                      {\
                        "name": "city_tax",\
                        "included_by_supplier": false,\
                        "amount": "44.55",\
                        "currency_code": "HNL"\
                      },\
                      {\
                        "name": "occupancy_tax",\
                        "included_by_supplier": false,\
                        "amount": "35.64",\
                        "currency_code": "HNL"\
                      },\
                      {\
                        "name": "resort_fee",\
                        "included_by_supplier": true,\
                        "amount": "17.82",\
                        "currency_code": "USD"\
                      },\
                      {\
                        "name": "service_fee",\
                        "included_by_supplier": true,\
                        "amount": "89.10",\
                        "currency_code": "USD"\
                      }\
                    ]\
                  },\
                  "perks": {},\
                  "commission_info": {\
                    "show": {\
                      "amount_gross": "891.00",\
                      "amount_net": "891.00",\
                      "amount_commission": "0.00"\
                    },\
                    "charge": {\
                      "amount_gross": "891.00",\
                      "amount_net": "891.00",\
                      "amount_commission": "0.00"\
                    }\
                  },\
                  "cancellation_penalties": {\
                    "policies": [\
                      {\
                        "start_at": null,\
                        "end_at": null,\
                        "amount_charge": "891.00",\
                        "amount_show": "891.00",\
                        "commission_info": {\
                          "show": {\
                            "amount_gross": "990.00",\
                            "amount_net": "891.00",\
                            "amount_commission": "99.00"\
                          },\
                          "charge": {\
                            "amount_gross": "990.00",\
                            "amount_net": "891.00",\
                            "amount_commission": "99.00"\
                          }\
                        }\
                      }\
                    ],\
                    "free_cancellation_before": null\
                  },\
                  "recommended_price": null\
                }\
              ]\
            },\
            "bar_rate_price_data": null,\
            "rg_ext": {\
              "class": 4,\
              "quality": 0,\
              "sex": 0,\
              "bathroom": 1,\
              "bedding": 1,\
              "family": 0,\
              "capacity": 2,\
              "club": 0,\
              "bedrooms": 1,\
              "balcony": 0,\
              "view": 0,\
              "floor": 0\
            },\
            "room_name": "Junior Suite",\
            "room_name_info": null,\
            "serp_filters": [\
              "has_bathroom"\
            ],\
            "sell_price_limits": null,\
            "allotment": 2,\
            "amenities_data": [\
              "king-bed",\
              "non-smoking"\
            ],\
            "any_residency": true,\
            "deposit": null,\
            "no_show": {\
              "amount": "0.00",\
              "currency_code": "USD",\
              "from_time": "00:00:00"\
            },\
            "room_data_trans": {\
              "main_room_type": "Junior Suite",\
              "main_name": "Junior Suite",\
              "bathroom": null,\
              "bedding_type": null,\
              "misc_room_type": null\
            },\
            "legal_info": null,\
            "is_package": false\
          },\
          {\
            "book_hash": "h-198b4b9f-5c4d-4df6-ae53-809de8614e47",\
            "match_hash": "m-3271581b-8509-5922-a9bb-69c41bcf7607",\
            "daily_prices": [\
              "296.00",\
              "296.00",\
              "296.00"\
            ],\
            "meal": "super-all-inclusive",\
            "meal_data": {\
              "value": "super-all-inclusive",\
              "has_breakfast": false,\
              "no_child_meal": true\
            },\
            "payment_options": {\
              "payment_types": [\
                {\
                  "amount": "888.00",\
                  "show_amount": "888.00",\
                  "currency_code": "USD",\
                  "show_currency_code": "USD",\
                  "by": null,\
                  "is_need_credit_card_data": false,\
                  "is_need_cvc": false,\
                  "type": "deposit",\
                  "vat_data": {\
                    "included": true,\
                    "applied": true,\
                    "amount": "88.80",\
                    "currency_code": "USD",\
                    "value": "88.80"\
                  },\
                  "tax_data": {\
                    "taxes": [\
                      {\
                        "name": "city_tax",\
                        "included_by_supplier": false,\
                        "amount": "44.40",\
                        "currency_code": "HNL"\
                      },\
                      {\
                        "name": "occupancy_tax",\
                        "included_by_supplier": false,\
                        "amount": "35.52",\
                        "currency_code": "HNL"\
                      },\
                      {\
                        "name": "resort_fee",\
                        "included_by_supplier": true,\
                        "amount": "17.76",\
                        "currency_code": "USD"\
                      },\
                      {\
                        "name": "service_fee",\
                        "included_by_supplier": true,\
                        "amount": "88.80",\
                        "currency_code": "USD"\
                      }\
                    ]\
                  },\
                  "perks": {},\
                  "commission_info": {\
                    "show": {\
                      "amount_gross": "888.00",\
                      "amount_net": "888.00",\
                      "amount_commission": "0.00"\
                    },\
                    "charge": {\
                      "amount_gross": "888.00",\
                      "amount_net": "888.00",\
                      "amount_commission": "0.00"\
                    }\
                  },\
                  "cancellation_penalties": {\
                    "policies": [\
                      {\
                        "start_at": null,\
                        "end_at": null,\
                        "amount_charge": "888.00",\
                        "amount_show": "888.00",\
                        "commission_info": {\
                          "show": {\
                            "amount_gross": "986.67",\
                            "amount_net": "888.00",\
                            "amount_commission": "98.67"\
                          },\
                          "charge": {\
                            "amount_gross": "986.67",\
                            "amount_net": "888.00",\
                            "amount_commission": "98.67"\
                          }\
                        }\
                      }\
                    ],\
                    "free_cancellation_before": null\
                  },\
                  "recommended_price": null\
                }\
              ]\
            },\
            "bar_rate_price_data": null,\
            "rg_ext": {\
              "class": 4,\
              "quality": 0,\
              "sex": 0,\
              "bathroom": 1,\
              "bedding": 1,\
              "family": 0,\
              "capacity": 2,\
              "club": 0,\
              "bedrooms": 1,\
              "balcony": 0,\
              "view": 0,\
              "floor": 0\
            },\
            "room_name": "Junior Suite",\
            "room_name_info": null,\
            "serp_filters": [\
              "has_bathroom"\
            ],\
            "sell_price_limits": null,\
            "allotment": 2,\
            "amenities_data": [\
              "king-bed",\
              "non-smoking"\
            ],\
            "any_residency": true,\
            "deposit": null,\
            "no_show": {\
              "amount": "0.00",\
              "currency_code": "USD",\
              "from_time": "00:00:00"\
            },\
            "room_data_trans": {\
              "main_room_type": "Junior Suite",\
              "main_name": "Junior Suite",\
              "bathroom": null,\
              "bedding_type": null,\
              "misc_room_type": null\
            },\
            "legal_info": null,\
            "is_package": false\
          }\
        ],\
        "bar_price_data": null\
      }\
    ]
  },
  "debug": {
    "api_endpoint": {
      "endpoint": "api/b2b/v3/search/hp",
      "is_active": true,
      "is_limited": true,
      "remaining": 8,
      "requests_number": 10,
      "reset": "2026-02-19T12:27:00",
      "seconds_number": 60
    },
    "request": {
      "checkin": "2026-11-22",
      "checkout": "2026-11-25",
      "residency": "gb",
      "language": "en",
      "guests": [\
        {\
          "adults": 2,\
          "children": []\
        }\
      ],
      "hid": 10004834,
      "currency": "USD",
      "filter": {
        "star_rating": [\
          4\
        ],
        "kind": [\
          "Hotel"\
        ],
        "meal_type": [\
          "all-inclusive",\
          "super-all-inclusive",\
          "soft-all-inclusive",\
          "ultra-all-inclusive"\
        ]
      }
    },
    "method": "POST",
    "real_ip": "104.30.161.77",
    "request_id": "a1c78f059f4bb8980100955bb5dce44f",
    "key_id": 1234,
    "api_key_id": 1234,
    "utcnow": "2026-02-19T12:26:40.645516"
  },
  "status": "ok",
  "error": null
}
```

## Errors [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/\#errors)

The `error` field has the value specified in the headers below.

### `invalid_params` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/\#invalid_params)

The request body is invalid.

### `core_search_error` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/hotel-search/retrieve-hotelpage/\#core_search_error)

An internal search error. Has `500` status code.