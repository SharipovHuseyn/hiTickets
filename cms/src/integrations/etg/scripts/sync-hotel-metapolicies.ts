import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'

import { syncHotelMetapolicyIcons } from '../services/hotel-metapolicy-icons-sync'
import { getValidLocales } from '@/lib/i18n/cms-locales'
import type { CmsLocale } from '@/lib/i18n/cms-locales'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config({ path: path.resolve(__dirname, '../../../../.env') })

interface ParsedArgs {
  execute: boolean
  allLocales: boolean
  locales?: string[]
  help: boolean
}

function parseArgs(argv: string[]): ParsedArgs {
  const args: ParsedArgs = {
    execute:
      process.env.npm_config_execute === 'true' ||
      process.env.npm_config_execute === '1' ||
      process.env.npm_config_execute === '',
    allLocales: false,
    help: false,
  }

  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index]

    if (arg === '--execute') {
      args.execute = true
      continue
    }

    if (arg === '--all-locales') {
      args.allLocales = true
      continue
    }

    if (arg === '--locales') {
      const value = argv[++index]
      args.locales = value
        ?.split(',')
        .map((locale) => locale.trim().toLowerCase())
        .filter(Boolean)
      continue
    }

    if (arg.startsWith('--locales=')) {
      args.locales = arg
        .slice('--locales='.length)
        .split(',')
        .map((locale) => locale.trim().toLowerCase())
        .filter(Boolean)
      continue
    }

    if (arg === '--help' || arg === '-h') {
      args.help = true
    }
  }

  return args
}

function printHelp(validLocales?: CmsLocale[]): void {
  console.log(`
Usage: pnpm etg:sync-hotel-metapolicies [options]

Options:
  --execute              Write changes to Payload CMS
  --all-locales          Use every locale from Payload CMS config
  --locales <list>       Comma-separated CMS locales (default: ru)
  --help, -h             Show this help message

Default mode is dry-run.

${validLocales ? `Available locales: ${validLocales.join(', ')}
` : ''}

Examples:
  pnpm etg:sync-hotel-metapolicies
  pnpm etg:sync-hotel-metapolicies --execute
  pnpm etg:sync-hotel-metapolicies --all-locales
  pnpm etg:sync-hotel-metapolicies --locales ru,en
  pnpm etg:sync-hotel-metapolicies --execute --locales ru
`)
}

export function resolveSelectedLocales(args: ParsedArgs, validLocales: CmsLocale[]): CmsLocale[] {
  if (args.allLocales) {
    return validLocales
  }

  const selectedLocales = args.locales ?? ['ru']
  const invalidLocales = selectedLocales.filter((locale) => !validLocales.includes(locale as CmsLocale))
  if (invalidLocales.length > 0) {
    throw new Error(
      `[sync-hotel-metapolicies] Invalid locales: ${invalidLocales.join(', ')}. Supported: ${validLocales.join(', ')}`,
    )
  }

  return selectedLocales as CmsLocale[]
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2))

  if (args.help) {
    printHelp()
    process.exit(0)
  }

  const [{ getPayload }, { default: config }] = await Promise.all([
    import('payload'),
    import('../../../payload.config'),
  ])
  const payload = await getPayload({ config })
  const validLocales = getValidLocales(payload.config)
  let selectedLocales: CmsLocale[]

  try {
    selectedLocales = resolveSelectedLocales(args, validLocales)
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
  }

  try {
    await syncHotelMetapolicyIcons(payload, {
      execute: args.execute,
      locales: selectedLocales,
    })
    payload.logger.info(
      `[sync-hotel-metapolicies] Completed successfully (${args.execute ? 'execute' : 'dry-run'})`,
    )
    process.exit(0)
  } catch (error) {
    payload.logger.error({ err: error }, '[sync-hotel-metapolicies] Failed')
    process.exit(1)
  }
}

void main()
