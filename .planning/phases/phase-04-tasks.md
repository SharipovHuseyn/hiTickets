# Phase 4 Tasks: Region Dump Import

**Phase:** [Phase 4: Region Dump Import](./phase-04-region-import.md)
**Status:** IN PROGRESS

---

## Tasks

## Testing Standards (Mandatory)

- Follow `.planning/codebase/TESTING.md` (`cms/tests/unit`, `cms/tests/int`).
- Minimum: unit tests for RegionMatcher matching priority and fallback behavior.
- Preferred: integration test for import script idempotency with sandbox/sample data.
- Regression is not acceptable: mapping quality must be protected by tests before/after refactors.
- No trivial tests; focus on ambiguous names, case sensitivity, and unknown region types.

### Task 4.1: Add regions dump endpoint types
**Status:** 🟡 PARTIAL

**Description:**
Добавить типы для ETG regions dump response.

**File:** `cms/src/integrations/etg/types/region.ts`

**Implementation:**

```typescript
export interface EtgRegionDump {
  id: number
  type: string
  name: Record<string, string | null>  // { ru: "Москва", en: "Moscow", ... }
  country_name: Record<string, string | null>
  country_code: string  // ISO 3166-1 alpha-2
  iata?: string  // Three-letter IATA code (only for cities/airports)
  center?: {
    latitude: number
    longitude: number
  }
  hids?: number[]  // Hotel IDs in this region
  hotels?: string[]  // Hotel slugs in this region
}

export interface RegionDumpResponse {
  data: {
    url: string
    last_update: string
  }
  status: 'ok'
  error: null
}
```

**Acceptance Criteria:**
- [ ] Types match ETG API documentation
- [ ] Parser tolerates new/unknown region types from ETG
- [ ] Optional fields marked correctly

---

### Task 4.2: Create RegionMatcher class
**Status:** 🟡 PARTIAL

**Description:**
Класс для сопоставления ETG регионов с существующими Cities/Countries.

**File:** `cms/src/integrations/etg/matchers/region-matcher.ts`

**Implementation:**

```typescript
import type { City, Country } from '@/payload-types'
import type { EtgRegionDump } from '../types/region'

export interface MatchResult {
  matched: {
    cities: Array<{ cityId: string; etgRegionId: number; matchedBy: 'iata' | 'name' }>
    countries: Array<{ countryId: string; etgRegionId: number }>
  }
  unmatched: {
    cities: EtgRegionDump[]
    countries: EtgRegionDump[]
  }
}

export class RegionMatcher {
  private cities: Map<string, City>  // iataCode -> City
  private citiesByName: Map<string, City>  // "name|countryCode" -> City
  private countries: Map<string, Country>  // isoCode -> Country

  constructor(cities: City[], countries: Country[]) {
    this.cities = new Map()
    this.citiesByName = new Map()
    this.countries = new Map()

    for (const city of cities) {
      if (city.iataCode) {
        this.cities.set(city.iataCode.toUpperCase(), city)
      }
      if (city.name && city.countryCode) {
        const key = `${city.name.toLowerCase()}|${city.countryCode.toUpperCase()}`
        this.citiesByName.set(key, city)
      }
    }

    for (const country of countries) {
      if (country.isoCode) {
        this.countries.set(country.isoCode.toUpperCase(), country)
      }
    }
  }

  /**
   * Match ETG region to City by IATA code
   */
  matchCityByIata(region: EtgRegionDump): City | null {
    if (!region.iata) return null
    return this.cities.get(region.iata.toUpperCase()) || null
  }

  /**
   * Match ETG region to City by name + country code
   */
  matchCityByName(region: EtgRegionDump): City | null {
    const name = region.name?.ru || region.name?.en
    if (!name || !region.country_code) return null
    
    const key = `${name.toLowerCase()}|${region.country_code.toUpperCase()}`
    return this.citiesByName.get(key) || null
  }

  /**
   * Match ETG region to Country by ISO code
   */
  matchCountry(region: EtgRegionDump): Country | null {
    if (!region.country_code) return null
    return this.countries.get(region.country_code.toUpperCase()) || null
  }

  /**
   * Process all regions and return match results
   */
  matchAll(regions: EtgRegionDump[]): MatchResult {
    const result: MatchResult = {
      matched: { cities: [], countries: [] },
      unmatched: { cities: [], countries: [] },
    }

    for (const region of regions) {
      if (region.type === 'City') {
        // Try IATA first, then name
        let city = this.matchCityByIata(region)
        let matchedBy: 'iata' | 'name' = 'iata'
        
        if (!city) {
          city = this.matchCityByName(region)
          matchedBy = 'name'
        }

        if (city) {
          result.matched.cities.push({
            cityId: city.id,
            etgRegionId: region.id,
            matchedBy,
          })
        } else {
          result.unmatched.cities.push(region)
        }
      } else if (region.type === 'Country') {
        const country = this.matchCountry(region)
        
        if (country) {
          result.matched.countries.push({
            countryId: country.id,
            etgRegionId: region.id,
          })
        } else {
          result.unmatched.countries.push(region)
        }
      }
      // Skip other types (Airport, Neighborhood, etc.)
    }

    return result
  }
}
```

