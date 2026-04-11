[ETG API V3](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/)

[Affiliate API](https://docs.emergingtravel.com/docs/affiliate-api/)

[Static content](https://docs.emergingtravel.com/docs/affiliate-api/static-content/)

Retrieve hotel content

# Retrieve hotel content

[#affiliate](https://docs.emergingtravel.com/tags/affiliate)

Sandbox Production

```
https://api-sandbox.worldota.net/api/b2b/v3/hotel/info/
```

```
https://api.worldota.net/api/b2b/v3/hotel/info/
```

The call searches for static hotel data by the hotel ID. Use the call in cases:

- An available hotel isn’t included in the [hotel data dump](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-dump/ ""). It can happen with new hotels in the ETG inventory.
- You want to check the content before making a booking with a possible update.

ℹ️

The limitations:

- The maximum number of requests is 30 per 60 seconds.

⚠️

- Any internal content such as photos, descriptions, and others **can’t be indexed**. It isn’t allowed.
- Any public content such as name, address, amenities, and policies **can be indexed**.
- If you try to download all images from CDN without a corresponding search request by the user, your IP address will be blocked.

To avoid blocking, send the custom User-Agent header with the information:

- **Required:**
  - `PartnerName`.
  - `ClientVersion`.
- **Optional:**
  - `ClientTechicalDetails`.

## Sandbox limitations [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/\#limitations)

⚠️

Use only field values, IDs, API keys, and any static content from the sandbox environment within the sandbox. **Do not use sandbox data in test or production environments, and do not mix data or configuration between different environments.**

- The `hid` field is not supported yet.
- The value of the `language` field is always set to `en`.

## Request example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/\#request-example)

Sandbox Production

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api-sandbox.worldota.net/api/b2b/v3/hotel/info/' \
--header 'Content-Type: application/json' \
--data '{
  "hid": "10004834",
  "language": "en"
}'
```

```shell
curl --user '<KEY_ID>:<API_KEY>' 'https://api.worldota.net/api/b2b/v3/hotel/info/' \
--header 'Content-Type: application/json' \
--data '{
  "hid": "10004834",
  "language": "en"
}'
```

## Request body [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/\#request-body)

Expand this\|
Collapse this

idStringrequired or optional

deprecated

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#id)

The unique hotel ID in the legacy string format.

ℹ️

- Either this field or the `hid` field is required.

hidIntrequired or optional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#hid)

The unique hotel ID in the new numeric format.

ℹ️

- Each ID is an integer no longer than 10 digits.
- We are gradually migrating all clients to use this format.

languageIntrequired or optional

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#language)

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

## Response [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/\#response)

Expand this\|
Collapse this

addressString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#address)

The hotel physical address.

amenity\_groups\[Object\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#amenity_groups)

The hotel amenities list divided in groups. For example, Health and Safety Measures, Beauty and wellness.

ℹ️

The full list of supported group values is available in the [`amenity_translations`](https://docs.emergingtravel.com/docs/b2b-api/static-content/retrieve-hotel-static-data/#amenity_translations "") directory.

amenities\[String\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#amenities)

The list of amenities inside the group.

group\_nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#group_name)

The amenity group name.

non\_free\_amenities\[String\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#non_free_amenities)

The list of additional non-free services.

check\_in\_timeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#check_in_time)

The check-in time. Local time in `HH:MM:SS` format (24-hour).

check\_out\_timeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#check_out_time)

The check-out time. The local time in the `HH:MM:SS` format (24-hour).

description\_structObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#description_struct)

The list of hotel descriptions divided into paragraphs.

ℹ️

Store and display it in the UI, but do not index it or use it for internal search queries or SEO.

paragraphs\[String\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#paragraphs)

The description itself.

titleString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#title)

The description title.

emailString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#email)

The hotel email address.

hotel\_chainString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#hotel_chain)

The hotel chain name.

id\[String\]

deprecated

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#id)

The unique hotel ID in the legacy string format.

ℹ️

- Either this field or the `hid` field is required.

hid\[String\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#hid)

The unique hotel ID in the new numeric format.

ℹ️

- Each ID is an integer no longer than 10 digits.
- We are gradually migrating all clients to use this format.

images\[String\]

deprecated

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#images)

The list of the URLs for the hotel images.

⚠️

Please use the `images_ext` field instead of this one.

ℹ️

- The recommended method for displaying these images in our UI (e.g., direct linking to the provided URLs).
- We do not block users arbitrarily; restrictions are only applied in case of suspected DDoS attacks.
- Each URL has the `{size}` placeholder. Meaning, the size of the image you can get.

  - The possible size meanings:
    - `crop` — the image is fit by the width and is cut equally from the bottom and top till the middle part of the height.
    - `fit-h` — the image is fit into the rectangle by the height.
    - `fit-w` — the image is scaled so that its width fits the given value, and the height is adjusted proportionally.
    - `fit-w-min` — the image is scaled so that its width is at least the specified value (if it’s smaller, it is enlarged; if it’s larger, it is reduced), while the height is adjusted proportionally. No cropping occurs.
    - `fit` — the image is fit into the rectangle by the size in question.
  - The possible values:
    - `1024x768` — fit.
    - `x220` — fit-h.
    - `x500` — fit-h.
    - `x768` — fit-h.
    - `40x40` — crop.
    - `80x80` — crop.
    - `100x100` — crop.
    - `120x120` — crop.
    - `241x241` — crop.
    - `240x240` — crop.
    - `154x105` — crop.
    - `170x154` — crop.
    - `640x350` — crop.
    - `320x175` — crop.
    - `200x200` — crop.
    - `1080x522` — crop.
    - `750x400` — crop.
    - `640x400` — crop.
    - `120x90` — crop.
    - `90x75` — crop.
    - `x300` — fit-h.
    - `x600` — fit-h.
    - `100x130` — crop.
    - `x296` — fit-h.
    - `100x50` — crop.
    - `x100` — fit-h.
    - `100x` — fit-w.
    - `640x230` — crop.
    - `370x` — fit-w.
    - `645x255` — crop.
    - `450x161` — crop.
    - `x102` — fit-h.
    - `225x60` — fit.
    - `828x560` — fit.
    - `640x640` — crop.
    - `196x196` — crop.
    - `1298x` — fit-w.
    - `295x220` — crop.
    - `2048x2048` — crop.
    - `304x` — fit-w.
    - `304x140` — crop.
    - `x700` — fit-h.
    - `112x112` — crop.
    - `695x` — fit-w-min.
    - `1300x620` — fit-w.
    - `2600x1240` — fit-w.
    - `600x313` — fit-w.
    - `1200x616` — fit-w.
    - `326x220` — fit-w.
    - `768x1024` — fit-h.
    - `900x900` — crop.
    - `1920x1080` — fit.
    - `1080x1920` — fit-h.
    - `x1080` — fit-h.
    - `x1920` — fit-h.
    - `1920x` — fit-w.
    - `1080x` — fit-w.

images\_ext\[Object\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#images_ext)

Information about the hotel images divided into categories.

category\_slugString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#category_slug)

The hotel image category.

ℹ️

- The possible values:
  - `unspecified` — unspecified.
  - `balcony` — balconies.
  - `bathroom` — bathrooms.
  - `beach` — beaches.
  - `business` — business zone.
  - `entertainment` — entertainment zones.
  - `exterior` — hotel exterior.
  - `guest_rooms` — guest rooms.
  - `hotel_front` — hotel front.
  - `hotel_rooms` — hotel rooms.
  - `lobby` — lobby.
  - `meal` — meals.
  - `outside` — hotel outside view.
  - `pool` — pools.
  - `spa` — SPA zones.
  - `sports` — sport zones.
  - `children` — children zones.
  - `miscellaneous` — other.

urlString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#url)

The URL for the hotel image.

ℹ️

- The recommended method for displaying these images in our UI (e.g., direct linking to the provided URLs).
- We do not block users arbitrarily; restrictions are only applied in case of suspected DDoS attacks.
- Each URL has the `{size}` placeholder. Meaning, the size of the image you can get.

  - The possible size meanings:
    - `crop` — the image is fit by the width and is cut equally from the bottom and top till the middle part of the height.
    - `fit-h` — the image is fit into the rectangle by the height.
    - `fit-w` — the image is scaled so that its width fits the given value, and the height is adjusted proportionally.
    - `fit-w-min` — the image is scaled so that its width is at least the specified value (if it’s smaller, it is enlarged; if it’s larger, it is reduced), while the height is adjusted proportionally. No cropping occurs.
    - `fit` — the image is fit into the rectangle by the size in question.
  - The possible values:
    - `1024x768` — fit.
    - `x220` — fit-h.
    - `x500` — fit-h.
    - `x768` — fit-h.
    - `40x40` — crop.
    - `80x80` — crop.
    - `100x100` — crop.
    - `120x120` — crop.
    - `241x241` — crop.
    - `240x240` — crop.
    - `154x105` — crop.
    - `170x154` — crop.
    - `640x350` — crop.
    - `320x175` — crop.
    - `200x200` — crop.
    - `1080x522` — crop.
    - `750x400` — crop.
    - `640x400` — crop.
    - `120x90` — crop.
    - `90x75` — crop.
    - `x300` — fit-h.
    - `x600` — fit-h.
    - `100x130` — crop.
    - `x296` — fit-h.
    - `100x50` — crop.
    - `x100` — fit-h.
    - `100x` — fit-w.
    - `640x230` — crop.
    - `370x` — fit-w.
    - `645x255` — crop.
    - `450x161` — crop.
    - `x102` — fit-h.
    - `225x60` — fit.
    - `828x560` — fit.
    - `640x640` — crop.
    - `196x196` — crop.
    - `1298x` — fit-w.
    - `295x220` — crop.
    - `2048x2048` — crop.
    - `304x` — fit-w.
    - `304x140` — crop.
    - `x700` — fit-h.
    - `112x112` — crop.
    - `695x` — fit-w-min.
    - `1300x620` — fit-w.
    - `2600x1240` — fit-w.
    - `600x313` — fit-w.
    - `1200x616` — fit-w.
    - `326x220` — fit-w.
    - `768x1024` — fit-h.
    - `900x900` — crop.
    - `1920x1080` — fit.
    - `1080x1920` — fit-h.
    - `x1080` — fit-h.
    - `x1920` — fit-h.
    - `1920x` — fit-w.
    - `1080x` — fit-w.

kindString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#kind)

The hotel type.

ℹ️

The possible values:

- `Unspecified`,
- `Resort`.
- `Sanatorium`.
- `Guesthouse`.
- `Mini-hotel`.
- `Castle`.
- `Hotel`.
- `Boutique_and_Design`.
- `Apartment`.
- `Cottages_and_Houses`.
- `Farm`.
- `Villas_and_Bungalows`.
- `Camping`.
- `Hostel`.
- `BNB`.
- `Glamping`.
- `Apart-hotel`.

latitudeFloat

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#latitude)

The hotel geographical latitude.

longitudeFloat

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#longitude)

The hotel geographical longitude.

nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#name)

The hotel name.

metapolicy\_structObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#metapolicy_struct)

The additional accommodation conditions. Is the same as the section “Hotel policies” from hotel pages on the core website.

In the field, you can find taxes and fees not included in the booking price.

**The data from this param must be shown.**

ℹ️

For step-by-step instructions and code examples on processing this field, see [Metapolicy\_struct](https://docs.emergingtravel.com/docs/how-tos/process-fields/metapolicy-struct/ "").

add\_fee\[Object\]required

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#add_fee)

The additional services, fees, and taxes information.

currencyStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#currency)

The additional services, fees, and taxes price currency. Is the same as the hotel currency.

fee\_typeStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#fee_type)

The additional service type.

ℹ️

The possible values:

- `unspecified`.
- `television`.
- `towels`.
- `conditioning`.
- `housekeeping`.
- `heating`.
- `refrigerator`.
- `utility`.
- `safe`.
- `microwave`.
- `luggage_storage`.
- `tour_guide`.
- `bicycle_rental`.
- `baby_highchair`.
- `bed_linen`.
- `towels_only`.
- `luggage_storage_apartment`.
- `luggage_storage_office`.

priceStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#price)

The additional services, fees, and taxes price in the hotel currency.

price\_unitStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#price_unit)

The additional service price unit.

ℹ️

The possible values:

- `unspecified`.
- `per_guest_per_night`.
- `per_guest_per_stay`.
- `per_room_per_night`.
- `per_room_per_stay`.
- `per_hour`.
- `per_week`.

check\_in\_check\_out\[Object\]required

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#check_in_check_out)

The check-in and check-out policies’ information.

check\_in\_check\_out\_typeStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#check_in_check_out_type)

The check-in or check-out type.

ℹ️

The possible values:

- `unspecified`.
- `early_checkin`.
- `late_checkout`.
- `holiday_checkin`.
- `holiday_checkout`.

currencyStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#currency)

The check-in and check-out price currency. Is the same as the hotel currency.

inclusionStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#inclusion)

The check-in and check-out inclusion.

ℹ️

The possible values:

- `unspecified`.
- `included`.
- `not_included`.

priceStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#price)

The check-in or check-out price in the hotel currency.

children\[Object\]required

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#children)

The children extra beds’ policy information.

age\_startIntrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#age_start)

The minimum child age for the children extra bed policy being applied.

age\_endIntrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#age_end)

The maximum child age for the children extra bed policy being applied.

currencyStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#currency)

The child extra bed price currency. Is the same as the hotel currency.

extra\_bedStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#extra_bed)

The extra bed for a child availability.

ℹ️

The possible values:

- `unspecified`.
- `available`.
- `unavailable`.

priceStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#price)

The child extra bed price in the hotel currency.

children\_meal\[Object\]required

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#children_meal)

The children meals’ policy information.

age\_startIntrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#age_start)

The minimum child age for the children meal policy being applied.

age\_endIntrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#age_end)

The maximum child age for the children meal policy being applied.

currencyStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#currency)

The children meal price currency. Is the same as the hotel currency.

inclusionStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#inclusion)

The children meal inclusion.

ℹ️

The possible values:

- `unspecified`.
- `included`.
- `not_included`.

meal\_typeStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#meal_type)

The children meal type.

ℹ️

The possible values:

- `unspecified`.
- `all-inclusive`.
- `breakfast`.
- `breakfast-buffet`.
- `continental-breakfast`.
- `dinner`.
- `full-board`.
- `half-board`.
- `lunch`.
- `nomeal`.
- `some-meal`.
- `english-breakfast`.
- `american-breakfast`.
- `asian-breakfast`.
- `chinese-breakfast`.
- `israeli-breakfast`.
- `japanese-breakfast`.
- `scandinavian-breakfast`.
- `scottish-breakfast`.
- `breakfast-for-1`.
- `breakfast-for-2`.
- `super-all-inclusive`.
- `soft-all-inclusive`.
- `ultra-all-inclusive`.
- `half-board-lunch`.
- `half-board-dinner`.

priceStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#price)

The children meal price in the hotel currency.

cot\[Object\]required

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#cot)

The cots’ policy information.

amountIntrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#amount)

The available cot number.

currencyStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#currency)

The cot price currency. Is the same as the hotel currency.

inclusionStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#inclusion)

The cot inclusion.

ℹ️

The possible values:

- `unspecified`.
- `included`.
- `not_included`.

priceStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#price)

The cot price in the hotel currency.

price\_unitStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#price_unit)

The cot price unit.

ℹ️

The possible values:

- `unspecified`.
- `per_guest_per_night`.
- `per_guest_per_stay`.
- `per_room_per_night`.
- `per_room_per_stay`.
- `per_hour`.
- `per_week`.

deposit\[Object\]required

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#deposit)

The deposit information.

availabilityStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#availability)

The deposit availability.

ℹ️

The possible values:

- `unspecified`.
- `available`.
- `unavailable`.

currencyStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#currency)

The deposit amount currency. Is the same as the hotel currency.

deposit\_typeStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#deposit_type)

The deposit type.

ℹ️

The possible values:

- `unspecified`.
- `pet`.
- `breakage`.
- `keys`.

payment\_typeStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#payment_type)

The deposit payment type.

ℹ️

The possible values:

- `unspecified`.
- `cash`.
- `card`.

priceStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#price)

The deposit amount in the hotel currency.

price\_unitStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#price_unit)

The deposit amount unit.

ℹ️

The possible values:

- `unspecified`.
- `per_guest_per_night`.
- `per_guest_per_stay`.
- `per_room_per_night`.
- `per_room_per_stay`.
- `per_hour`.
- `per_week`.

pricing\_methodStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#pricing_method)

The deposit pricing method.

ℹ️

The possible values:

- `unspecified`.
- `percent`.
- `fixed`.

extra\_bed\[Object\]required

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#extra_bed)

The adult extra beds’ policy information.

amountIntrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#amount)

The available extra bed number.

currencyStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#currency)

The extra bed price currency. Is the same as the hotel currency.

inclusionStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#inclusion)

The extra bed inclusion.

ℹ️

The possible values:

- `unspecified`.
- `included`.
- `not_included`.

priceStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#price)

The extra bed price in the hotel currency.

price\_unitStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#price_unit)

The extra bed price unit.

ℹ️

The possible values:

- `unspecified`.
- `per_guest_per_night`.
- `per_guest_per_stay`.
- `per_room_per_night`.
- `per_room_per_stay`.
- `per_hour`.
- `per_week`.

internet\[Object\]required

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#internet)

The internet policy information.

currencyStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#currency)

The internet price currency. Is the same as the hotel currency.

inclusionStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#inclusion)

The internet inclusion.

ℹ️

The possible values:

- `unspecified`.
- `included`.
- `not_included`.

internet\_typeStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#internet_type)

The internet type.

ℹ️

The possible values:

- `unspecified`.
- `wireless`.
- `wired`.

priceStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#price)

The internet price in the hotel currency.

price\_unitStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#price_unit)

The internet price unit.

ℹ️

The possible values:

- `unspecified`.
- `per_guest_per_night`.
- `per_guest_per_stay`.
- `per_room_per_night`.
- `per_room_per_stay`.
- `per_hour`.
- `per_week`.

work\_areaStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#work_area)

The internet coverage area.

ℹ️

The possible values:

- `unspecified`.
- `hotel`.
- `room`.

meal\[Object\]required

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#meal)

The adult meals’ policy information.

currencyStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#currency)

The meal price currency. Is the same as the hotel currency.

inclusionStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#inclusion)

The meal inclusion.

ℹ️

The possible values:

- `unspecified`.
- `included`.
- `not_included`.

meal\_typeStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#meal_type)

The meal type.

ℹ️

The possible values:

- `unspecified`.
- `all-inclusive`.
- `breakfast`.
- `breakfast-buffet`.
- `continental-breakfast`.
- `dinner`.
- `full-board`.
- `half-board`.
- `lunch`.
- `nomeal`.
- `some-meal`.
- `english-breakfast`.
- `american-breakfast`.
- `asian-breakfast`.
- `chinese-breakfast`.
- `israeli-breakfast`.
- `japanese-breakfast`.
- `scandinavian-breakfast`.
- `scottish-breakfast`.
- `breakfast-for-1`.
- `breakfast-for-2`.
- `super-all-inclusive`.
- `soft-all-inclusive`.
- `ultra-all-inclusive`.
- `half-board-lunch`.
- `half-board-dinner`.

priceStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#price)

The meal price in the hotel currency.

no\_show\[Object\]required

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#no_show)

The no-show policy information.

availabilityStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#availability)

The no-show availability.

ℹ️

The possible values:

- `unspecified`.
- `available`.
- `unavailable`.

day\_periodStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#day_period)

The time period related to the time value, used for fields with a 12-hour format.

ℹ️

The possible values:

- `unspecified` — period is not specified; use with caution.
- `before_midday` — AM (before 12:00 noon).
- `after_midday` — PM (after 12:00 noon).

timeStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#time)

The applicable time for no-show. The local time in the `HH:MM:SS` format (24-hour).

parkingObjectrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#parking)

The parking policy information.

currencyStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#currency)

The parking price currency. Is the same as the hotel currency.

inclusionStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#inclusion)

The parking inclusion.

ℹ️

The possible values:

- `unspecified`.
- `included`.
- `not_included`.

priceStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#price)

The parking price in the hotel currency.

price\_unitStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#price_unit)

The parking price unit.

ℹ️

The possible values:

- `unspecified`.
- `per_car_per_night`.
- `per_car_per_stay`.
- `per_guest_per_night`.
- `per_guest_per_stay`.
- `per_room_per_night`.
- `per_room_per_stay`.
- `per_hour`.
- `per_week`.

territory\_typeStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#territory_type)

The parking territory type.

ℹ️

The possible values:

- `unspecified`.
- `on_side`.
- `off_side`.

pets\[Object\]required

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#pets)

The pets’ accommodation policy information.

currencyStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#currency)

The pet accommodation price currency. Is the same as the hotel currency.

inclusionStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#inclusion)

The pet accommodation inclusion.

ℹ️

The possible values:

- `unspecified`.
- `included`.
- `not_included`.

pets\_typeStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#pets_type)

The pet weight type.

ℹ️

The possible values:

- `unspecified` — no information on the pet weight.
- `lt_5kg` — the pet weight is less than 5 kg.
- `gt_5kg` — the pet weight is greater than 5 kg.

priceStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#price)

The pet accommodation price in the hotel currency.

price\_unitStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#price_unit)

The pet accommodation price unit.

ℹ️

The possible values:

- `unspecified`.
- `per_guest_per_night`.
- `per_guest_per_stay`.
- `per_room_per_night`.
- `per_room_per_stay`.
- `per_hour`.
- `per_week`.

shuttle\[Object\]required

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#shuttle)

The shuttles’ policy information.

currencyStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#currency)

The shuttle price currency. Is the same as the hotel currency.

destination\_typeStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#destination_type)

The shuttle destination type.

ℹ️

The possible values:

- `unspecified`.
- `airport`.
- `train`.
- `ship`.
- `airport_train`.

inclusionStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#inclusion)

The shuttle inclusion.

ℹ️

The possible values:

- `unspecified`.
- `included`.
- `not_included`.

shuttle\_typeStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#shuttle_type)

The shuttle type.

ℹ️

The possible values:

- `unspecified`.
- `one_way`.
- `two_ways`.

priceStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#price)

The shuttle price in the hotel currency.

visa\[Object\]required

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#visa)

The visa support policy information.

visa\_supportStringrequired

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#visa_support)

The visa support for the embassy of the hotel country.

ℹ️

The possible values:

- `unspecified` — no information on the visa support.
- `support_enable` — the visa supported is available.

metapolicy\_extra\_infoString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#metapolicy_extra_info)

The additional hotel information. Is the same as the section “Extra info” from hotel pages on the core website.

In the field, you can find taxes and fees not included in the booking price.

The data from the field must be shown to the end user.

phoneString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#phone)

The hotel phone number.

policy\_struct\[Object\]

deprecated

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#policy_struct)

The additional accommodation conditions. Is the same as the section “Important - Please Note” from hotel pages on the core website.

In the field, you can find taxes and fees not included in the booking price.

The data from the field is obligatory for showing to the end user.

paragraphs\[String\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#paragraphs)

The policy itself.

titleString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#title)

The policy title.

postal\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#postal_code)

The hotel postal code.

regionObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#region)

The region where the hotel is located.

country\_codeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#country_code)

Hotel’s country code (capital Latin letters, according to [ISO 3166-1 alpha-2](https://en.wikipedia.org/wiki/ISO_3166-1_alpha-2 "") standard).

iataString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#iata)

The region airport [IATA](https://en.wikipedia.org/wiki/IATA_airport_code "") code.

idString

deprecated

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#id)

The unique ID of the region where the hotel is located.

nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#name)

The name of the region where the hotel is located.

typeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#type)

The type of the region where the hotel is located.

ℹ️

- The possible values:
  - `Airport`.
  - `Bus Station`.
  - `City`.
  - `Continent`.
  - `Country`.
  - `Multi-City (Vicinity)`.
  - `Multi-Railway Station`.
  - `Multi-Region (within a country)`.
  - `Neighborhood`.
  - `Point of Interest`.
  - `Province (State)`.
  - `Railway Station`.
  - `Street`.
  - `Subway (Entrace)`.

room\_groupsObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#room_groups)

The list of the hotel room groups.

images\[String\]

deprecated

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#images)

The list of the URLs for the room images.

⚠️

Please use the `images_ext` field instead of this one.

ℹ️

- The recommended method for displaying these images in our UI (e.g., direct linking to the provided URLs).
- We do not block users arbitrarily; restrictions are only applied in case of suspected DDoS attacks.
- Each URL has the `{size}` placeholder. Meaning, the size of the image you can get.

  - The possible size meanings:
    - `crop` — the image is fit by the width and is cut equally from the bottom and top till the middle part of the height.
    - `fit-h` — the image is fit into the rectangle by the height.
    - `fit-w` — the image is scaled so that its width fits the given value, and the height is adjusted proportionally.
    - `fit-w-min` — the image is scaled so that its width is at least the specified value (if it’s smaller, it is enlarged; if it’s larger, it is reduced), while the height is adjusted proportionally. No cropping occurs.
    - `fit` — the image is fit into the rectangle by the size in question.
  - The possible values:
    - `1024x768` — fit.
    - `x220` — fit-h.
    - `x500` — fit-h.
    - `x768` — fit-h.
    - `40x40` — crop.
    - `80x80` — crop.
    - `100x100` — crop.
    - `120x120` — crop.
    - `241x241` — crop.
    - `240x240` — crop.
    - `154x105` — crop.
    - `170x154` — crop.
    - `640x350` — crop.
    - `320x175` — crop.
    - `200x200` — crop.
    - `1080x522` — crop.
    - `750x400` — crop.
    - `640x400` — crop.
    - `120x90` — crop.
    - `90x75` — crop.
    - `x300` — fit-h.
    - `x600` — fit-h.
    - `100x130` — crop.
    - `x296` — fit-h.
    - `100x50` — crop.
    - `x100` — fit-h.
    - `100x` — fit-w.
    - `640x230` — crop.
    - `370x` — fit-w.
    - `645x255` — crop.
    - `450x161` — crop.
    - `x102` — fit-h.
    - `225x60` — fit.
    - `828x560` — fit.
    - `640x640` — crop.
    - `196x196` — crop.
    - `1298x` — fit-w.
    - `295x220` — crop.
    - `2048x2048` — crop.
    - `304x` — fit-w.
    - `304x140` — crop.
    - `x700` — fit-h.
    - `112x112` — crop.
    - `695x` — fit-w-min.
    - `1300x620` — fit-w.
    - `2600x1240` — fit-w.
    - `600x313` — fit-w.
    - `1200x616` — fit-w.
    - `326x220` — fit-w.
    - `768x1024` — fit-h.
    - `900x900` — crop.
    - `1920x1080` — fit.
    - `1080x1920` — fit-h.
    - `x1080` — fit-h.
    - `x1920` — fit-h.
    - `1920x` — fit-w.
    - `1080x` — fit-w.

images\_ext\[Object\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#images_ext)

Information about the room images divided into categories.

category\_slugString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#category_slug)

The room image category.

ℹ️

- The possible values:
  - `unspecified` — unspecified.
  - `balcony` — balconies.
  - `bathroom` — bathrooms.
  - `beach` — beaches.
  - `business` — business zone.
  - `entertainment` — entertainment zones.
  - `exterior` — hotel exterior.
  - `guest_rooms` — guest rooms.
  - `hotel_front` — hotel front.
  - `hotel_rooms` — hotel rooms.
  - `lobby` — lobby.
  - `meal` — meals.
  - `outside` — hotel outside view.
  - `pool` — pools.
  - `spa` — SPA zones.
  - `sports` — sport zones.
  - `children` — children zones.
  - `miscellaneous` — other.

urlString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#url)

The URL for the room image.

ℹ️

- The recommended method for displaying these images in our UI (e.g., direct linking to the provided URLs).
- We do not block users arbitrarily; restrictions are only applied in case of suspected DDoS attacks.
- Each URL has the `{size}` placeholder. Meaning, the size of the image you can get.

  - The possible size meanings:
    - `crop` — the image is fit by the width and is cut equally from the bottom and top till the middle part of the height.
    - `fit-h` — the image is fit into the rectangle by the height.
    - `fit-w` — the image is scaled so that its width fits the given value, and the height is adjusted proportionally.
    - `fit-w-min` — the image is scaled so that its width is at least the specified value (if it’s smaller, it is enlarged; if it’s larger, it is reduced), while the height is adjusted proportionally. No cropping occurs.
    - `fit` — the image is fit into the rectangle by the size in question.
  - The possible values:
    - `1024x768` — fit.
    - `x220` — fit-h.
    - `x500` — fit-h.
    - `x768` — fit-h.
    - `40x40` — crop.
    - `80x80` — crop.
    - `100x100` — crop.
    - `120x120` — crop.
    - `241x241` — crop.
    - `240x240` — crop.
    - `154x105` — crop.
    - `170x154` — crop.
    - `640x350` — crop.
    - `320x175` — crop.
    - `200x200` — crop.
    - `1080x522` — crop.
    - `750x400` — crop.
    - `640x400` — crop.
    - `120x90` — crop.
    - `90x75` — crop.
    - `x300` — fit-h.
    - `x600` — fit-h.
    - `100x130` — crop.
    - `x296` — fit-h.
    - `100x50` — crop.
    - `x100` — fit-h.
    - `100x` — fit-w.
    - `640x230` — crop.
    - `370x` — fit-w.
    - `645x255` — crop.
    - `450x161` — crop.
    - `x102` — fit-h.
    - `225x60` — fit.
    - `828x560` — fit.
    - `640x640` — crop.
    - `196x196` — crop.
    - `1298x` — fit-w.
    - `295x220` — crop.
    - `2048x2048` — crop.
    - `304x` — fit-w.
    - `304x140` — crop.
    - `x700` — fit-h.
    - `112x112` — crop.
    - `695x` — fit-w-min.
    - `1300x620` — fit-w.
    - `2600x1240` — fit-w.
    - `600x313` — fit-w.
    - `1200x616` — fit-w.
    - `326x220` — fit-w.
    - `768x1024` — fit-h.
    - `900x900` — crop.
    - `1920x1080` — fit.
    - `1080x1920` — fit-h.
    - `x1080` — fit-h.
    - `x1920` — fit-h.
    - `1920x` — fit-w.
    - `1080x` — fit-w.

nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#name)

The full room name.

room\_amenities\[String\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#room_amenities)

The room amenity list.

To get all available room amenities and their definitions, use the `room_amenities` field from the [Retrieve hotel static data](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-static-data/ "") call.

room\_group\_idInt

deprecated

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#room_group_id)

The room ID.

rg\_extObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#rg_ext)

The room ID.

classInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#class)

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

qualityInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#quality)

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

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#sex)

The room gender restrictions.

ℹ️

The possible values:

- `0` — undefined.
- `1` — male.
- `2` — female.
- `3` — mixed.

bathroomInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#bathroom)

The room bathroom information.

ℹ️

The possible values:

- `0` — undefined.
- `1` — a shared bathroom.
- `2` — a private bathroom
- `3` — an external private bathroom.

beddingInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#bedding)

The room bedding information.

ℹ️

The possible values:

- `0` — undefined.
- `1` — a bunk bed.
- `2` — a single bed.
- `3` — a double bed.
- `4` — a twin bed.
- `7` — multiple beds.
- `8` — chair-bed.
- `9` — sofa.

familyInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#family)

Whether it is a family room or not.

ℹ️

The possible values:

- `0` — not a family room.
- `1` — a family room.

capacityInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#capacity)

The maximum number of main bed places without additional charges and excluding extra beds, cots, etc.

ℹ️

The possible values:

- `0` — undefined.
- `1` — single.
- `2` — double.
- `3` — triple.
- `4` — quadruple.
- `5` — quintuple.
- `6` — sextuple.

clubInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#club)

Whether it is a club room or not.

ℹ️

The possible values:

- `0` — not a club room.
- `1` — a club room.

bedroomsInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#bedrooms)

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

balconyInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#balcony)

Whether there is a balcony or not.

ℹ️

The possible values:

- `0` — no balcony.
- `1` — a balcony.

viewInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#view)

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

floorInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#floor)

The room floor Information.

ℹ️

The possible values:

- `0` — undefined.
- `1` — a penthouse floor.
- `2` — a duplex floor.
- `3` — a basement floor.
- `4` — an attic floor.

sizeNumber

beta

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#size)

Room area in square meters.

⚠️

This field is in beta and may be changed or removed in the future.

name\_structObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#name_struct)

The structured room name.

bathroomString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#bathroom)

The room bathroom information.

Has the `null` value, if it is a private bathroom.

bedding\_typeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#bedding_type)

The room bedding information.

main\_nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#main_name)

The room name.

star\_ratingInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#star_rating)

The hotel rating on a scale from `1` to `5`. Has the `0` value for no available rating.

ℹ️

- The minimum value is `0`.
- The maximum value is `5`.

serp\_filters\[String\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#serp_filters)

The list of amenities for the hotel selection based on a cumulative set of features from:

- All the hotels’ rates.
- And common hotels’ features.

To get all available room amenities and their definitions, use the `serp_filters` field from the [Retrieve hotel static data](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-static-data/ "") call.

star\_certificateObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#star_certificate)

Information about the hotel star certificate.

Applicable only for hotels in some specific countries.

Has the `null` value if there is no information about the star certificate.

valid\_toString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#valid_to)

The valid true date.

certificate\_idString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#certificate_id)

The certificate ID.

Has the `null` value if there is no information about the certificate ID.

is\_closedBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#is_closed)

Whether the hotel property is closed or not.

keys\_pickupObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#keys_pickup)

Information about how to pick up the hotel room keys.

typeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#type)

The picking-up type.

ℹ️

The possible values:

- `unspecified` — no instructions.
- `phone` — get the keys with a call. To get the instructions, call the phone number in the `phone` field of this object.
- `address` — get the keys on the address specified in the `apartment_office_address` field of this object.
- `smartlock` — get the keys in a smart lock. Can be opened with an app or code.
- `keypad` — get the keys in a lock with a keypad.
- `lockbox` — get the keys in a lock box.
- `reception` — get the keys at the 24-hour reception.

phoneString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#phone)

The phone number for contacting purposes. The phone number must be valid.

ℹ️

- The minimum length is `5` characters.
- The maximum length is `35` characters.

is\_contactlessBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#is_contactless)

Whether the hotel room keys’ pick-up is contactless or not.

emailString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#email)

The email address for contacting purposes. The email address must be valid.

apartment\_office\_addressString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#apartment_office_address)

The actual pick-up reception address.

apartment\_extra\_informationString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#apartment_extra_information)

The additional pick-up information.

distance\_centerNumber

beta

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#distance_center)

Distance from the property to the city center, in meters.

⚠️

This field is in beta and may be changed or removed in the future.

factsObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#facts)

The hotel information.

floors\_numberInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#floors_number)

The floors number.

registerObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#register)

Information about the hotel registration in the FSA register.

Applicable only for hotels in some specific countries.

Has the `null` value if there is no information about the registration.

recordString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#record)

Registration number in the FSA register.

linkString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#link)

Link to the FSA register.

emailString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#email)

The hotel email address in the FSA register.

phoneString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#phone)

The hotel phone number in the FSA register.

statusString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#status)

Status of the object in the FSA register. Determines whether the object can be displayed and sold. Possible values:

- `Active` — the object can be both displayed and sold.
- `Suspended` — the object can be displayed, but selling is not available.
- `Terminated` — the object cannot be displayed or sold.
- `Unspecified` — status is unknown, used for unexpected values from an external source.

kindString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#kind)

The hotel type in the FSA register.

ℹ️

The possible values:

- `unspecified` — hotel type is not specified.
- `hotel` — classic hotel.
- `camping` — camping, accommodation in nature (tents, cabins, etc.).
- `resort` — resort hotel, often with leisure or recreational facilities.
- `sanatorium` — sanatorium, health and wellness facility.
- `guesthouse` — guesthouse, small private accommodation.

nameString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#name)

Name of the hotel in the FSA register.

addressString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#address)

The hotel address in the FSA register.

status\_end\_dateString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#status_end_date)

Expiry date of the object in the FSA register.

roomsObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#rooms)

Information about hotel rooms from the FSA register.

rooms\_countInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#rooms_count)

Number of rooms by category.

category\_typeString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#category_type)

Name of room categories.

fsa\_kindString

cancelled

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#fsa_kind)

The hotel type in the FSA register.

ℹ️

The possible values:

- `unspecified` — hotel type is not specified.
- `hotel` — classic hotel.
- `camping` — camping, accommodation in nature (tents, cabins, etc.).
- `resort` — resort hotel, often with leisure or recreational facilities.
- `sanatorium` — sanatorium, health and wellness facility.
- `guesthouse` — guesthouse, small private accommodation.

fsa\_nameString

cancelled

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#fsa_name)

Name of the hotel in the FSA register.

rooms\_numberInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#rooms_number)

The rooms number.

year\_builtInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#year_built)

The construction year.

year\_renovatedInt

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#year_renovated)

The renovation year.

electricityObject

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#electricity)

The socket type.

frequency\[Int\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#frequency)

The sockets’ frequency.

voltage\[Int\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#voltage)

The sockets’ voltage.

sockets\[String\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#sockets)

The socket types.

To get all available socket types and their definitions, use the `socket_types` field from the [Retrieve hotel static data](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-static-data/ "") call.

payment\_methods\[String\]

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#payment_methods)

The card types accepted at the hotel when pay there.

ℹ️

The possible values:

- `unspecified` — unspecified.
- `american_express` — American Express.
- `cash` — cash.
- `china_unionpay` — China UnionPay.
- `diners_club` — Diners Club International.
- `euro_mastercard` — Euro/Mastercard.
- `jcb` — JCB.
- `maestro` — Maestro.
- `mastercard` — Mastercard.
- `switch_maestro` — Switch (Maestro).
- `visa` — Visa.
- `visa_debit` — Visa Debit.
- `vise_delta` — Visa Delta.
- `visa_electron` — Visa Electron.
- `pro100` — Pro100.

front\_desk\_time\_startString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#front_desk_time_start)

The reception opening time. The local time in the `HH:MM:SS` format.

front\_desk\_time\_endString

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#front_desk_time_end)

The reception closing time. The local time in the `HH:MM:SS` format.

is\_gender\_specification\_requiredBoolean

[Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/#is_gender_specification_required)

Whether the guests’ gender is required by the hotel or not.

## Response example [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/\#response-example)

```json
{
  "data": {
    "address": "100 South Grand Avenue, Los Angeles",
    "amenity_groups": [\
      {\
        "amenities": [\
          "Air conditioning",\
          "24-hour reception",\
          "Currency exchange",\
          "Smoke-free property",\
          "Heating",\
          "Newspapers",\
          "Express check-in/check-out",\
          "Garden",\
          "Terrace",\
          "Outdoor furniture",\
          "Electric car charging"\
        ],\
        "non_free_amenities": null,\
        "group_name": "General"\
      },\
      {\
        "amenities": [\
          "Room service",\
          "Bathrobe",\
          "Slippers",\
          "Toiletries"\
        ],\
        "non_free_amenities": null,\
        "group_name": "Rooms"\
      },\
      {\
        "amenities": [\
          "Accessibility features",\
          "Wheelchair Accessible",\
          "Wheelchair access to restaurant"\
        ],\
        "non_free_amenities": null,\
        "group_name": "Accessibility"\
      },\
      {\
        "amenities": [\
          "Ironing",\
          "Laundry",\
          "Concierge services",\
          "Dry-cleaning",\
          "Luggage storage",\
          "Telephone"\
        ],\
        "non_free_amenities": [\
          "Ironing",\
          "Laundry",\
          "Dry-cleaning"\
        ],\
        "group_name": "Services and amenities"\
      },\
      {\
        "amenities": [\
          "Bar",\
          "Breakfast",\
          "Restaurant"\
        ],\
        "non_free_amenities": null,\
        "group_name": "Meals"\
      },\
      {\
        "amenities": [\
          "Pets allowed (under 5 kg) (surcharge)"\
        ],\
        "non_free_amenities": [\
          "Pets allowed (under 5 kg) (surcharge)"\
        ],\
        "group_name": "Pets"\
      },\
      {\
        "amenities": [\
          "Extra decontamination measures",\
          "Personal protection equipment for guests",\
          "Contactless check-in and/or check-out",\
          "Additional measures against COVID-19"\
        ],\
        "non_free_amenities": null,\
        "group_name": "Health and Safety Measures"\
      }\
    ],
    "check_in_time": "15:00:00",
    "check_out_time": "12:00:00",
    "description_struct": [\
      {\
        "paragraphs": [\
          "Dreaming about a first-class hotel? Welcome to hotel «Conrad Los Angeles» is located in Los Angeles. This hotel is located nearby from the city center. You can take a walk and explore the neighbourhood area of the hotel. Places nearby: The Broad, Civic Center/Grand Park and Ahmanson Theatre."\
        ],\
        "title": "Location"\
      },\
      {\
        "paragraphs": [\
          "You can stop by the bar. It’s time to have a nice meal! Stop by the restaurant. Free Wi-Fi on the territory will help you to stay on-line. Specially for tourists who travel by car, there’s a parking zone.",\
          "The beauty and wellness services: a massage room, a sauna and a spa center. Guests who love doing sports will be able to enjoy a fitness center and a gym. Swimming fans are going to enjoy an outdoor pool. At the guests’ disposal, there’s also a laundry, dry cleaning, ironing, press and a concierge.",\
          "The staff of the hotel speaks English."\
        ],\
        "title": "At the hotel"\
      },\
      {\
        "paragraphs": [\
          "Guests will find the following in the room: a bathrobe and slippers. The room equipment depends on its category."\
        ],\
        "title": "Room amenities"\
      }\
    ],
    "email": "<laxav.gm@conradhotels.com>",
    "hotel_chain": "Hilton Hotels & Resorts",
    "hid": 10004834,
    "id": "conrad_los_angeles",
    "images_ext": [\
      {\
        "url": "https://cdn.worldota.net/t/{size}/content/df/1a/df1aeffad82e3fa22007e2008389d20d9374202b.jpeg",\
        "category_slug": "exterior"\
      },\
      {\
        "url": "https://cdn.worldota.net/t/{size}/content/aa/5e/aa5eec146eb35c836f8e9a3932206ed8a0059a28.JPEG",\
        "category_slug": "lobby"\
      }\
    ],
    "kind": "Hotel",
    "latitude": 34.05554,
    "longitude": -118.24875,
    "name": "Conrad Los Angeles",
    "metapolicy_struct": {
      "add_fee": [],
      "check_in_check_out": [],
      "children": [],
      "children_meal": [],
      "cot": [],
      "deposit": [\
        {\
          "availability": "available",\
          "currency": "USD",\
          "deposit_type": "unspecified",\
          "payment_type": "unspecified",\
          "price": "300",\
          "price_unit": "per_room_per_night",\
          "pricing_method": "fixed"\
        },\
        {\
          "availability": "available",\
          "currency": "USD",\
          "deposit_type": "pet",\
          "payment_type": "unspecified",\
          "price": "100",\
          "price_unit": "per_room_per_stay",\
          "pricing_method": "fixed"\
        }\
      ],
      "extra_bed": [],
      "internet": [],
      "meal": [],
      "no_show": {
        "availability": "unspecified",
        "day_period": "unspecified",
        "time": ""
      },
      "parking": [],
      "pets": [\
        {\
          "currency": "USD",\
          "inclusion": "not_included",\
          "pets_type": "unspecified",\
          "price": "100",\
          "price_unit": "per_room_per_stay"\
        }\
      ],
      "shuttle": [],
      "visa": {
        "visa_support": "unspecified"
      }
    },
    "metapolicy_extra_info": "Front desk is open 24/7.\nGuests are required to show a photo identification and credit card upon check-in. \r\n\r\nAll Special Requests are subject to availability and additional charges may apply.\r\n\r\nThe hotel serves breakfasts a la carte with amount limits.",
    "phone": "+12133498585",
    "policy_struct": [\
      {\
        "paragraphs": [\
          "Information about the type of meals included in the price is indicated in the rate details."\
        ],\
        "title": "Meals"\
      },\
      {\
        "paragraphs": [\
          "A deposit of 300.00 USD per day will be required at check-in to cover any potential damages.",\
          "Pet deposit is required. Cost: 100.00 USD per room per stay."\
        ],\
        "title": "Special living conditions"\
      },\
      {\
        "paragraphs": [\
          "Guests are required to show a photo identification and credit card upon check-in. \r",\
          "\r",\
          "All Special Requests are subject to availability and additional charges may apply.\r",\
          "\r",\
          "The hotel serves breakfasts a la carte with amount limits."\
        ],\
        "title": "Extra info"\
      }\
    ],
    "postal_code": "90012",
    "region": {
      "country_code": "US",
      "iata": "LAX",
      "id": 2011,
      "name": "Los Angeles",
      "type": "City"
    },
    "room_groups": [\
      {\
        "name": "Deluxe room ",\
        "images": [\
          "https://cdn.worldota.net/t/{size}/content/c0/de/c0dea9e5760f33c2b101ed14577e168b3f36c74f.jpeg",\
          "https://cdn.worldota.net/t/{size}/content/b4/53/b4535084864c6ae5a55afa9bd7318b4b00bf6872.jpeg"\
        ],\
        "images_ext": [\
          {\
            "url": "https://cdn.worldota.net/t/{size}/content/c0/de/c0dea9e5760f33c2b101ed14577e168b3f36c74f.jpeg",\
            "category_slug": "unspecified"\
          },\
          {\
            "url": "https://cdn.worldota.net/t/{size}/content/b4/53/b4535084864c6ae5a55afa9bd7318b4b00bf6872.jpeg",\
            "category_slug": "unspecified"\
          }\
        ],\
        "name_struct": {\
          "bathroom": "",\
          "bedding_type": "",\
          "main_name": "Deluxe room"\
        },\
        "room_amenities": [\
          "air-conditioning",\
          "bathrobe",\
          "blackout-blinds",\
          "coffee",\
          "fridge",\
          "hairdryer",\
          "heating",\
          "hypoallergenic",\
          "mini-bar",\
          "private-bathroom",\
          "safe",\
          "slippers",\
          "tea",\
          "tea-or-coffee",\
          "telephone",\
          "toiletries",\
          "towels",\
          "tv",\
          "wardrobe",\
          "wi-fi"\
        ],\
        "room_group_id": 28,\
        "rg_ext": {\
          "balcony": 0,\
          "bathroom": 2,\
          "bedding": 0,\
          "bedrooms": 0,\
          "capacity": 0,\
          "club": 0,\
          "family": 0,\
          "floor": 0,\
          "quality": 6,\
          "class": 3,\
          "sex": 0,\
          "view": 0\
        },\
        "size": null\
      },\
      {\
        "name": "Deluxe Quadruple room ",\
        "images": [\
          "https://cdn.worldota.net/t/{size}/ostrovok/b2/12/b2127fc5d2977ce9904c34c44abd0422fef9fd5a.jpeg",\
          "https://cdn.worldota.net/t/{size}/content/c0/de/c0dea9e5760f33c2b101ed14577e168b3f36c74f.jpeg"\
        ],\
        "images_ext": [\
          {\
            "url": "https://cdn.worldota.net/t/{size}/ostrovok/b2/12/b2127fc5d2977ce9904c34c44abd0422fef9fd5a.jpeg",\
            "category_slug": "unspecified"\
          },\
          {\
            "url": "https://cdn.worldota.net/t/{size}/content/c0/de/c0dea9e5760f33c2b101ed14577e168b3f36c74f.jpeg",\
            "category_slug": "unspecified"\
          }\
        ],\
        "name_struct": {\
          "bathroom": "",\
          "bedding_type": "",\
          "main_name": "Deluxe Quadruple room"\
        },\
        "room_amenities": [\
          "air-conditioning",\
          "bathrobe",\
          "blackout-blinds",\
          "coffee",\
          "fridge",\
          "hairdryer",\
          "heating",\
          "hypoallergenic",\
          "mini-bar",\
          "private-bathroom",\
          "safe",\
          "slippers",\
          "tea",\
          "tea-or-coffee",\
          "telephone",\
          "toiletries",\
          "towels",\
          "tv",\
          "wardrobe",\
          "wi-fi"\
        ],\
        "room_group_id": 22590068,\
        "rg_ext": {\
          "balcony": 0,\
          "bathroom": 2,\
          "bedding": 0,\
          "bedrooms": 0,\
          "capacity": 4,\
          "club": 0,\
          "family": 0,\
          "floor": 0,\
          "quality": 6,\
          "class": 3,\
          "sex": 0,\
          "view": 0\
        }\
      },\
      {\
        "name": "Deluxe Double room full double bed",\
        "images": [\
          "https://cdn.worldota.net/t/{size}/content/c0/de/c0dea9e5760f33c2b101ed14577e168b3f36c74f.jpeg",\
          "https://cdn.worldota.net/t/{size}/content/ef/71/ef7100fa9497b7805c3991e9c3028f08345852bc.jpeg"\
        ],\
        "images_ext": [\
          {\
            "url": "https://cdn.worldota.net/t/{size}/content/c0/de/c0dea9e5760f33c2b101ed14577e168b3f36c74f.jpeg",\
            "category_slug": "unspecified"\
          },\
          {\
            "url": "https://cdn.worldota.net/t/{size}/content/ef/71/ef7100fa9497b7805c3991e9c3028f08345852bc.jpeg",\
            "category_slug": "unspecified"\
          }\
        ],\
        "name_struct": {\
          "bathroom": "",\
          "bedding_type": "full double bed",\
          "main_name": "Deluxe Double room"\
        },\
        "room_amenities": [\
          "air-conditioning",\
          "bathrobe",\
          "blackout-blinds",\
          "coffee",\
          "fridge",\
          "hairdryer",\
          "heating",\
          "hypoallergenic",\
          "mini-bar",\
          "private-bathroom",\
          "safe",\
          "slippers",\
          "tea",\
          "tea-or-coffee",\
          "telephone",\
          "toiletries",\
          "towels",\
          "tv",\
          "wardrobe",\
          "wi-fi"\
        ],\
        "room_group_id": 130,\
        "rg_ext": {\
          "balcony": 0,\
          "bathroom": 2,\
          "bedding": 3,\
          "bedrooms": 0,\
          "capacity": 2,\
          "club": 0,\
          "family": 0,\
          "floor": 0,\
          "quality": 6,\
          "class": 3,\
          "sex": 0,\
          "view": 0\
        }\
      },\
      {\
        "name": "Deluxe Double room twin beds",\
        "images": [\
          "https://cdn.worldota.net/t/{size}/ostrovok/b2/12/b2127fc5d2977ce9904c34c44abd0422fef9fd5a.jpeg",\
          "https://cdn.worldota.net/t/{size}/content/ef/71/ef7100fa9497b7805c3991e9c3028f08345852bc.jpeg"\
        ],\
        "images_ext": [\
          {\
            "url": "https://cdn.worldota.net/t/{size}/ostrovok/b2/12/b2127fc5d2977ce9904c34c44abd0422fef9fd5a.jpeg",\
            "category_slug": "unspecified"\
          },\
          {\
            "url": "https://cdn.worldota.net/t/{size}/content/ef/71/ef7100fa9497b7805c3991e9c3028f08345852bc.jpeg",\
            "category_slug": "unspecified"\
          }\
        ],\
        "name_struct": {\
          "bathroom": "",\
          "bedding_type": "twin beds",\
          "main_name": "Deluxe Double room"\
        },\
        "room_amenities": [\
          "private-bathroom"\
        ],\
        "room_group_id": 131,\
        "rg_ext": {\
          "balcony": 0,\
          "bathroom": 2,\
          "bedding": 4,\
          "bedrooms": 0,\
          "capacity": 2,\
          "club": 0,\
          "family": 0,\
          "floor": 0,\
          "quality": 6,\
          "class": 3,\
          "sex": 0,\
          "view": 0\
        }\
      },\
      {\
        "name": "Premium Mobility Accessible Tub room ",\
        "images": [\
          "https://cdn.worldota.net/t/{size}/ostrovok/fe/12/fe12daebe3e5296f838bbf1e8063bae338486ae9.jpeg"\
        ],\
        "images_ext": [\
          {\
            "url": "https://cdn.worldota.net/t/{size}/ostrovok/fe/12/fe12daebe3e5296f838bbf1e8063bae338486ae9.jpeg",\
            "category_slug": "unspecified"\
          }\
        ],\
        "name_struct": {\
          "bathroom": "",\
          "bedding_type": "",\
          "main_name": "Premium Mobility Accessible Tub room"\
        },\
        "room_amenities": [\
          "air-conditioning",\
          "private-bathroom",\
          "tea-or-coffee",\
          "toiletries"\
        ],\
        "room_group_id": 27,\
        "rg_ext": {\
          "balcony": 0,\
          "bathroom": 2,\
          "bedding": 0,\
          "bedrooms": 0,\
          "capacity": 0,\
          "club": 0,\
          "family": 0,\
          "floor": 0,\
          "quality": 8,\
          "class": 3,\
          "sex": 0,\
          "view": 0\
        }\
      },\
      {\
        "name": "Premium Mobility Accessible Tub room with view ",\
        "images": [\
          "https://cdn.worldota.net/t/{size}/ostrovok/fe/12/fe12daebe3e5296f838bbf1e8063bae338486ae9.jpeg"\
        ],\
        "images_ext": [\
          {\
            "url": "https://cdn.worldota.net/t/{size}/ostrovok/fe/12/fe12daebe3e5296f838bbf1e8063bae338486ae9.jpeg",\
            "category_slug": "unspecified"\
          }\
        ],\
        "name_struct": {\
          "bathroom": "",\
          "bedding_type": "",\
          "main_name": "Premium Mobility Accessible Tub room with view"\
        },\
        "room_amenities": [\
          "private-bathroom"\
        ],\
        "room_group_id": 18395796,\
        "rg_ext": {\
          "balcony": 0,\
          "bathroom": 2,\
          "bedding": 0,\
          "bedrooms": 0,\
          "capacity": 0,\
          "club": 0,\
          "family": 0,\
          "floor": 0,\
          "quality": 8,\
          "class": 3,\
          "sex": 0,\
          "view": 37\
        }\
      },\
      {\
        "name": "Premium Mobility Accessible Tub Quadruple room with view ",\
        "images": [\
          "https://cdn.worldota.net/t/{size}/ostrovok/fe/12/fe12daebe3e5296f838bbf1e8063bae338486ae9.jpeg"\
        ],\
        "images_ext": [\
          {\
            "url": "https://cdn.worldota.net/t/{size}/ostrovok/fe/12/fe12daebe3e5296f838bbf1e8063bae338486ae9.jpeg",\
            "category_slug": "unspecified"\
          }\
        ],\
        "name_struct": {\
          "bathroom": "",\
          "bedding_type": "",\
          "main_name": "Premium Mobility Accessible Tub Quadruple room with view"\
        },\
        "room_amenities": [\
          "private-bathroom"\
        ],\
        "room_group_id": 22590100,\
        "rg_ext": {\
          "balcony": 0,\
          "bathroom": 2,\
          "bedding": 0,\
          "bedrooms": 0,\
          "capacity": 4,\
          "club": 0,\
          "family": 0,\
          "floor": 0,\
          "quality": 8,\
          "class": 3,\
          "sex": 0,\
          "view": 37\
        }\
      }\
    ],
    "star_rating": 5,
    "serp_filters": [\
      "has_internet",\
      "has_parking",\
      "has_pool",\
      "has_fitness",\
      "has_meal",\
      "has_disabled_support",\
      "has_business",\
      "has_spa",\
      "air_conditioning",\
      "has_pets",\
      "has_ecar_charger"\
    ],
    "star_certificate": {
      "valid_to": "",
      "certificate_id": ""
    },
    "is_closed": false,
    "facts": {
      "electricity": {
        "frequency": [\
          60\
        ],
        "voltage": [\
          120\
        ],
        "sockets": [\
          "a",\
          "b"\
        ]
      },
      "kind": "",
      "star_rating": 0,
      "type": "",
      "floors_number": 25,
      "rooms_number": 305,
      "year_built": 2022,
      "year_renovated": 0,
      "register": {
        "record": "",
        "link": "",
        "email": "",
        "phone": "",
        "status": "",
        "fsa_kind": "unspecified",
        "kind": "unspecified",
        "fsa_name": "",
        "name": "",
        "address": "",
        "status_end_date": "",
        "rooms": []
      }
    },
    "payment_methods": [\
      "visa",\
      "jcb",\
      "master_card",\
      "american_express",\
      "china_unionpay",\
      "diners_club"\
    ],
    "front_desk_time_start": "00:00:00",
    "front_desk_time_end": "00:00:00",
    "is_gender_specification_required": false,
    "deleted": false,
    "keys_pickup": {
      "type": "unspecified",
      "phone": "",
      "is_contactless": false,
      "email": "",
      "apartment_office_address": "",
      "apartment_extra_information": ""
    },
    "distance_center": null,
    "images": [\
      "https://cdn.worldota.net/t/{size}/content/df/1a/df1aeffad82e3fa22007e2008389d20d9374202b.jpeg",\
      "https://cdn.worldota.net/t/{size}/content/aa/5e/aa5eec146eb35c836f8e9a3932206ed8a0059a28.JPEG"\
    ]
  },
  "debug": {
    "api_endpoint": {
      "endpoint": "api/b2b/v3/hotel/info",
      "is_active": true,
      "is_limited": true,
      "remaining": 29,
      "requests_number": 30,
      "reset": "2026-01-22T10:36:00",
      "seconds_number": 60
    },
    "request": {
      "hid": "10004834",
      "language": "en"
    },
    "method": "GET",
    "real_ip": "104.30.161.77",
    "request_id": "52676eb896c2f710c32dd4e602eba5a9",
    "key_id": 1234,
    "api_key_id": 1234,
    "utcnow": "2026-01-22T10:35:47.092120"
  },
  "status": "ok",
  "error": null
}
```

## Errors [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/\#errors)

### `hotel_not_found` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/\#hotel_not_found)

The hotel isn’t found.

### `unknown` [Permalink for this section](https://docs.emergingtravel.com/docs/affiliate-api/static-content/retrieve-hotel-content/\#unknown)

The error occurs if something else has gone wrong.