// cms/src/integrations/etg/scripts/import-regions.ts
// Import ETG regions and match them to Cities/Countries in the database.
// Run: pnpm tsx src/integrations/etg/scripts/import-regions.ts

import 'dotenv/config'

import { getPayload } from 'payload'
import config from '@payload-config'
import { getEtgConfig } from '../config'
import { EtgHttpClient } from '../core/http-client'
import { DumpDownloader } from '../utils/dump-downloader'
import { RegionMatcher } from '../matchers/region-matcher'
import { RegionDumpImporter } from '../importers/region-importer'
import type { EtgLocalizedText, EtgRegionDump } from '../types/region'
import type { City, Country } from '@/payload-types'
import fs from 'fs/promises'
import { createWriteStream } from 'fs'
import { once } from 'events'
import path from 'path'

interface UnmatchedRegion {
  id: number
  type: string
  name: EtgLocalizedText
  country_code?: string
  iata?: string
}

interface ImportStats {
  totalRegions: number
  importedEtgRegions: number
  insertedEtgRegions: number
  updatedEtgRegions: number
  matchedCities: number
  matchedCountries: number
  unmatchedRegions: number
  errors: number
}

interface MatchedCityUpdate {
  cityId: string
  etgRegionId: number
}

interface MatchedCountryUpdate {
  countryId: string
  etgRegionId: number
}

function toUnmatchedRegion(region: EtgRegionDump): UnmatchedRegion {
  return {
    id: region.id,
    type: region.type,
    name: region.name,
    country_code: region.country_code,
    iata: region.iata,
  }
}