**Acceptance Criteria:**
- [ ] `matchCityByIata()` matches by IATA code (case-insensitive)
- [ ] `matchCityByName()` matches by name + country_code
- [ ] `matchCountry()` matches by ISO code
- [ ] `matchAll()` returns structured result with matched/unmatched
- [ ] Other region types (Airport, Neighborhood) are skipped
- [ ] Fallback matcher checks city names across configured locales without strict locale coupling

---

### Task 4.3: Create import script
**Status:** 🟡 PARTIAL

**Description:**
Скрипт для импорта регионов и обновления Cities/Countries.

**File:** `cms/src/integrations/etg/scripts/import-regions.ts`

**Implementation:**

```typescript
import { getPayload } from 'payload'
import config from '@payload-config'
import { getEtgConfig } from '../config'
import { EtgHttpClient } from '../core/http-client'
import { DumpDownloader } from '../utils/dump-downloader'
import { RegionMatcher } from '../matchers/region-matcher'
import type { EtgRegionDump } from '../types/region'
import fs from 'fs/promises'
import path from 'path'

async function main() {
  console.log('🏨 ETG Region Import')
  console.log('====================\n')

  // Initialize Payload
  const payload = await getPayload({ config })

  // Initialize ETG client
  const etgConfig = getEtgConfig()
  const client = new EtgHttpClient(etgConfig)
  const downloader = new DumpDownloader(client)

  // Load all cities and countries from DB
  console.log('📚 Loading cities and countries from database...')
  const [citiesResult, countriesResult] = await Promise.all([
    payload.find({ collection: 'cities', limit: 10000, depth: 0 }),
    payload.find({ collection: 'countries', limit: 500, depth: 0 }),
  ])
  console.log(`   Found ${citiesResult.docs.length} cities, ${countriesResult.docs.length} countries\n`)

  // Download regions
  console.log('⬇️  Downloading ETG regions dump...')
  const regions: EtgRegionDump[] = []
  for await (const region of downloader.downloadRegions()) {
    regions.push(region)
  }
  console.log(`   Downloaded ${regions.length} regions\n`)

  // Match regions
  console.log('🔍 Matching regions to cities/countries...')
  const matcher = new RegionMatcher(citiesResult.docs, countriesResult.docs)
  const result = matcher.matchAll(regions)

  console.log(`   Matched: ${result.matched.cities.length} cities, ${result.matched.countries.length} countries`)
  console.log(`   Unmatched: ${result.unmatched.cities.length} cities, ${result.unmatched.countries.length} countries\n`)

  // Update cities
  console.log('💾 Updating cities with etgRegionId...')
  for (const match of result.matched.cities) {
    await payload.update({
      collection: 'cities',
      id: match.cityId,
      data: {
        hotels: {
          etgRegionId: match.etgRegionId,
        },
      },
    })
  }
  console.log(`   Updated ${result.matched.cities.length} cities\n`)

  // Update countries
  console.log('💾 Updating countries with etgRegionId...')
  for (const match of result.matched.countries) {
    await payload.update({
      collection: 'countries',
      id: match.countryId,
      data: {
        hotels: {
          etgRegionId: match.etgRegionId,
        },
      },
    })
  }
  console.log(`   Updated ${result.matched.countries.length} countries\n`)

  // Save unmatched regions
  if (result.unmatched.cities.length > 0 || result.unmatched.countries.length > 0) {
    const logsDir = path.join(process.cwd(), 'logs')
    await fs.mkdir(logsDir, { recursive: true })
    
    const logPath = path.join(logsDir, 'unmatched-etg-regions.json')
    await fs.writeFile(logPath, JSON.stringify(result.unmatched, null, 2))
    console.log(`⚠️  Unmatched regions saved to ${logPath}`)
  }

  console.log('\n✅ Region import complete!')
  process.exit(0)
}

main().catch((error) => {
  console.error('❌ Import failed:', error)
  process.exit(1)
})
```

