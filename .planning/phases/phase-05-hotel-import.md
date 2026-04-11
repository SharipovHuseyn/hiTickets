# Phase 5: Full Hotel Dump Import

**Status:** NOT STARTED
**Estimated:** 2 days
**Depends on:** Phase 2, Phase 3, Phase 4

---

## Goal

Hotels, reviews, and POI collections fully populated from ETG full dumps (~2M hotels, reviews, POI).

---

## Context

ETG предоставляет полный дамп отелей через `/api/b2b/v3/hotel/info/dump/`. Файл ~2GB сжатый (Zstd), ~20GB распакованный, содержит ~2 миллиона отелей в формате JSONL.

### Performance Requirements

- **Memory:** < 512MB (streaming processing)
- **Time:** < 2 hours for full import
- **Batch size:** 500 records per bulkWrite
- **Progress:** Log every 10,000 records

### ETG Hotel Structure (abbreviated)

```json
{
  "hid": 12345,
  "name": { "ru": "Отель Москва", "en": "Hotel Moscow" },
  "address": { "ru": "ул. Тверская, 1", "en": "Tverskaya st, 1" },
  "latitude": 55.7558,
  "longitude": 37.6173,
  "kind": "hotel",
  "star_rating": 4,
  "check_in_time": "14:00",
  "check_out_time": "12:00",
  "amenity_groups": [...],
  "images_ext": [...],
  "room_groups": [...],
  "metapolicy_struct": {...},
  "description_struct": [...],
  "region": { "id": 2011, "type": "City", "name": {...} }
}
```

### ETG Reviews Structure

```json
{
  "hid": 12345,
  "reviews": [
    {
      "author": "Иван П.",
      "created": "2024-01-15",
      "rating": 8.5,
      "text": "Отличный отель...",
      "source": "booking"
    }
  ],
  "review_count": 150,
  "average_rating": 8.2
}
```

### ETG POI Structure

```json
{
  "hid": 12345,
  "pois": [
    {
      "poi_name": "Красная площадь",
      "poi_name_en": "Red Square",
      "poi_type": "landmark",
      "poi_subtype": "historical",
      "distance": 1500
    }
  ]
}
```

### ETG content policy constraints

- Internal content (photos/descriptions/etc.) нельзя индексировать.
- Public content (name/address/amenities/policies) можно индексировать.
- При трансформации использовать ETG preferred fields (`hid`, `images_ext`, `rg_ext`) вместо legacy.
- Для справочников static data (`/api/b2b/v3/hotel/static/`) нужен отдельный monthly refresh job.

---

## Requirements

| ID | Description |
|----|-------------|
| DATA-01 | Full hotel dump download |
| DATA-02 | Bulk upsert with batching |
| DATA-05 | ETG indexing/content compliance |
| DATA-06 | Monthly static taxonomy refresh (separate sync) |
| DATA-07 | Full reviews dump import |
| DATA-08 | Full POI dump import |
| TEST-01 | Practical unit/integration/performance coverage for import pipeline |

---

## Success Criteria

1. Script downloads full hotel dump via `/api/b2b/v3/hotel/info/dump/`
2. Hotels upserted via MongoDB `bulkWrite` in batches of 500
3. Script handles ~2M hotels without memory issues
4. Existing hotels updated (not duplicated) on re-run
5. Script logs progress every 10,000 records
6. Script exposed as `pnpm etg:import-hotels`
7. Import completes in < 2 hours
8. Stored fields follow ETG content/indexing restrictions
9. Reviews dump imported via `/api/b2b/v3/hotel/reviews/dump/` into EtgReviews collection
10. POI dump imported via `/api/b2b/v3/hotel/poi/dump` into EtgPoi collection
11. TripAdvisor reviews excluded during import
12. Unit tests cover transformer/import edge cases (null fields, duplicates, is_deleted, compliance filtering)
13. Integration tests validate end-to-end import correctness and idempotency on realistic fixtures
14. Regression policy enforced: import behavior/performance cannot change without updating meaningful tests

---

## Deliverables

| File | Description |
|------|-------------|
| `cms/src/integrations/etg/types/hotel.ts` | ETG hotel types |
| `cms/src/integrations/etg/types/review.ts` | ETG review types |
| `cms/src/integrations/etg/types/poi.ts` | ETG POI types |
| `cms/src/integrations/etg/transformers/hotel-transformer.ts` | ETG → Payload transformer |
| `cms/src/integrations/etg/transformers/review-transformer.ts` | Reviews transformer |
| `cms/src/integrations/etg/transformers/poi-transformer.ts` | POI transformer |
| `cms/src/integrations/etg/importers/hotel-importer.ts` | Hotel import logic |
| `cms/src/integrations/etg/importers/review-importer.ts` | Reviews import logic |
| `cms/src/integrations/etg/importers/poi-importer.ts` | POI import logic |
| `cms/src/integrations/etg/scripts/import-hotels.ts` | Hotel import script |
| `cms/src/integrations/etg/scripts/import-reviews.ts` | Reviews import script |
| `cms/src/integrations/etg/scripts/import-poi.ts` | POI import script |

---

## Dependencies

- Phase 2: EtgHotels, EtgReviews, EtgPoi collections must exist
- Phase 3: DumpDownloader, BatchProcessor utilities
- Phase 4: Regions imported (for etgRegionId validation)

---

## Execution Workflow (Mandatory)

- Base branch for this phase: `development`.
- Create a dedicated branch from `development`: `phase-05-hotel-import`.
- Switch to that branch and do all phase work there.
- After completing the full phase, make a phase commit.
- Merge the phase branch back into `development`.

```bash
git checkout development
git pull
git checkout -b phase-05-hotel-import
# phase work
git add <files>
git commit -m "phase 05: full hotel import"
git checkout development
git merge --no-ff phase-05-hotel-import
```

---

## Related

- [Tasks: Phase 5](./phase-05-tasks.md)
- [Phase 2: Payload Collections Schema](./phase-02-payload-collections.md)
- [Phase 3: Zstd Decompression Infrastructure](./phase-03-zstd-infrastructure.md)
