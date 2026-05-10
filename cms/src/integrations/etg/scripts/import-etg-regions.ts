import 'dotenv/config'
import { getPayload } from 'payload'
import config from '@payload-config'
import { resolveScriptLocales } from '@/lib/i18n/cms-locales'
import { getEtgConfig } from '../config'
import { EtgHttpClient } from '../core/http-client'
import { RegionDumpImporter } from '../importers/region-importer'
import { DumpDownloader } from '../utils/dump-downloader'

interface ParsedArgs {
	locale?: string
	allLocales: boolean
	dryRun: boolean
	limit?: number
	help: boolean
}

function parseArgs(argv: string[]): ParsedArgs {
	const args: ParsedArgs = {
		allLocales: false,
		dryRun: false,
		help: false,
	}

	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i]

		if (arg === '--locale' || arg === '-l') {
			args.locale = argv[++i]
		} else if (arg === '--all-locales' || arg === '-a') {
			args.allLocales = true
		} else if (arg === '--dry-run' || arg === '-d') {
			args.dryRun = true
		} else if (arg === '--limit' || arg === '-n') {
			const limitStr = argv[++i]
			const limit = parseInt(limitStr, 10)
			if (isNaN(limit) || limit <= 0) {
				console.error(`❌ Invalid limit: ${limitStr}`)
				process.exit(1)
			}
			args.limit = limit
		} else if (arg === '--help' || arg === '-h') {
			args.help = true
		}
	}

	return args
}

function printHelp(): void {
	console.log(`
Usage: pnpm etg:import-etg-regions [options]
Options:
  --locale, -l <locale>   Import single CMS locale
  --all-locales, -a       Import all locales from Payload config
  --dry-run, -d           Validate and preview without DB writes
  --limit, -n <number>    Import only first N regions per locale
  --help, -h              Show this help

Examples:
  pnpm etg:import-etg-regions --locale ru
  pnpm etg:import-etg-regions --all-locales
  pnpm etg:import-etg-regions --locale en --dry-run --limit 100
`)
}

function getDisplayName(
	name: Record<string, string | null> | string | null | undefined,
	locale: string,
	id: number,
): string {
	if (typeof name === 'string') {
		return name
	}

	if (!name || typeof name !== 'object') {
		return `ETG region ${id}`
	}

	return name[locale] || name.ru || name.en || Object.values(name).find(Boolean) || `ETG region ${id}`
}

let aborted = false

async function main(): Promise<void> {
	process.on('SIGINT', () => {
		if (aborted) {
			console.log('\n⚠️  Force exit')
			process.exit(1)
		}

		console.log('\n⚠️  Received SIGINT. Finishing current batch and exiting...')
		aborted = true
	})

	const args = parseArgs(process.argv.slice(2))

	if (args.help) {
		printHelp()
		process.exit(0)
	}

	if (!args.locale && !args.allLocales) {
		console.error('❌ Please specify --locale <locale> or --all-locales')
		printHelp()
		process.exit(1)
	}

	if (args.locale && args.allLocales) {
		console.error('❌ Cannot use both --locale and --all-locales')
		process.exit(1)
	}

	console.log('[import-etg-regions] Initializing Payload CMS...')
	const payload = await getPayload({ config })
	const localeResolution = resolveScriptLocales(args, payload.config)
	const locales = localeResolution.locales

	if (localeResolution.invalidLocale) {
		console.error(
			`❌ Invalid locale: ${localeResolution.invalidLocale}. Supported: ${localeResolution.validLocales.join(', ')}`,
		)
		process.exit(1)
	}

	console.log('[import-etg-regions] Payload CMS initialized\n')
	console.log('[import-etg-regions] Starting ETG regions import...')
	console.log(`[import-etg-regions] Locales: ${locales.join(', ')}`)
	console.log('[import-etg-regions] Initializing ETG client...')

	const etgConfig = getEtgConfig()
	const client = new EtgHttpClient(etgConfig)
	const downloader = new DumpDownloader(client)

	console.log(`[import-etg-regions] ETG client initialized (baseUrl: ${etgConfig.baseUrl})\n`)

	if (args.dryRun) {
		console.log('[import-etg-regions] Mode: DRY RUN (no database writes)')
	}

	if (args.limit) {
		console.log(`[import-etg-regions] Limit: ${args.limit} regions per locale`)
	}

	for (const locale of locales) {
		if (aborted) {
			console.log(`\n⚠️  Skipping locale ${locale} due to abort request`)
			break
		}

		console.log(`\n${'='.repeat(60)}`)
		console.log(`⬇️  Processing locale: ${locale}`)
		console.log('='.repeat(60))

		let count = 0
		const regionStream = async function* () {
			for await (const region of downloader.downloadRegions(locale)) {
				if (aborted) {
					console.log('\n⚠️  Aborting download...')
					break
				}

				if (args.limit && count >= args.limit) {
					break
				}

				yield region
				count++
			}
		}

		if (args.dryRun) {
			let total = 0
			const samples: Array<{
				id: number
				type: string
				displayName: string
				countryCode: string | null
			}> = []

			for await (const region of regionStream()) {
				total++
				if (samples.length < 5) {
					samples.push({
						id: region.id,
						type: region.type,
						displayName: getDisplayName(region.name, locale, region.id),
						countryCode: region.country_code ?? null,
					})
				}
			}

			console.log(`\n📊 Would import ${total.toLocaleString()} ETG regions for locale ${locale}`)
			if (samples.length > 0) {
				console.log('\n📋 Sample records:')
				for (const sample of samples) {
					console.log(
						`   - id=${sample.id}, type=${sample.type}, name="${sample.displayName}", country=${sample.countryCode}`,
					)
				}
			}
		} else {
			const importer = new RegionDumpImporter(payload, { locale })
			const stats = await importer.importAll(regionStream())

			console.log(`\n✅ Import complete for locale: ${locale}`)
			console.log(`   Total: ${stats.total.toLocaleString()}`)
			console.log(`   Inserted: ${stats.inserted.toLocaleString()}`)
			console.log(`   Updated: ${stats.updated.toLocaleString()}`)
			console.log(`   Errors: ${stats.errors.toLocaleString()}`)
		}
	}

	console.log(`\n${'='.repeat(60)}`)
	console.log('[import-etg-regions] All locales processed!')
	console.log('='.repeat(60))
	process.exit(0)
}

main().catch((error) => {
	console.error('[import-etg-regions] Import failed:', error)
	process.exit(1)
})
