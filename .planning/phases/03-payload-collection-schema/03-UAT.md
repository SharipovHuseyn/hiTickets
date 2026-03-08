---
status: complete
phase: 03-payload-collection-schema
source: [03-01-SUMMARY.md, 03-02-SUMMARY.md, 03-03-SUMMARY.md]
started: 2026-03-08T14:27:25Z
updated: 2026-03-08T14:29:00Z
---

## Current Test

[testing complete]

## Tests

### 1. ETG Region ID field in Cities
expected: Open any City record in Payload admin. At the bottom of the form there is a collapsible "ETG" section, collapsed by default. Expanding it reveals an "ETG Region ID" number field (empty).
result: pass

### 2. ETG Region ID field in Countries
expected: Open any Country record in Payload admin. Same "ETG" collapsible section appears at the bottom, collapsed by default. Expanding it reveals an "ETG Region ID" number field (empty).
result: skipped
reason: User skipped remaining tests

### 3. Hotels group in admin sidebar
expected: The Payload admin sidebar shows an "Отели" group containing a "Hotels" entry. Clicking it shows an empty list (no records yet).
result: skipped
reason: User skipped remaining tests

### 4. Hotels is read-only
expected: In the Hotels admin list view, there is no "Create New" button. If viewing a hotel record (if any exist), there are no Save/Edit/Delete controls — the collection is view-only.
result: skipped
reason: User skipped remaining tests

### 5. Hotels field schema visible
expected: When viewing a Hotels record (or via the schema in Payload admin), all expected fields are present: ETG Hotel ID, Название отеля (name, localized), Звёзды (starRating), ETG Region ID (regionId), Код страны (countryCode), Координаты group containing Широта (lat) and Долгота (lng), Фотографии (photos), Удобства (amenities, localized), Описание (description, localized), and Закрыт checkbox.
result: skipped
reason: User skipped remaining tests

## Summary

total: 5
passed: 1
issues: 0
pending: 0
skipped: 4

## Gaps

[none yet]
