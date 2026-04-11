// cms/src/integrations/etg/utils/jsonl-parser.ts

/**
 * Parser for JSONL (JSON Lines) format - one JSON object per line.
 * ETG dumps use this format for streaming large datasets.
 */
export class JsonlParser {
	/**
	 * Parse JSONL data from a decompressed buffer.
	 * Yields one parsed object per line, skipping empty lines.
	 *
	 * @param data - Decompressed JSONL data as Uint8Array
	 * @yields Parsed JSON objects
	 */
	static async *parse<T>(data: Uint8Array): AsyncGenerator<T> {
		const decoder = new TextDecoder('utf-8')
		const text = decoder.decode(data)
		const lines = text.split('\n')

		let lineNumber = 0
		let parsedCount = 0
		let errorCount = 0

		for (const line of lines) {
			lineNumber++
			const trimmed = line.trim()

			// Skip empty lines
			if (!trimmed) continue

			try {
				yield JSON.parse(trimmed) as T
				parsedCount++
			} catch (error) {
				errorCount++
				// Log first few errors, then suppress to avoid log spam
				if (errorCount <= 5) {
					console.warn(
						`[JsonlParser] Failed to parse line ${lineNumber}: ${trimmed.slice(0, 100)}...`,
					)
				} else if (errorCount === 6) {
					console.warn('[JsonlParser] Suppressing further parse errors...')
				}
				// Continue processing - don't fail entire import for bad lines
			}
		}

		if (errorCount > 0) {
			console.warn(
				`[JsonlParser] Completed with ${errorCount} parse errors out of ${lineNumber} lines`,
			)
		}

		console.log(`[JsonlParser] Parsed ${parsedCount} objects from ${lineNumber} lines`)
	}

	/**
	 * Parse JSONL from a string synchronously.
	 * Useful for smaller payloads or testing.
	 *
	 * @param text - JSONL text content
	 * @yields Parsed JSON objects
	 */
	static *parseSync<T>(text: string): Generator<T> {
		const lines = text.split('\n')

		for (const line of lines) {
			const trimmed = line.trim()
			if (!trimmed) continue

			yield JSON.parse(trimmed) as T
		}
	}

	/**
	 * Parse JSONL with error tracking.
	 * Returns both parsed objects and errors for quality monitoring.
	 *
	 * @param data - Decompressed JSONL data
	 * @returns Object with results array and error count
	 */
	static parseAll<T>(
		data: Uint8Array,
	): { results: T[]; errorCount: number; totalLines: number } {
		const decoder = new TextDecoder('utf-8')
		const text = decoder.decode(data)
		const lines = text.split('\n')

		const results: T[] = []
		let errorCount = 0

		for (const line of lines) {
			const trimmed = line.trim()
			if (!trimmed) continue

			try {
				results.push(JSON.parse(trimmed) as T)
			} catch {
				errorCount++
			}
		}

		return {
			results,
			errorCount,
			totalLines: lines.length,
		}
	}
}