async function main(): Promise<void> {
  console.log('[import-regions] Starting ETG region import...\n')

  // 1. Initialize Payload CMS
  console.log('[import-regions] Initializing Payload CMS...')
  const payload = await getPayload({ config })
  console.log('[import-regions] Payload CMS initialized\n')

  // 2. Initialize ETG client and DumpDownloader
  console.log('[import-regions] Initializing ETG client...')
  const etgConfig = getEtgConfig()
  const client = new EtgHttpClient(etgConfig)
  const downloader = new DumpDownloader(client)
  console.log(`[import-regions] ETG client initialized (baseUrl: ${etgConfig.baseUrl})\n`)

  // 3. Load all cities and countries from database
  console.log('[import-regions] Loading cities from database...')
  const citiesResult = await payload.find({
    collection: 'cities',
    limit: 0, // Get count only first
    locale: 'ru',
    depth: 0,
  })
  const totalCities = citiesResult.totalDocs

  const cities: City[] = []
  const pageSize = 500
  for (let page = 1; page <= Math.ceil(totalCities / pageSize); page++) {
    const batch = await payload.find({
      collection: 'cities',
      limit: pageSize,
      page,
      locale: 'ru',
      depth: 0,
      select: {
        id: true,
        iataCode: true,
        name: true,
        countryCode: true,
      } as Record<string, true>,
    })
    cities.push(...batch.docs)
    console.log(`[import-regions] Loaded cities: ${cities.length}/${totalCities}`)
  }
  console.log(`[import-regions] Total cities loaded: ${cities.length}\n`)

  console.log('[import-regions] Loading countries from database...')
  const countriesResult = await payload.find({
    collection: 'countries',
    limit: 0,
    locale: 'ru',
    depth: 0,
  })
  const totalCountries = countriesResult.totalDocs

  const countries: Country[] = []
  for (let page = 1; page <= Math.ceil(totalCountries / pageSize); page++) {
    const batch = await payload.find({
      collection: 'countries',
      limit: pageSize,
      page,
      locale: 'ru',
      depth: 0,
      select: {
        id: true,
        isoCode: true,
        name: true,
        slug: true,
      } as Record<string, true>,
    })
    countries.push(...batch.docs)
    console.log(`[import-regions] Loaded countries: ${countries.length}/${totalCountries}`)
  }
  console.log(`[import-regions] Total countries loaded: ${countries.length}\n`)

  // 4. Initialize RegionMatcher with loaded data
  console.log('[import-regions] Initializing RegionMatcher...')
  const matcher = new RegionMatcher(cities, countries)
  console.log('[import-regions] RegionMatcher initialized\n')

  console.log('[import-regions] Initializing ETG region importer...')
  const regionImporter = new RegionDumpImporter(payload)
  console.log('[import-regions] ETG region importer initialized\n')

  // 5. Download regions and process matches
  console.log('[import-regions] Downloading ETG regions dump...')
  const dumpDir = path.join(process.cwd(), 'data', 'etg', 'regions')
  const dumpFileName = `regions-dump-${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl`
  const dumpFilePath = path.join(dumpDir, dumpFileName)
  await fs.mkdir(dumpDir, { recursive: true })
  const dumpStream = createWriteStream(dumpFilePath, { encoding: 'utf8' })
  const logsDir = path.join(process.cwd(), 'logs')
  const unmatchedLogFilePath = path.join(logsDir, 'unmatched-etg-regions.jsonl')
  await fs.mkdir(logsDir, { recursive: true })
  const unmatchedStream = createWriteStream(unmatchedLogFilePath, { encoding: 'utf8' })

  const updateBatchSize = 100
  const regionImportBatchSize = 500
  const regionBatch: EtgRegionDump[] = []
  const cityUpdates: MatchedCityUpdate[] = []
  const countryUpdates: MatchedCountryUpdate[] = []
  let cityUpdateCount = 0
  let countryUpdateCount = 0

  const stats: ImportStats = {
    totalRegions: 0,
    importedEtgRegions: 0,
    insertedEtgRegions: 0,
    updatedEtgRegions: 0,
    matchedCities: 0,
    matchedCountries: 0,
    unmatchedRegions: 0,
    errors: 0,
  }

  const flushRegionBatch = async (): Promise<void> => {
    if (regionBatch.length === 0) {
      return
    }

    const batch = regionBatch.splice(0, regionBatch.length)

    try {
      const result = await regionImporter.importBatch(batch)
      stats.importedEtgRegions += batch.length
      stats.insertedEtgRegions += result.inserted
      stats.updatedEtgRegions += result.updated
    } catch (error) {
      console.error(`[import-regions] Failed to import ETG region batch (${batch.length} regions):`, error)
      stats.errors += batch.length
    }
  }

  const flushCityUpdates = async (): Promise<void> => {
    if (cityUpdates.length === 0) {
      return
    }

    const batch = cityUpdates.splice(0, cityUpdates.length)

    for (const { cityId, etgRegionId } of batch) {
      try {
        await payload.update({
          collection: 'cities',
          id: cityId,
          data: {
            etgRegionId,
          },
        })
        cityUpdateCount++
        if (cityUpdateCount % 100 === 0) {
          console.log(`[import-regions] Updated ${cityUpdateCount}/${stats.matchedCities} cities`)
        }
      } catch (error) {
        console.error(`[import-regions] Failed to update city ${cityId}:`, error)
        stats.errors++
      }
    }
  }

  const flushCountryUpdates = async (): Promise<void> => {
    if (countryUpdates.length === 0) {
      return
    }

    const batch = countryUpdates.splice(0, countryUpdates.length)

    for (const { countryId, etgRegionId } of batch) {
      try {
        await payload.update({
          collection: 'countries',
          id: countryId,
          data: {
            etgRegionId,
          },
        })
        countryUpdateCount++
        if (countryUpdateCount % 50 === 0) {
          console.log(`[import-regions] Updated ${countryUpdateCount}/${stats.matchedCountries} countries`)
        }
      } catch (error) {
        console.error(`[import-regions] Failed to update country ${countryId}:`, error)
        stats.errors++
      }
    }
  }

  let streamError: unknown = null

  try {
    for await (const region of downloader.downloadRegions()) {
      stats.totalRegions++
      if (!dumpStream.write(`${JSON.stringify(region)}\n`)) {
        await once(dumpStream, 'drain')
      }

      regionBatch.push(region)
      if (regionBatch.length >= regionImportBatchSize) {
        await flushRegionBatch()
      }

      const regionType = region.type?.toLowerCase()

      if (regionType === 'city') {
        const city = matcher.matchCityByIata(region) ?? matcher.matchCityByName(region)

        if (city) {
          cityUpdates.push({
            cityId: city.id,
            etgRegionId: region.id,
          })
          stats.matchedCities++
          if (cityUpdates.length >= updateBatchSize) {
            await flushCityUpdates()
          }
        } else {
          stats.unmatchedRegions++
          if (!unmatchedStream.write(`${JSON.stringify(toUnmatchedRegion(region))}\n`)) {
            await once(unmatchedStream, 'drain')
          }
        }
      } else if (regionType === 'country') {
        const country = matcher.matchCountry(region)

        if (country) {
          countryUpdates.push({
            countryId: country.id,
            etgRegionId: region.id,
          })
          stats.matchedCountries++
          if (countryUpdates.length >= updateBatchSize) {
            await flushCountryUpdates()
          }
        } else {
          stats.unmatchedRegions++
          if (!unmatchedStream.write(`${JSON.stringify(toUnmatchedRegion(region))}\n`)) {
            await once(unmatchedStream, 'drain')
          }
        }
      }

      if (stats.totalRegions % 1000 === 0) {
        console.log(`[import-regions] Downloaded ${stats.totalRegions} regions...`)
      }
    }
  } catch (error) {
    streamError = error
  } finally {
    dumpStream.end()
    unmatchedStream.end()
    await Promise.all([once(dumpStream, 'finish'), once(unmatchedStream, 'finish')])
  }

  console.log('[import-regions] Flushing remaining ETG region updates...')
  await flushRegionBatch()
  await flushCityUpdates()
  await flushCountryUpdates()

  console.log(`[import-regions] Total regions downloaded: ${stats.totalRegions}\n`)
  console.log(`[import-regions] Region dump saved to ${dumpFilePath}\n`)
  if (stats.unmatchedRegions > 0) {
    console.log(`[import-regions] Unmatched regions saved to ${unmatchedLogFilePath}\n`)
  }

  console.log(`[import-regions] Imported ${stats.importedEtgRegions} ETG regions`)
  console.log(`[import-regions] Inserted ${stats.insertedEtgRegions} new ETG regions`)
  console.log(`[import-regions] Updated ${stats.updatedEtgRegions} existing ETG regions`)
  console.log(`[import-regions] Matched ${stats.matchedCities} cities`)
  console.log(`[import-regions] Matched ${stats.matchedCountries} countries`)
  console.log(`[import-regions] Unmatched ${stats.unmatchedRegions} regions\n`)

  // 7. Update matched cities with etgRegionId
  console.log(`[import-regions] Updated ${cityUpdateCount} cities\n`)

  // 8. Update matched countries with etgRegionId
  console.log(`[import-regions] Updated ${countryUpdateCount} countries\n`)

  // 9. Save unmatched regions to logs directory
  if (stats.unmatchedRegions === 0) {
    await fs.rm(unmatchedLogFilePath, { force: true })
  }

  // 10. Print final summary
  console.log('='.repeat(60))
  console.log('[import-regions] Import completed!')
  console.log('='.repeat(60))
  console.log(`Total ETG regions:     ${stats.totalRegions}`)
  console.log(`Imported ETG regions:  ${stats.importedEtgRegions}`)
  console.log(`Inserted ETG regions:  ${stats.insertedEtgRegions}`)
  console.log(`Updated ETG regions:   ${stats.updatedEtgRegions}`)
  console.log(`Matched cities:        ${stats.matchedCities}`)
  console.log(`Matched countries:     ${stats.matchedCountries}`)
  console.log(`Unmatched regions:     ${stats.unmatchedRegions}`)
  console.log(`Errors:                ${stats.errors}`)
  console.log('='.repeat(60))

  if (streamError) {
    throw streamError
  }

  process.exit(0)
}

main().catch((error) => {
  console.error('[import-regions] Import failed:', error)
  process.exit(1)
})
