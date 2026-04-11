// cms/src/integrations/etg/importers/review-importer.ts

import type { Payload } from 'payload'
import type { PayloadReviewRecord } from '../transformers/review-transformer'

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
 * Import statistics tracked during review import
 */
export interface ReviewImportStats {
	inserted: number
	updated: number
	errors: number
	total: number
	/** Total reviews processed (after TripAdvisor filtering) */
	reviewsProcessed: number
	startTime: number
}

/**
 * Options for configuring review import behavior
 */
export interface ReviewImportOptions {
	/** Batch size for bulkWrite operations (default: 500) */
	batchSize?: number
	/** Callback for progress updates */
	onProgress?: (stats: ReviewImportStats) => void
	/** Number of records between progress logs (default: 10000) */
	progressInterval?: number
}

/**
 * Importer for ETG review dump data using MongoDB bulkWrite.
 *
 * Features:
 * - Efficient upsert using `hid` as unique identifier
 * - Progress logging every N records
 * - Continues on errors (ordered: false)
 * - Tracks total reviews processed
 */
export class ReviewDumpImporter {
	private readonly batchSize: number
	private readonly progressInterval: number
	private readonly onProgress?: (stats: ReviewImportStats) => void

	constructor(
		private payload: Payload,
		options: ReviewImportOptions = {},
	) {
		this.batchSize = options.batchSize ?? 500
		this.progressInterval = options.progressInterval ?? 10000
		this.onProgress = options.onProgress
	}

	/**
	 * Import a single batch of review records.
	 *
	 * @param records - Array of PayloadReviewRecord documents to import
	 * @returns Counts of inserted and updated documents
	 */
	async importBatch(
		records: PayloadReviewRecord[],
	): Promise<{ inserted: number; updated: number }> {
		if (records.length === 0) {
			return { inserted: 0, updated: 0 }
		}

		const db = (this.payload.db as any).collections['etg-reviews']

		const operations: BulkWriteOperation[] = records.map((record) => ({
			updateOne: {
				filter: { hid: record.hid },
				update: { $set: this.buildSetDocument(record) },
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
	 * Import review records from an async generator with progress tracking.
	 *
	 * @param records - Async iterable of PayloadReviewRecord documents
	 * @returns Final import statistics
	 */
	async importAll(records: AsyncIterable<PayloadReviewRecord>): Promise<ReviewImportStats> {
		const stats: ReviewImportStats = {
			inserted: 0,
			updated: 0,
			errors: 0,
			total: 0,
			reviewsProcessed: 0,
			startTime: Date.now(),
		}

		let batch: PayloadReviewRecord[] = []
		let lastProgressReport = 0

		this.payload.logger.info('Processing reviews...')

		for await (const record of records) {
			batch.push(record)
			stats.reviewsProcessed += record.reviewCount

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

		// Process remaining records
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
	private async processBatch(batch: PayloadReviewRecord[], stats: ReviewImportStats): Promise<void> {
		try {
			const result = await this.importBatch(batch)
			stats.inserted += result.inserted
			stats.updated += result.updated
			stats.total += batch.length
		} catch (error) {
			// Log error but continue processing
			console.error(`[ReviewDumpImporter] Batch error (${batch.length} records):`, error)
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
	private reportProgress(stats: ReviewImportStats): void {
		const message = `   ${stats.total.toLocaleString()} hotels processed (${stats.reviewsProcessed.toLocaleString()} reviews)`
		this.payload.logger.info(message)
	}

	/**
	 * Report final import summary with timing.
	 */
	private reportFinalSummary(stats: ReviewImportStats): void {
		const elapsed = (Date.now() - stats.startTime) / 1000
		const timeStr = elapsed < 60 ? `${elapsed.toFixed(1)}s` : `${(elapsed / 60).toFixed(1)}m`

		this.payload.logger.info(
			`Import complete: ${stats.total.toLocaleString()} hotels with ${stats.reviewsProcessed.toLocaleString()} reviews (inserted: ${stats.inserted.toLocaleString()}, updated: ${stats.updated.toLocaleString()}, errors: ${stats.errors.toLocaleString()})`,
		)
		this.payload.logger.info(`Time: ${timeStr}`)
	}

	/**
	 * Build a MongoDB $set document for review record.
	 *
	 * Reviews are not localized - the entire record is replaced on each import.
	 *
	 * @param record - PayloadReviewRecord document
	 * @returns Document for $set operation
	 */
	private buildSetDocument(record: PayloadReviewRecord): Record<string, unknown> {
		return {
			hid: record.hid,
			reviews: record.reviews,
			reviewCount: record.reviewCount,
			averageRating: record.averageRating,
			lastUpdated: record.lastUpdated,
		}
	}
}
