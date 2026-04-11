# Phase 4: Region Dump Import

**Status:** NOT STARTED
**Estimated:** 1 day
**Depends on:** Phase 2, Phase 3

---

## Goal

ETG regions mapped to existing Cities/Countries (без отдельной EtgRegions коллекции).

---

## Context

ETG regions dump содержит ~50K регионов разных типов. Нам не нужна отдельная коллекция — только маппинг `etgRegionId` на существующие Cities/Countries.

### ETG Region Types

| Type | Description | Our Action |
|------|-------------|------------|
| City | Город | Match to Cities collection |
| Country | Страна | Match to Countries collection |
| Airport | Аэропорт | Skip (not needed) |
| Neighborhood | Район | Skip |
| Point of Interest | Достопримечательность | Skip |
| Province (State) | Область/штат | Skip |
| Multi-City (Vicinity) | Окрестности | Skip |

### Matching Strategy

1. **Cities (type: "City"):**
   - Primary: Match by `iata` code (ETG `iata` → Cities `iataCode`)
   - Fallback: Match by `name.ru` + `country_code` (ETG → Cities `name` + `countryCode`)

2. **Countries (type: "Country"):**
   - Match by `country_code` (ETG → Countries `isoCode`)

### ETG Region Structure

```json
{
  "id": 554,
  "type": "City",
  "name": { "ru": "Бриджтаун", "en": "Bridgetown" },
  "country_name": { "ru": "Барбадос", "en": "Barbados" },
  "country_code": "BB",
  "iata": "BGI",
  "center": { "latitude": 13.101827, "longitude": -59.618847 },
  "hids": [101, 102, 103],
  "hotels": ["hotel_slug_1", "hotel_slug_2"]
}
```

---

## Requirements

| ID | Description |
|----|-------------|
| REGION-01 | Region dump download |
| REGION-02 | Region-to-City mapping (by IATA/name) |
| REGION-03 | Region-to-Country mapping (by ISO code) |
| TEST-01 | Matching logic tests + import integration checks |

---

## Success Criteria

1. Script downloads regions dump via `/api/b2b/v3/hotel/region/dump/`
2. Cities with matching IATA or (name + countryCode) have `hotels.etgRegionId` populated
3. Countries with matching `isoCode` have `hotels.etgRegionId` populated
4. Script logs: `matched: N cities, N countries | unmatched: N regions`
5. Unmatched cities logged to `cms/logs/unmatched-etg-regions.json`
6. Script exposed as `pnpm etg:import-regions`
7. Unit tests validate matcher priority/fallback and unknown region-type behavior
8. Integration test validates import idempotency and guards against mapping regressions

---

## Deliverables

| File | Description |
|------|-------------|
| `cms/src/integrations/etg/matchers/region-matcher.ts` | Matching logic |
| `cms/src/integrations/etg/scripts/import-regions.ts` | Import script |
| `cms/logs/unmatched-etg-regions.json` | Unmatched regions log |

---

## Dependencies

- Phase 2: Cities/Countries must have `hotels.etgRegionId` field
- Phase 3: DumpDownloader for downloading regions dump

---

## Execution Workflow (Mandatory)

- Base branch for this phase: `development`.
- Create a dedicated branch from `development`: `phase-04-region-import`.
- Switch to that branch and do all phase work there.
- After completing the full phase, make a phase commit.
- Merge the phase branch back into `development`.

```bash
git checkout development
git pull
git checkout -b phase-04-region-import
# phase work
git add <files>
git commit -m "phase 04: region import"
git checkout development
git merge --no-ff phase-04-region-import
```

---

## Related

- [Tasks: Phase 4](./phase-04-tasks.md)
- [Phase 2: Payload Collections Schema](./phase-02-payload-collections.md)
- [Phase 3: Zstd Decompression Infrastructure](./phase-03-zstd-infrastructure.md)
