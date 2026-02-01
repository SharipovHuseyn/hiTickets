# Глобальная (global) коллекция для каждой страницы

Все глолбальные коллекции страниц должны быть объединены в общую группу в интерфейсе админки "Страницы".

Инструкция по добавлению полей в payload seo plugin: <https://payloadcms.com/docs/plugins/seo>

## Глобальная коллекция PageGlobals

Содержит базовые seo поля и данные для footer и header

- **logo fields group**
  - image src
  - image alt text
- **блок "Социальные сети и контакты"**
  - telegram bot link
  - email for feedback
  - telegram link
  - vk link
  - dzen link
- **seo fields group**
  - meta global fields
    - title suffix
    - meta description suffix
    - meta author
    - meta publisher
  - twitter global fields
    - twitter:site
    - twitter:creator
  - og global fields
    - og:site_name
- **footer данные**
  - блок "Важно"
    - description
  - блок "Копирайт"
    - description
- **search settings**
  - check on aviasales ticket availability (boolean)

## Описание структуры для глольных коллекций страниц

### Страницы

- Каждая страница имеет свою собственную глобальную коллекцию, которая содержит данные, специфичные для этой страницы.
- Список глобальных коллекций страниц:
  - airlines
  - airlines details flights
  - airports
  - airports details flights
  - cities
  - cities details flights
  - countries
  - countries details flights
  - flights
  - flights routes
  - flights search
  - flights route details
  - hotels
  - hotels search
  - hotels hotel details
  - railways
  - railways routes
  - railways route details
  - railways search
  - railways stations
  - railways station details
  - railways trains
  - railways train details
  - privacy policy (только seo поля + rich text content)
  - terms of use (только seo поля + rich text content)

### Поля глобальных коллекций страниц

- **seo поля через модуль seo payload**
  - title
  - description
  - meta image
  - canonical
  - robots
  - author
  - publisher
  - og fields group
    - og:title                (auto-generated from title)
    - og:description          (auto-generated from description)
    - og:image                (подсказа для поля "рекомендуемый размер 1200x630px")
    - og:image:alt            (auto-generated from meta image alt)
    - og:url                  (auto-generated from meta image src)
    - og:site_name            (auto-generated from PageGlobals global singletone)
    - og:locale
    - og:locale:alternate

  - twitter fields group
    - twitter:card          (value: summary_large_image)
    - twitter:title         (auto-generated from title)
    - twitter:description   (auto-generated from description)
    - twitter:image         (auto-generated from meta image src)
    - twitter:site          (auto-generated from PageGlobals global singletone)
    - twitter:creator       (auto-generated from PageGlobals global singletone)

- **hero блок**
  - title
  - subtitle
  - **background image fields group**
    - image src
    - image alt text

- **seo block**
  - title
  - text
  - **image fields group**
    - image src
    - image alt text
