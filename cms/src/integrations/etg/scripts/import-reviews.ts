// cms/src/integrations/etg/scripts/import-reviews.ts
// Import ETG reviews from dump files into the database.
// Run: pnpm etg:import-reviews --locale ru
// Run: pnpm etg:import-reviews --all-locales
// Run: pnpm etg:import-reviews --locale en --dry-run --limit 100

import 'dotenv/config'

import { getPayload } from 'payload'
import config from '@payload-config'
import { getEtgConfig } from '../config'
import { EtgHttpClient } from '../core/http-client'
import { DumpDownloader } from '../utils/dump-downloader'
import { ReviewDumpTransformer } from '../transformers/review-transformer'
import { ReviewDumpImporter } from '../importers/review-importer'
import type { EtgReview } from '../types'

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
Usage: pnpm etg:import-reviews [options]

Import ETG hotel reviews from dump files.

IMPORTANT: TripAdvisor reviews are automatically filtered out per ETG compliance.

Options:
  --locale, -l <locale>   Import single locale (ru or en)
  --all-locales, -a       Import all locales from Payload config
  --dry-run, -d           Parse but don't write to database
  --limit, -n <number>    Import only first N hotel review records (for testing)
  --help, -h              Show this help message

Examples:
  pnpm etg:import-reviews --locale ru
  pnpm etg:import-reviews --all-locales
  pnpm etg:import-reviews --locale en --dry-run --limit 100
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

	console.log('[import-reviews] Starting ETG reviews import...')
	console.log(`[import-reviews] Locales: ${locales.join(', ')}`)
	console.log('[import-reviews] NOTE: TripAdvisor reviews will be automatically filtered out')
	if (args.dryRun) {
		console.log('[import-reviews] Mode: DRY RUN (no database writes)')
	}
	if (args.limit) {
		console.log(`[import-reviews] Limit: ${args.limit} hotel records per locale`)
	}
	console.log()

	// Initialize Payload CMS
	console.log('[import-reviews] Initializing Payload CMS...')
	const payload = await getPayload({ config })
	console.log('[import-reviews] Payload CMS initialized\n')

	// Initialize ETG client
	console.log('[import-reviews] Initializing ETG client...')
	const etgConfig = getEtgConfig()
	const client = new EtgHttpClient(etgConfig)
	const downloader = new DumpDownloader(client)
	console.log(`[import-reviews] ETG client initialized (baseUrl: ${etgConfig.baseUrl})\n`)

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
		const transformer = new ReviewDumpTransformer()

		// Create generator that transforms and optionally limits
		let count = 0
		let totalReviewsRaw = 0
		let totalReviewsFiltered = 0
		let tripAdvisorFiltered = 0

		const transformedRecords = async function* () {
			for await (const record of downloader.downloadReviews(locale)) {
				if (aborted) {
					console.log('\nAborting download...')
					break
				}
				if (args.limit && count >= args.limit) {
					break
				}

				// Track raw review counts before filtering
				totalReviewsRaw += record.reviews?.length ?? 0
				const tripAdvisorCount = record.reviews?.filter(
					(r: EtgReview) => r.source?.toLowerCase() === 'tripadvisor',
				).length ?? 0
				tripAdvisorFiltered += tripAdvisorCount

				const transformed = transformer.transform(record)
				if (transformed) {
					totalReviewsFiltered += transformed.reviewCount
					yield transformed
					count++

					// Log progress during download for large dumps
					if (count % 10000 === 0) {
						console.log(
							`   Downloaded and transformed ${count.toLocaleString()} hotel records (${totalReviewsFiltered.toLocaleString()} reviews)...`,
						)
					}
				}
			}
		}

		if (args.dryRun) {
			// Dry run: just count records
			console.log('Dry run - counting and validating records...')
			let n = 0
			const samples: Array<{
				hid: number
				reviewCount: number
				averageRating: number
			}> = []
			for await (const record of transformedRecords()) {
				n++
				if (samples.length < 3) {
					samples.push({
						hid: record.hid,
						reviewCount: record.reviewCount,
						averageRating: record.averageRating,
					})
				}
			}
			console.log(`\nWould import ${n.toLocaleString()} hotel review records for locale ${locale}`)
			console.log(`Total reviews: ${totalReviewsFiltered.toLocaleString()} (after filtering)`)
			console.log(
				`TripAdvisor reviews filtered: ${tripAdvisorFiltered.toLocaleString()} (from ${totalReviewsRaw.toLocaleString()} raw)`,
			)

			if (samples.length > 0) {
				console.log('\nSample records:')
				for (const sample of samples) {
					console.log(
						`   - hid=${sample.hid}, reviews=${sample.reviewCount}, avgRating=${sample.averageRating}`,
					)
				}
			}
		} else {
			// Real import
			const importer = new ReviewDumpImporter(payload)
			const stats = await importer.importAll(transformedRecords())

			console.log(`\nImport complete for locale: ${locale}`)
			console.log(`   Hotels: ${stats.total.toLocaleString()}`)
			console.log(`   Reviews: ${stats.reviewsProcessed.toLocaleString()}`)
			console.log(`   TripAdvisor filtered: ${tripAdvisorFiltered.toLocaleString()}`)
			console.log(`   Inserted: ${stats.inserted.toLocaleString()}`)
			console.log(`   Updated: ${stats.updated.toLocaleString()}`)
			console.log(`   Errors: ${stats.errors.toLocaleString()}`)
		}
	}

	// Final summary
	console.log(`\n${'='.repeat(60)}`)
	console.log('[import-reviews] All locales processed!')
	console.log('='.repeat(60))

	process.exit(0)
}

main().catch((error) => {
	console.error('Import failed:', error)
	process.exit(1)
})
