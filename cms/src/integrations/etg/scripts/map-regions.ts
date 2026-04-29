import 'dotenv/config'
import * as fzstd from 'fzstd'
import { getPayload } from 'payload'
import config from '../../../payload.config'
import { getEtgConfig } from '../config'

// ─── Pure matching functions (exported for unit testing) ──────────────────────

/**
 * Calculates the great-circle distance between two geographic coordinates
 * using the Haversine formula. Returns distance in kilometres.
 */
export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2
  return R * 2 * Math.asin(Math.sqrt(a))
}

/**
 * Case-insensitive, whitespace-trimmed name lookup against a pre-built Map.
 * Index keys must already be lower-cased when the Map is built.
 */
export function matchByName<T>(name: string, nameIndex: Map<string, T>): T | undefined {
  return nameIndex.get(name.toLowerCase().trim())
}

/**
 * Returns the Payload collection + document ID for a given ETG region ID
 * if an explicit mapping exists in region-overrides.json.
 * Cities take precedence over countries when a region ID appears in both.
 */
export function applyOverrides(
  regionId: number,
  overrides: { cities: Record<string, string>; countries: Record<string, string> },
): { collection: 'cities' | 'countries'; payloadId: string } | undefined {
  const key = String(regionId)
  if (overrides.cities[key]) return { collection: 'cities', payloadId: overrides.cities[key] }
  if (overrides.countries[key]) return { collection: 'countries', payloadId: overrides.countries[key] }
  return undefined
}

// ─── ETG types ────────────────────────────────────────────────────────────────

interface EtgRegion {
  id: number
  name: string
  name_ru?: string
  type: string
  latitude?: number
  longitude?: number
  country_code?: string
}

type Overrides = { cities: Record<string, string>; countries: Record<string, string> }

// ─── Main script ──────────────────────────────────────────────────────────────

