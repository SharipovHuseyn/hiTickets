// cms/src/integrations/etg/importers/hotel-importer.ts

import type { Payload } from 'payload'
import type { PayloadHotel } from '../transformers/hotel-transformer'

/**
 * Minimal MongoDB bulk write operation type for upserts.
 * Using local definition to avoid needing mongodb as a direct dependency.
 */
interface BulkWriteOperation {
	updateOne: {
		filter: Record<string, unknown>
		update: { $set: Record<string, unknown> }
		upsert: boolean
	}
}

/**
 * Import statistics tracked during hotel import
 */
export interface ImportStats {
	inserted: number
	updated: number
	errors: number
	total: number
	startTime: number
}

/**
 * Options for configuring hotel import behavior
 */
export interface ImportOptions {
	/** Batch size for bulkWrite operations (default: 500) */
	batchSize?: number
	/** Callback for progress updates */
	onProgress?: (stats: ImportStats) => void
	/** Number of records between progress logs (default: 10000) */
	progressInterval?: number
	/** CMS locales to treat as localized object keys */
	locales?: string[]
}

/**
 * Importer for ETG hotel dump data using MongoDB bulkWrite.
 *
 * Features:
 * - Efficient upsert using `hid` as unique identifier
 * - Dot notation for localized fields (preserves other locales on update)
 * - Progress logging every N records
 * - Continues on errors (ordered: false)
 */
export class HotelDumpImporter {
	private readonly batchSize: number
	private readonly progressInterval: number
	private readonly onProgress?: (stats: ImportStats) => void
	private readonly locales: Set<string>

	constructor(
		private payload: Payload,
		options: ImportOptions = {},
	) {
		this.batchSize = options.batchSize ?? 500
		this.progressInterval = options.progressInterval ?? 10000
		this.onProgress = options.onProgress
		this.locales = new Set(options.locales ?? ['ru'])
	}

	/**
	 * Import a single batch of hotels.
	 *
	 * @param hotels - Array of PayloadHotel documents to import
	 * @returns Counts of inserted and updated documents
	 */
	async importBatch(hotels: PayloadHotel[]): Promise<{ inserted: number; updated: number }> {
		if (hotels.length === 0) {
			return { inserted: 0, updated: 0 }
		}

		const db = (this.payload.db as any).collections['etg-hotels']

		const operations: BulkWriteOperation[] = hotels.map((hotel) => ({
			updateOne: {
				filter: { hid: hotel.hid },
				update: { $set: this.buildSetDocument(hotel) },
				upsert: true,
			},
		}))

		const result = await db.bulkWrite(operations, { ordered: false })

		return {
			inserted: result.upsertedCount ?? 0,
			updated: result.modifiedCount ?? 0,
		}
	}

	/**
	 * Import hotels from an async generator with progress tracking.
	 *
	 * @param hotels - Async iterable of PayloadHotel documents
	 * @returns Final import statistics
	 */
	async importAll(hotels: AsyncIterable<PayloadHotel>): Promise<ImportStats> {
		const stats: ImportStats = {
			inserted: 0,
			updated: 0,
			errors: 0,
			total: 0,
			startTime: Date.now(),
		}

		let batch: PayloadHotel[] = []
		let lastProgressReport = 0

		this.payload.logger.info('📦 Processing hotels...')

		for await (const hotel of hotels) {
			batch.push(hotel)

			if (batch.length >= this.batchSize) {
				await this.processBatch(batch, stats)
				batch = []

				// Report progress at intervals
				if (stats.total - lastProgressReport >= this.progressInterval) {
					this.reportProgress(stats)
					lastProgressReport = stats.total
				}
			}
		}

		// Process remaining hotels
		if (batch.length > 0) {
			await this.processBatch(batch, stats)
		}

		// Final summary
		this.reportFinalSummary(stats)

		return stats
	}

	/**
	 * Process a batch and update statistics.
	 */
	private async processBatch(batch: PayloadHotel[], stats: ImportStats): Promise<void> {
		try {
			const result = await this.importBatch(batch)
			stats.inserted += result.inserted
			stats.updated += result.updated
			stats.total += batch.length
		} catch (error) {
			// Log error but continue processing
			// Use console.error for error details since Payload logger has strict overloads
			console.error(`[HotelDumpImporter] Batch error (${batch.length} hotels):`, error)
			stats.errors += batch.length
			stats.total += batch.length
		}

		// Call progress callback if provided
		if (this.onProgress) {
			this.onProgress({ ...stats })
		}
	}

	/**
	 * Report progress at configured intervals.
	 */
	private reportProgress(stats: ImportStats): void {
		const message = `   ${stats.total.toLocaleString()} processed (inserted: ${stats.inserted.toLocaleString()}, updated: ${stats.updated.toLocaleString()})`
		this.payload.logger.info(message)
	}

	/**
	 * Report final import summary with timing.
	 */
	private reportFinalSummary(stats: ImportStats): void {
		const elapsed = (Date.now() - stats.startTime) / 1000
		const timeStr = elapsed < 60 ? `${elapsed.toFixed(1)}s` : `${(elapsed / 60).toFixed(1)}m`

		this.payload.logger.info(
			`✅ Import complete: ${stats.total.toLocaleString()} hotels (inserted: ${stats.inserted.toLocaleString()}, updated: ${stats.updated.toLocaleString()}, errors: ${stats.errors.toLocaleString()})`,
		)
		this.payload.logger.info(`⏱️  Time: ${timeStr}`)
	}

	/**
	 * Build a MongoDB $set document with dot notation for localized fields.
	 *
	 * Localized fields (like `name`, `address`) are stored as `{ ru: "...", en: "..." }`.
	 * Using dot notation (`name.ru`) ensures we only update the specific locale
	 * without overwriting other locales that may already exist.
	 *
	 * @param hotel - PayloadHotel document
	 * @returns Flattened document with dot notation for localized fields
	 */
	private buildSetDocument(hotel: PayloadHotel): Record<string, unknown> {
		const doc: Record<string, unknown> = {}

		for (const [key, value] of Object.entries(hotel)) {
			if (value && typeof value === 'object' && !Array.isArray(value)) {
				// Check if it's a locale object like { ru: "...", en: "..." }
				const keys = Object.keys(value as object)
				if (keys.length > 0 && keys.every((k) => this.locales.has(k))) {
					// Flatten to dot notation for each locale
					for (const [locale, localeValue] of Object.entries(value as object)) {
						doc[`${key}.${locale}`] = localeValue
					}
					continue
				}

				// Handle roomGroups specially - each room group has localized `name`
				if (key === 'roomGroups' && Array.isArray(value)) {
					doc[key] = this.flattenRoomGroups(value as any[])
					continue
				}
			}

			doc[key] = value
		}

		return doc
	}

	/**
	 * Flatten room groups, converting localized names to dot notation within each group.
	 * Note: For arrays, MongoDB replaces the entire array, so we keep structure intact
	 * but ensure the localized names within are properly formatted.
	 */
	private flattenRoomGroups(roomGroups: any[]): any[] {
		// Room groups are stored as an array - MongoDB replaces entire arrays on update
		// So we just return as-is; the locale structure is preserved within each group
		return roomGroups
	}
}
