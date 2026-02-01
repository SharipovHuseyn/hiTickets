/**
 * Migration script: Link country capitals to Cities collection
 * 
 * This script migrates the `geography.capital` field from text array to relationship:
 * - Loads all countries with old capital data (text array)
 * - For each capital name, finds matching city in Cities collection
 * - Updates country with relationship to the found city
 * - Removes old text data after successful migration
 * 
 * Usage:
 *   pnpm tsx src/scripts/migrate-capitals.ts
 */

import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

// ES module __dirname equivalent
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Load environment variables from cms/.env BEFORE importing config
dotenv.config({ path: path.join(__dirname, '../../.env') })

// Verify required env vars
if (!process.env.PAYLOAD_SECRET) {
  console.error('ERROR: PAYLOAD_SECRET not found in environment')
  process.exit(1)
}

if (!process.env.DATABASE_URI) {
  console.error('ERROR: DATABASE_URI not found in environment')
  process.exit(1)
}

// Now import Payload config (after env is loaded)
const { getPayload } = await import('payload')
const configModule = await import('../payload.config.js')
const config = configModule.default

async function migrateCapitals() {
  console.log('[MIGRATE_CAPITALS] Starting migration...\n')
  console.log('[MIGRATE_CAPITALS] Environment check:')
  console.log('  PAYLOAD_SECRET:', process.env.PAYLOAD_SECRET ? 'SET' : 'NOT SET')
  console.log('  DATABASE_URI:', process.env.DATABASE_URI ? 'SET' : 'NOT SET')
  console.log('  NODE_ENV:', process.env.NODE_ENV || 'not set')
  console.log('')

  const payload = await getPayload({ config })

  // 1. Load all countries
  const countries = await payload.find({
    collection: 'countries',
    limit: 1000,
    locale: 'ru',
  })

  console.log(`[MIGRATE_CAPITALS] Found ${countries.docs.length} countries\n`)

  let successCount = 0
  let skipCount = 0
  let errorCount = 0

  for (const country of countries.docs) {
    try {
      // Get old capital data (localized structure with arrays)
      // Example: { ru: [{ city: "...", id: "..." }], en: [{ city: "...", id: "..." }] }
      const geography = country.geography as any
      
      // Check if migration already done (capital is already a simple relationship)
      if (geography && geography.capital) {
        const capitalData = geography.capital
        // If it's not a localized array object (ru/en keys), migration is done
        if (typeof capitalData === 'string') {
          console.log(`✓ ${country.name} - already migrated (string ID), skipping`)
          skipCount++
          continue
        }
        // If it's an object but doesn't have ru/en keys, it's migrated
        if (typeof capitalData === 'object' && !capitalData.ru && !capitalData.en) {
          console.log(`✓ ${country.name} - already migrated (object), skipping`)
          skipCount++
          continue
        }
      }
      
      // Try to extract capital city name from localized data (ignore old IDs - they're invalid)
      let capitalName: string | null = null
      
      if (geography?.capital?.ru && Array.isArray(geography.capital.ru) && geography.capital.ru.length > 0) {
        const ruCapital = geography.capital.ru[0]
        capitalName = ruCapital.city || ruCapital
      }
      // Fallback to English if Russian not available
      else if (geography?.capital?.en && Array.isArray(geography.capital.en) && geography.capital.en.length > 0) {
        const enCapital = geography.capital.en[0]
        capitalName = enCapital.city || enCapital
      }

      if (!capitalName) {
        console.log(`⊘ ${country.name} - no capital data in expected format, skipping`)
        skipCount++
        continue
      }

      console.log(`→ ${country.name} - searching for capital: "${capitalName}"`)

      // Find city by name in Cities collection
      const cities = await payload.find({
        collection: 'cities',
        where: {
          or: [
            { 'name.ru': { equals: capitalName } },
            { 'name.en': { equals: capitalName } },
            { 'name.ru': { contains: capitalName } },
            { 'name.en': { contains: capitalName } },
          ],
        },
        limit: 10,
      })

      if (cities.docs.length === 0) {
        console.log(`  ✗ City "${capitalName}" not found in database`)
        errorCount++
        continue
      }

      // If multiple matches, try to find city in the same country
      let matchedCity = cities.docs[0]
      if (cities.docs.length > 1) {
        const cityInCountry = cities.docs.find((city) => {
          if (typeof city.country === 'object' && city.country && 'isoCode' in city.country) {
            return city.country.isoCode === country.isoCode
          }
          return city.countryCode === country.isoCode
        })

        if (cityInCountry) {
          matchedCity = cityInCountry
          console.log(
            `  ⚠ Multiple cities found, using: ${matchedCity.name} (${matchedCity.iataCode}) from ${country.isoCode}`,
          )
        } else {
          console.log(
            `  ⚠ Multiple cities found, using first: ${matchedCity.name} (${matchedCity.iataCode})`,
          )
        }
      } else {
        console.log(`  ✓ Found city: ${matchedCity.name} (${matchedCity.iataCode})`)
      }

      // Update country with clean relationship (remove localized array, set simple ID)
      await payload.update({
        collection: 'countries',
        id: country.id,
        data: {
          geography: {
            ...country.geography,
            capital: matchedCity.id, // Set simple relationship instead of localized array
          },
        },
      })

      console.log(`  ✓ Updated ${country.name} → ${matchedCity.name}\n`)
      successCount++
    } catch (error) {
      console.error(`  ✗ Error processing ${country.name}:`, error)
      errorCount++
    }
  }

  console.log('\n' + '='.repeat(60))
  console.log('[MIGRATE_CAPITALS] Migration complete!')
  console.log('='.repeat(60))
  console.log(`✓ Successfully migrated: ${successCount}`)
  console.log(`⊘ Skipped (already migrated or no data): ${skipCount}`)
  console.log(`✗ Errors: ${errorCount}`)
  console.log(`Total countries: ${countries.docs.length}`)
  console.log('='.repeat(60) + '\n')

  process.exit(0)
}

migrateCapitals().catch((error) => {
  console.error('[MIGRATE_CAPITALS] Fatal error:', error)
  process.exit(1)
})
