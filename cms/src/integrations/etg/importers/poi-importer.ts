// cms/src/integrations/etg/importers/poi-importer.ts

import type { Payload } from 'payload'
import type { PayloadPoi } from '../transformers/poi-transformer'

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
 * Import statistics tracked during POI import
 */
export interface PoiImportStats {
	inserted: number
	updated: number
	errors: number
	total: number
	startTime: number
}

/**
 * Options for configuring POI import behavior
 */
export interface PoiImportOptions {
	/** Batch size for bulkWrite operations (default: 500) */
	batchSize?: number
	/** Callback for progress updates */
	onProgress?: (stats: PoiImportStats) => void
	/** Number of records between progress logs (default: 10000) */
	progressInterval?: number
}

/**
 * Importer for ETG POI dump data using MongoDB bulkWrite.
 *
 * Features:
 * - Efficient upsert using `hid` as unique identifier
 * - Progress logging every N records
 * - Continues on errors (ordered: false)
 */
export class PoiDumpImporter {
	private readonly batchSize: number
	private readonly progressInterval: number
	private readonly onProgress?: (stats: PoiImportStats) => void

	constructor(
		private payload: Payload,
		options: PoiImportOptions = {},
	) {
		this.batchSize = options.batchSize ?? 500
		this.progressInterval = options.progressInterval ?? 10000
		this.onProgress = options.onProgress
	}

	/**
	 * Import a single batch of POI records.
	 *
	 * @param pois - Array of PayloadPoi documents to import
	 * @returns Counts of inserted and updated documents
	 */
	async importBatch(pois: PayloadPoi[]): Promise<{ inserted: number; updated: number }> {
		if (pois.length === 0) {
			return { inserted: 0, updated: 0 }
		}

		const db = (this.payload.db as any).collections['etg-poi']

		const operations: BulkWriteOperation[] = pois.map((poi) => ({
			updateOne: {
				filter: { hid: poi.hid },
				update: { $set: this.buildSetDocument(poi) },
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
	 * Import POI records from an async generator with progress tracking.
	 *
	 * @param pois - Async iterable of PayloadPoi documents
	 * @returns Final import statistics
	 */
	async importAll(pois: AsyncIterable<PayloadPoi>): Promise<PoiImportStats> {
		const stats: PoiImportStats = {
			inserted: 0,
			updated: 0,
			errors: 0,
			total: 0,
			startTime: Date.now(),
		}

		let batch: PayloadPoi[] = []
		let lastProgressReport = 0

		this.payload.logger.info('[PoiDumpImporter] Processing POI records...')

		for await (const poi of pois) {
			batch.push(poi)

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

		// Process remaining POI records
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
	private async processBatch(batch: PayloadPoi[], stats: PoiImportStats): Promise<void> {
		try {
			const result = await this.importBatch(batch)
			stats.inserted += result.inserted
			stats.updated += result.updated
			stats.total += batch.length
		} catch (error) {
			// Log error but continue processing
			console.error(`[PoiDumpImporter] Batch error (${batch.length} POI records):`, error)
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
	private reportProgress(stats: PoiImportStats): void {
		const message = `   ${stats.total.toLocaleString()} processed (inserted: ${stats.inserted.toLocaleString()}, updated: ${stats.updated.toLocaleString()})`
		this.payload.logger.info(message)
	}

	/**
	 * Report final import summary with timing.
	 */
	private reportFinalSummary(stats: PoiImportStats): void {
		const elapsed = (Date.now() - stats.startTime) / 1000
		const timeStr = elapsed < 60 ? `${elapsed.toFixed(1)}s` : `${(elapsed / 60).toFixed(1)}m`

		this.payload.logger.info(
			`[PoiDumpImporter] Import complete: ${stats.total.toLocaleString()} POI records (inserted: ${stats.inserted.toLocaleString()}, updated: ${stats.updated.toLocaleString()}, errors: ${stats.errors.toLocaleString()})`,
		)
		this.payload.logger.info(`[PoiDumpImporter] Time: ${timeStr}`)
	}

	/**
	 * Build a MongoDB $set document.
	 *
	 * POI data is simpler than hotels - no localized fields with dot notation needed.
	 *
	 * @param poi - PayloadPoi document
	 * @returns Document for $set operation
	 */
	private buildSetDocument(poi: PayloadPoi): Record<string, unknown> {
		return {
			hid: poi.hid,
			pois: poi.pois,
			lastUpdated: poi.lastUpdated,
		}
	}
}