async function mapRegions(): Promise<void> {
  console.log('[map-regions] Starting ETG region mapping...')

  const etgConfig = getEtgConfig()

  const payload = await getPayload({ config })

  // 1. Download and decompress region dump
  //    IMPORTANT: use native fetch() — NOT EtgHttpClient.request() (that calls .text() + JSON.parse()
  //    which corrupts binary data)
  const credentials = `${etgConfig.keyId}:${etgConfig.apiKey}`
  const authHeader = `Basic ${Buffer.from(credentials).toString('base64')}`
  const response = await fetch(`${etgConfig.baseUrl}/api/b2b/v3/region/dump/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: authHeader },
    body: JSON.stringify({}),
    signal: AbortSignal.timeout(300_000),
  })
  if (!response.ok) {
    throw new Error(`[map-regions] Dump download failed: ${response.status} ${response.statusText}`)
  }

  // Defensive: log Content-Type to catch JSON-with-URL response pattern
  const contentType = response.headers.get('content-type') ?? ''
  console.log(`[map-regions] Response Content-Type: ${contentType}`)
  if (contentType.includes('application/json') && !contentType.includes('octet-stream')) {
    const json = (await response.json()) as unknown
    throw new Error(
      `[map-regions] Unexpected JSON response from dump endpoint. Inspect: ${JSON.stringify(json)}`,
    )
  }

  const compressed = new Uint8Array(await response.arrayBuffer())
  console.log(`[map-regions] Decompressing ${compressed.length} bytes...`)
  const text = new TextDecoder().decode(fzstd.decompress(compressed))
  const regions: EtgRegion[] = text
    .split('\n')
    .filter(Boolean)
    .map(l => JSON.parse(l) as EtgRegion)
  console.log(`[map-regions] Parsed ${regions.length} ETG regions`)

  // 2. Load all CMS Cities (locale: 'en' for name matching — ETG names are English)
  //    Fields: coordinates.lat / coordinates.lon (NOT .lng — confirmed gotcha)
  const citiesResult = await payload.find({
    collection: 'cities',
    limit: 50_000,
    locale: 'en',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    select: { id: true, name: true, 'coordinates.lat': true, 'coordinates.lon': true } as any,
  })
  // Cast docs to a known shape — Payload's select narrows TS type to never when using dot-notation keys
  const citiesResult2 = citiesResult as unknown as { docs: Array<{ id: string; name?: string | null; coordinates?: { lat?: number; lon?: number } }> }
  const cityNameIndex = new Map<string, (typeof citiesResult2.docs)[0]>()
  for (const city of citiesResult2.docs) {
    if (city.name) cityNameIndex.set(String(city.name).toLowerCase().trim(), city)
  }
  console.log(`[map-regions] Loaded ${citiesResult2.docs.length} cities`)

  // 3. Load all CMS Countries (locale: 'en', no coordinates)
  const countriesResult = await payload.find({
    collection: 'countries',
    limit: 1_000,
    locale: 'en',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    select: { id: true, name: true } as any,
  })
  // Cast docs to a known shape — same Payload select TS narrowing issue
  const countriesResult2 = countriesResult as unknown as { docs: Array<{ id: string; name?: string | null }> }
  const countryNameIndex = new Map<string, (typeof countriesResult2.docs)[0]>()
  for (const country of countriesResult2.docs) {
    if (country.name) countryNameIndex.set(String(country.name).toLowerCase().trim(), country)
  }
  console.log(`[map-regions] Loaded ${countriesResult2.docs.length} countries`)

  // 4. Load region-overrides.json (co-located with script) — optional
  let overrides: Overrides = { cities: {}, countries: {} }
  try {
    const { readFileSync } = await import('fs')
    const { fileURLToPath } = await import('url')
    const { dirname, join } = await import('path')
    const __dirname = dirname(fileURLToPath(import.meta.url))
    const overridesPath = join(__dirname, 'region-overrides.json')
    overrides = JSON.parse(readFileSync(overridesPath, 'utf8')) as Overrides
    console.log('[map-regions] Loaded region-overrides.json')
  } catch {
    console.log('[map-regions] No region-overrides.json found — skipping manual overrides step')
  }

  // 5. Three-step matching waterfall per region
  let matchedCity = 0
  let matchedCountry = 0
  let matchedProximity = 0
  let matchedOverride = 0
  const unmatched: EtgRegion[] = []

  for (const region of regions) {
    // Step 1a: Exact name match — cities
    const cityMatch = matchByName(region.name, cityNameIndex)
    if (cityMatch) {
      await payload.update({
        collection: 'cities',
        id: cityMatch.id,
        data: { etgRegionId: region.id },
      })
      console.log(`[map-regions] ✅ City name match: "${region.name}" → region ${region.id}`)
      matchedCity++
      continue
    }

    // Step 1b: Exact name match — countries (no coordinates; skip haversine for countries)
    const countryMatch = matchByName(region.name, countryNameIndex)
    if (countryMatch) {
      await payload.update({
        collection: 'countries',
        id: countryMatch.id,
        data: { etgRegionId: region.id },
      })
      console.log(`[map-regions] ✅ Country name match: "${region.name}" → region ${region.id}`)
      matchedCountry++
      continue
    }

    // Step 2: Haversine proximity (Cities only — countries have no coordinates)
    if (region.latitude != null && region.longitude != null) {
      let closestCity: (typeof citiesResult2.docs)[0] | undefined
      let closestDist = Infinity
      for (const city of citiesResult2.docs) {
        const coords = city.coordinates as { lat?: number; lon?: number } | undefined
        if (!coords?.lat || !coords?.lon) continue
        const dist = haversineKm(region.latitude, region.longitude, coords.lat, coords.lon)
        if (dist < closestDist) {
          closestDist = dist
          closestCity = city
        }
      }
      if (closestCity && closestDist < 15) {
        await payload.update({
          collection: 'cities',
          id: closestCity.id,
          data: { etgRegionId: region.id },
        })
        console.log(
          `[map-regions] 📍 Proximity match (${closestDist.toFixed(1)}km): "${region.name}" → region ${region.id}`,
        )
        matchedProximity++
        continue
      }
    }

    // Step 3: Manual override from region-overrides.json
    const override = applyOverrides(region.id, overrides)
    if (override) {
      await payload.update({
        collection: override.collection,
        id: override.payloadId,
        data: { etgRegionId: region.id },
      })
      console.log(
        `[map-regions] ⚠️  Override applied: region ${region.id} → ${override.collection}/${override.payloadId}`,
      )
      matchedOverride++
      continue
    }

    // Unmatched — collect for stdout JSONL output (zero silent failures)
    unmatched.push(region)
  }

  // 6. Summary
  console.log(
    `[map-regions] ✅ Done. Cities: ${matchedCity}, Countries: ${matchedCountry}, ` +
      `Proximity: ${matchedProximity}, Overrides: ${matchedOverride}, Unmatched: ${unmatched.length}`,
  )

  // 7. Unmatched regions → stdout JSONL (one JSON per line, redirectable for curation)
  if (unmatched.length > 0) {
    console.log(
      '[map-regions] Unmatched regions (copy relevant entries to region-overrides.json):',
    )
    for (const r of unmatched) {
      process.stdout.write(
        JSON.stringify({ id: r.id, name: r.name, type: r.type, lat: r.latitude, lon: r.longitude }) +
          '\n',
      )
    }
  }

  process.exit(0)
}

mapRegions().catch((err: unknown) => {
  console.error('[map-regions] Fatal error:', err)
  process.exit(1)
})
