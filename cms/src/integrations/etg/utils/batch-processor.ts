// cms/src/integrations/etg/utils/batch-processor.ts

/**
 * Utility for collecting items into batches for bulk operations.
 * Used to group parsed dump records for efficient MongoDB bulkWrite.
 */
export class BatchProcessor<T> {
	private readonly batchSize: number

	/**
	 * Create a new batch processor
	 * @param batchSize - Number of items per batch (default: 500)
	 */
	constructor(batchSize: number = 500) {
		if (batchSize < 1) {
			throw new Error('Batch size must be at least 1')
		}
		this.batchSize = batchSize
	}

	/**
	 * Collect items into batches.
	 * Yields arrays of items when batch size is reached.
	 * Always yields remaining items as final partial batch.
	 *
	 * @param items - Async iterable of items to batch
	 * @yields Arrays of items, each up to batchSize length
	 */
	async *process(items: AsyncIterable<T>): AsyncGenerator<T[]> {
		let batch: T[] = []

		for await (const item of items) {
			batch.push(item)

			if (batch.length >= this.batchSize) {
				yield batch
				batch = []
			}
		}

		// Yield remaining items as final partial batch
		if (batch.length > 0) {
			yield batch
		}
	}

	/**
	 * Process items with progress tracking callback.
	 * Useful for logging import progress.
	 *
	 * @param items - Async iterable of items to batch
	 * @param onProgress - Callback with total processed count and batch number
	 * @yields Arrays of items, each up to batchSize length
	 */
	async *processWithProgress(
		items: AsyncIterable<T>,
		onProgress: (processed: number, batchNumber: number) => void,
	): AsyncGenerator<T[]> {
		let totalProcessed = 0
		let batchNumber = 0

		for await (const batch of this.process(items)) {
			batchNumber++
			totalProcessed += batch.length
			onProgress(totalProcessed, batchNumber)
			yield batch
		}
	}

	/**
	 * Count items without processing.
	 * Useful for getting total count before batched processing.
	 *
	 * @param items - Async iterable of items to count
	 * @returns Total count of items
	 */
	static async count<T>(items: AsyncIterable<T>): Promise<number> {
		let count = 0
		for await (const _ of items) {
			count++
		}
		return count
	}

	/**
	 * Process synchronous iterable (for testing)
	 *
	 * @param items - Iterable of items to batch
	 * @yields Arrays of items, each up to batchSize length
	 */
	*processSync(items: Iterable<T>): Generator<T[]> {
		let batch: T[] = []

		for (const item of items) {
			batch.push(item)

			if (batch.length >= this.batchSize) {
				yield batch
				batch = []
			}
		}

		if (batch.length > 0) {
			yield batch
		}
	}
}