**Acceptance Criteria:**
- [ ] Script initializes Payload
- [ ] Downloads regions via DumpDownloader
- [ ] Matches using RegionMatcher
- [ ] Updates Cities with `hotels.etgRegionId`
- [ ] Updates Countries with `hotels.etgRegionId`
- [ ] Saves unmatched to logs file
- [ ] Logs progress throughout

---

### Task 4.4: Add pnpm script
**Status:** ✅ COMPLETED

**Description:**
Добавить npm script в package.json.

**File:** `cms/package.json`

**Change:**
```json
{
  "scripts": {
    "etg:import-regions": "tsx src/integrations/etg/scripts/import-regions.ts"
  }
}
```

**Acceptance Criteria:**
- [ ] Script added to package.json
- [ ] `pnpm etg:import-regions` runs successfully

---

### Task 4.5: Test with sandbox
**Status:** 🟡 PARTIAL

**Description:**
Протестировать с sandbox данными (4 региона: 2011, 2395, 2734, 6053839).

**Sandbox limitations:**
- Only 4 region IDs available
- Limited hotel data

**Test procedure:**
1. Run `pnpm etg:import-regions`
2. Verify cities updated (check in Payload Admin)
3. Check logs for unmatched regions

**Acceptance Criteria:**
- [ ] Script completes without errors
- [ ] At least one city has etgRegionId populated
- [ ] Unmatched regions logged correctly

---

### Task 4.6: Document matching rules
**Status:** 🟡 PARTIAL

**Description:**
Документировать правила сопоставления и обработку unmatched.

**File:** `cms/src/integrations/etg/README.md` (add section)

**Content:**
- Matching priority: IATA > name + country
- Why some regions don't match
- How to manually add missing cities
- Re-running import (idempotent)

**Acceptance Criteria:**
- [ ] Documentation added
- [ ] Clear explanation of matching logic
- [ ] Instructions for handling unmatched

---

### Task 4.7: Add RegionMatcher unit tests
**Status:** ✅ COMPLETED

**Description:**
Покрыть тестами стратегию сопоставления IATA -> fallback по имени/стране -> skip для нерелевантных типов.

**File:** `cms/tests/unit/etg/region-matcher.spec.ts`

**Acceptance Criteria:**
- [ ] Проверен приоритет `iata` над name fallback
- [ ] Проверена нормализация регистра для кодов
- [ ] Проверено поведение для неизвестных/новых region `type`
- [ ] Проверены неоднозначные кейсы имен (multi-locale fallback)

---

### Task 4.8: Add integration test for region import script
**Status:** ✅ COMPLETED

**Description:**
Интеграционный тест импорта регионов с проверкой идемпотентности и корректного заполнения `hotels.etgRegionId`.

**File:** `cms/tests/int/etg/import-regions.int.spec.ts`

**Acceptance Criteria:**
- [ ] Первый прогон заполняет ожидаемые записи
- [ ] Повторный прогон не ломает и не дублирует данные
- [ ] Проверяется лог unmatched как часть контракта

---

## Summary

| Task | Status | File(s) |
|------|--------|---------|
| 4.1 | 🟡 | `types/region.ts` |
| 4.2 | 🟡 | `matchers/region-matcher.ts` |
| 4.3 | 🟡 | `scripts/import-regions.ts` |
| 4.4 | ✅ | `package.json` |
| 4.5 | 🟡 | Sandbox test |
| 4.6 | 🟡 | Documentation |
| 4.7 | ✅ | `cms/tests/unit/etg/region-matcher.spec.ts` |
| 4.8 | ✅ | `cms/tests/int/etg/import-regions.int.spec.ts` |

**Phase 4 Progress:** 3/8 tasks completed, 5 partial
