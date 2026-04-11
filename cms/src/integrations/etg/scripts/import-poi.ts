// cms/src/integrations/etg/scripts/import-poi.ts
// Import ETG POI (Points of Interest) from dump files into the database.
// Run: pnpm etg:import-poi --locale ru
// Run: pnpm etg:import-poi --all-locales
// Run: pnpm etg:import-poi --locale en --dry-run --limit 100

import 'dotenv/config'

import { getPayload } from 'payload'
import config from '@payload-config'
import { getEtgConfig } from '../config'
import { EtgHttpClient } from '../core/http-client'
import { DumpDownloader } from '../utils/dump-downloader'
import { PoiDumpTransformer } from '../transformers/poi-transformer'
import { PoiDumpImporter } from '../importers/poi-importer'

// ============================================================
// CLI Argument Parsing
// ============================================================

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
				console.error(`Invalid limit: ${limitStr}`)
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
Usage: pnpm etg:import-poi [options]

Options:
  --locale, -l <locale>   Import single locale (ru or en)
  --all-locales, -a       Import all locales from Payload config
  --dry-run, -d           Parse but don't write to database
  --limit, -n <number>    Import only first N POI records (for testing)
  --help, -h              Show this help message

Examples:
  pnpm etg:import-poi --locale ru
  pnpm etg:import-poi --all-locales
  pnpm etg:import-poi --locale en --dry-run --limit 100
`)
}

// ============================================================
// Locale Resolution
// ============================================================

// Hardcoded locales matching payload.config.ts
const SUPPORTED_LOCALES = ['ru', 'en'] as const
type SupportedLocale = (typeof SUPPORTED_LOCALES)[number]

/**
 * Get supported locales.
 */
function getPayloadLocales(): string[] {
	return [...SUPPORTED_LOCALES]
}

/**
 * Validate that locale is supported by Payload.
 */
function validateLocale(locale: string): locale is SupportedLocale {
	return SUPPORTED_LOCALES.includes(locale as SupportedLocale)
}

// ============================================================
// Main Import Logic
// ============================================================

// Track if we should abort due to SIGINT
let aborted = false

async function main(): Promise<void> {
	// Handle SIGINT gracefully
	process.on('SIGINT', () => {
		if (aborted) {
			console.log('\nForce exit')
			process.exit(1)
		}
		console.log('\nReceived SIGINT. Finishing current batch and exiting...')
		aborted = true
	})

	// Parse CLI arguments
	const args = parseArgs(process.argv.slice(2))

	if (args.help) {
		printHelp()
		process.exit(0)
	}

	// Validate arguments
	if (!args.locale && !args.allLocales) {
		console.error('Please specify --locale <locale> or --all-locales')
		printHelp()
		process.exit(1)
	}

	if (args.locale && args.allLocales) {
		console.error('Cannot use both --locale and --all-locales')
		process.exit(1)
	}

	// Determine locales to process
	const locales = args.allLocales ? getPayloadLocales() : [args.locale!]

	// Validate locales
	for (const locale of locales) {
		if (!validateLocale(locale)) {
			console.error(`Invalid locale: ${locale}. Supported: ${getPayloadLocales().join(', ')}`)
			process.exit(1)
		}
	}

	console.log('[import-poi] Starting ETG POI import...')
	console.log(`[import-poi] Locales: ${locales.join(', ')}`)
	if (args.dryRun) {
		console.log('[import-poi] Mode: DRY RUN (no database writes)')
	}
	if (args.limit) {
		console.log(`[import-poi] Limit: ${args.limit} POI records per locale`)
	}
	console.log()

	// Initialize Payload CMS
	console.log('[import-poi] Initializing Payload CMS...')
	const payload = await getPayload({ config })
	console.log('[import-poi] Payload CMS initialized\n')

	// Initialize ETG client
	console.log('[import-poi] Initializing ETG client...')
	const etgConfig = getEtgConfig()
	const client = new EtgHttpClient(etgConfig)
	const downloader = new DumpDownloader(client)
	console.log(`[import-poi] ETG client initialized (baseUrl: ${etgConfig.baseUrl})\n`)

	// Process each locale
	for (const locale of locales) {
		if (aborted) {
			console.log(`\nSkipping locale ${locale} due to abort request`)
			break
		}

		console.log(`\n${'='.repeat(60)}`)
		console.log(`Processing locale: ${locale}`)
		console.log('='.repeat(60))

		// Create transformer
		const transformer = new PoiDumpTransformer()

		// Create generator that transforms and optionally limits
		let count = 0
		const transformedPois = async function* () {
			for await (const poiDump of downloader.downloadPoi(locale)) {
				if (aborted) {
					console.log('\nAborting download...')
					break
				}
				if (args.limit && count >= args.limit) {
					break
				}
				yield transformer.transform(poiDump)
				count++

				// Log progress during download for large dumps
				if (count % 10000 === 0) {
					console.log(`   Downloaded and transformed ${count.toLocaleString()} POI records...`)
				}
			}
		}

		if (args.dryRun) {
			// Dry run: just count records
			console.log('Dry run - counting and validating records...')
			let n = 0
			const samples: Array<{
				hid: number
				poiCount: number
				firstPoi?: string
			}> = []
			for await (const poi of transformedPois()) {
				n++
				if (samples.length < 3) {
					samples.push({
						hid: poi.hid,
						poiCount: poi.pois.length,
						firstPoi: poi.pois[0]?.poi_name,
					})
				}
			}
			console.log(`\nWould import ${n.toLocaleString()} POI records for locale ${locale}`)

			if (samples.length > 0) {
				console.log('\nSample records:')
				for (const sample of samples) {
					console.log(
						`   - hid=${sample.hid}, poiCount=${sample.poiCount}, firstPoi="${sample.firstPoi}"`,
					)
				}
			}
		} else {
			// Real import
			const importer = new PoiDumpImporter(payload)
			const stats = await importer.importAll(transformedPois())

			console.log(`\nImport complete for locale: ${locale}`)
			console.log(`   Total: ${stats.total.toLocaleString()}`)
			console.log(`   Inserted: ${stats.inserted.toLocaleString()}`)
			console.log(`   Updated: ${stats.updated.toLocaleString()}`)
			console.log(`   Errors: ${stats.errors.toLocaleString()}`)
		}
	}

	// Final summary
	console.log(`\n${'='.repeat(60)}`)
	console.log('[import-poi] All locales processed!')
	console.log('='.repeat(60))

	process.exit(0)
}

main().catch((error) => {
	console.error('Import failed:', error)
	process.exit(1)
})
