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
import type { EtgRegionDump } from '../types/region'
import type { City, Country } from '@/payload-types'
import fs from 'fs/promises'
import { createWriteStream } from 'fs'
import { once } from 'events'
import path from 'path'

interface UnmatchedRegion {
  id: number
  type: string
  name: Record<string, string | null> // Localized names
  country_code?: string
  iata?: string
}

interface ImportStats {
  totalRegions: number
  matchedCities: number
  matchedCountries: number
  unmatchedRegions: number
  errors: number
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
  })
  const totalCountries = countriesResult.totalDocs

  const countries: Country[] = []
  for (let page = 1; page <= Math.ceil(totalCountries / pageSize); page++) {
    const batch = await payload.find({
      collection: 'countries',
      limit: pageSize,
      page,
      locale: 'ru',
    })
    countries.push(...batch.docs)
    console.log(`[import-regions] Loaded countries: ${countries.length}/${totalCountries}`)
  }
  console.log(`[import-regions] Total countries loaded: ${countries.length}\n`)

  // 4. Initialize RegionMatcher with loaded data
  console.log('[import-regions] Initializing RegionMatcher...')
  const matcher = new RegionMatcher(cities, countries)
  console.log('[import-regions] RegionMatcher initialized\n')

  // 5. Download regions and process matches
  console.log('[import-regions] Downloading ETG regions dump...')
  const dumpDir = path.join(process.cwd(), 'data', 'etg', 'regions')
  const dumpFileName = `regions-dump-${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl`
  const dumpFilePath = path.join(dumpDir, dumpFileName)
  await fs.mkdir(dumpDir, { recursive: true })
  const dumpStream = createWriteStream(dumpFilePath, { encoding: 'utf8' })
  const regions: EtgRegionDump[] = []
  try {
    for await (const region of downloader.downloadRegions()) {
      regions.push(region)
      if (!dumpStream.write(`${JSON.stringify(region)}\n`)) {
        await once(dumpStream, 'drain')
      }
      if (regions.length % 1000 === 0) {
        console.log(`[import-regions] Downloaded ${regions.length} regions...`)
      }
    }
  } finally {
    dumpStream.end()
    await once(dumpStream, 'finish')
  }
  console.log(`[import-regions] Total regions downloaded: ${regions.length}\n`)
  console.log(`[import-regions] Region dump saved to ${dumpFilePath}\n`)

  // 6. Match regions using RegionMatcher
  console.log('[import-regions] Matching regions...')
  const matchResult = matcher.matchAll(regions)

  const cityUpdates = matchResult.matched.cities
  const countryUpdates = matchResult.matched.countries
  const unmatchedCities = matchResult.unmatched.cities
  const unmatchedCountries = matchResult.unmatched.countries

  const stats: ImportStats = {
    totalRegions: regions.length,
    matchedCities: cityUpdates.length,
    matchedCountries: countryUpdates.length,
    unmatchedRegions: unmatchedCities.length + unmatchedCountries.length,
    errors: 0,
  }

  console.log(`[import-regions] Matched ${stats.matchedCities} cities`)
  console.log(`[import-regions] Matched ${stats.matchedCountries} countries`)
  console.log(`[import-regions] Unmatched ${stats.unmatchedRegions} regions\n`)

  // 7. Update matched cities with etgRegionId
  console.log('[import-regions] Updating cities with ETG region IDs...')
  let cityUpdateCount = 0
  for (const { cityId, etgRegionId } of cityUpdates) {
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
        console.log(`[import-regions] Updated ${cityUpdateCount}/${cityUpdates.length} cities`)
      }
    } catch (error) {
      console.error(`[import-regions] Failed to update city ${cityId}:`, error)
      stats.errors++
    }
  }
  console.log(`[import-regions] Updated ${cityUpdateCount} cities\n`)

  // 8. Update matched countries with etgRegionId
  console.log('[import-regions] Updating countries with ETG region IDs...')
  let countryUpdateCount = 0
  for (const { countryId, etgRegionId } of countryUpdates) {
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
        console.log(`[import-regions] Updated ${countryUpdateCount}/${countryUpdates.length} countries`)
      }
    } catch (error) {
      console.error(`[import-regions] Failed to update country ${countryId}:`, error)
      stats.errors++
    }
  }
  console.log(`[import-regions] Updated ${countryUpdateCount} countries\n`)

  // 9. Save unmatched regions to logs directory
  const totalUnmatched = unmatchedCities.length + unmatchedCountries.length
  if (totalUnmatched > 0) {
    const logsDir = path.join(process.cwd(), 'logs')
    const logFilePath = path.join(logsDir, 'unmatched-etg-regions.json')

    console.log(`[import-regions] Saving ${totalUnmatched} unmatched regions to ${logFilePath}...`)

    // Create logs directory if it doesn't exist
    await fs.mkdir(logsDir, { recursive: true })

    // Convert EtgRegionDump to UnmatchedRegion format
    const unmatchedRegions: UnmatchedRegion[] = [
      ...unmatchedCities.map((r) => ({
        id: r.id,
        type: r.type,
        name: r.name,
        country_code: r.country_code,
        iata: r.iata,
      })),
      ...unmatchedCountries.map((r) => ({
        id: r.id,
        type: r.type,
        name: r.name,
        country_code: r.country_code,
        iata: r.iata,
      })),
    ]

    await fs.writeFile(
      logFilePath,
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          count: unmatchedRegions.length,
          cities: unmatchedCities.length,
          countries: unmatchedCountries.length,
          regions: unmatchedRegions,
        },
        null,
        2,
      ),
      'utf-8',
    )
    console.log(`[import-regions] Unmatched regions saved\n`)
  }

  // 10. Print final summary
  console.log('='.repeat(60))
  console.log('[import-regions] Import completed!')
  console.log('='.repeat(60))
  console.log(`Total ETG regions:     ${stats.totalRegions}`)
  console.log(`Matched cities:        ${stats.matchedCities}`)
  console.log(`Matched countries:     ${stats.matchedCountries}`)
  console.log(`Unmatched regions:     ${stats.unmatchedRegions}`)
  console.log(`Errors:                ${stats.errors}`)
  console.log('='.repeat(60))

  process.exit(0)
}

main().catch((error) => {
  console.error('[import-regions] Import failed:', error)
  process.exit(1)
})
