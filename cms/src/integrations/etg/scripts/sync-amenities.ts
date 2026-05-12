import 'dotenv/config'

import { getPayload } from 'payload'
import config from '@payload-config'

import { getValidLocales } from '@/lib/i18n/cms-locales'
import type { CmsLocale } from '@/lib/i18n/cms-locales'
import { syncRoomAmenities } from '../services/room-amenities-sync'
import { syncHotelAmenityIcons } from '../services/hotel-amenity-icons-sync'
import { syncHotelMetapolicyIcons } from '../services/hotel-metapolicy-icons-sync'

interface CliArgs {
  execute: boolean
  locales?: CmsLocale[]
}

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = {
    execute:
      process.env.npm_config_execute === 'true' ||
      process.env.npm_config_execute === '1' ||
      process.env.npm_config_execute === '',
  }

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]

    if (arg === '--execute') {
      args.execute = true
      continue
    }

    if (arg === '--all-locales') {
      args.locales = undefined
      continue
    }

    if (arg === '--locales') {
      const value = argv[index + 1]
      if (!value) {
        throw new Error('Expected comma-separated locale list after --locales')
      }

      args.locales = value
        .split(',')
        .map((locale) => locale.trim())
        .filter(Boolean) as CmsLocale[]
      index += 1
      continue
    }

    if (arg === '--help' || arg === '-h') {
      // eslint-disable-next-line no-console
      console.log(`Usage: pnpm etg:sync-amenities [options]

Options:
  --execute        Persist changes for hotel amenity and metapolicy icons
  --locales ru,en  Limit locale-based syncs to specific locales
  --all-locales    Sync all configured locales
  --help           Show this message
`)
      process.exit(0)
    }
  }

  return args
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2))
  const payload = await getPayload({ config })

  const validLocales = getValidLocales(payload.config)
  const invalidLocales = (args.locales ?? []).filter((locale) => !validLocales.includes(locale))
  if (invalidLocales.length > 0) {
    throw new Error(
      `[sync-amenities] Invalid locales: ${invalidLocales.join(', ')}. Supported: ${validLocales.join(', ')}`,
    )
  }

  await syncRoomAmenities(payload)

  await syncHotelAmenityIcons(payload, {
    execute: args.execute,
    locales: args.locales,
  })

  await syncHotelMetapolicyIcons(payload, {
    execute: args.execute,
    locales: args.locales,
  })

  // eslint-disable-next-line no-console
  console.log(
    `[sync-amenities] Completed successfully (${args.execute ? 'execute' : 'dry-run'})`,
  )
  process.exit(0)
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('[sync-amenities] Failed', error)
  process.exit(1)
})
