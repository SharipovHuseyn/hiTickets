// cms/src/integrations/etg/utils/jsonl-parser.ts

/**
 * Parser for JSONL (JSON Lines) format - one JSON object per line.
 * ETG dumps use this format for streaming large datasets.
 *
 * This parser properly handles:
 * - Escaped newlines within JSON strings (e.g., descriptions with \n)
 * - Escaped quotes within strings
 * - Partial JSON objects split across streaming chunks
 */
export class JsonlParser {
	private buffer = ''
	private depth = 0
	private inString = false
	private escape = false
	private parsedCount = 0
	private errorCount = 0
	private objectCount = 0

	/**
	 * Process a chunk of JSONL data, returning complete JSON objects.
	 * Maintains internal state to handle objects split across chunks.
	 *
	 * @param chunk - Chunk of JSONL text data
	 * @returns Array of parsed JSON objects
	 */
	processChunk<T>(chunk: string): T[] {
		const results: T[] = []

		for (const char of chunk) {
			this.buffer += char

			// Handle escape sequences
			if (this.escape) {
				this.escape = false
				continue
			}

			// Backslash starts an escape sequence (only meaningful inside strings)
			if (char === '\\' && this.inString) {
				this.escape = true
				continue
			}

			// Toggle string state on unescaped quotes
			if (char === '"') {
				this.inString = !this.inString
				continue
			}

			// Only track braces when not inside a string
			if (!this.inString) {
				if (char === '{') {
					this.depth++
				} else if (char === '}') {
					this.depth--

					// Complete JSON object at root level
					if (this.depth === 0) {
						this.objectCount++
						const trimmed = this.buffer.trim()
						if (trimmed) {
							try {
								results.push(JSON.parse(trimmed) as T)
								this.parsedCount++
							} catch (error) {
								this.errorCount++
								// Log first few errors, then suppress to avoid log spam
								if (this.errorCount <= 5) {
									console.warn(
										`[JsonlParser] Failed to parse object ${this.objectCount}: ${trimmed.slice(0, 100)}...`,
									)
								} else if (this.errorCount === 6) {
									console.warn('[JsonlParser] Suppressing further parse errors...')
								}
							}
						}
						this.buffer = ''
					}
				} else if (char === '\n' && this.depth === 0) {
					// Skip bare newlines between objects (outside of any JSON structure)
					this.buffer = ''
				}
			}
		}

		return results
	}

	/**
	 * Finalize parsing and report any remaining buffer content.
	 * Call this after all chunks have been processed.
	 */
	finalize(): void {
		const remaining = this.buffer.trim()
		if (remaining && remaining.startsWith('{')) {
			this.errorCount++
			console.warn(
				`[JsonlParser] Incomplete JSON object at end of data: ${remaining.slice(0, 100)}...`,
			)
		}

		if (this.errorCount > 0) {
			console.warn(
				`[JsonlParser] Completed with ${this.errorCount} parse errors out of ${this.objectCount} objects`,
			)
		}

		console.log(
			`[JsonlParser] Parsed ${this.parsedCount} objects from ${this.objectCount} total objects`,
		)
	}

	/**
	 * Get parsing statistics.
	 */
	getStats(): { parsedCount: number; errorCount: number; objectCount: number } {
		return {
			parsedCount: this.parsedCount,
			errorCount: this.errorCount,
			objectCount: this.objectCount,
		}
	}

	/**
	 * Static helper to create a parser and process chunks from an async generator.
	 * This is the main entry point for streaming JSONL parsing.
	 *
	 * @param chunks - Async generator of Uint8Array chunks (e.g., from decompressor)
	 * @yields Parsed JSON objects
	 */
	static async *parseStream<T>(chunks: AsyncIterable<Uint8Array>): AsyncGenerator<T> {
		const parser = new JsonlParser()
		const decoder = new TextDecoder('utf-8')

		for await (const chunk of chunks) {
			const text = decoder.decode(chunk, { stream: true })
			const results = parser.processChunk<T>(text)
			for (const obj of results) {
				yield obj
			}
		}

		// Process any final bytes
		const finalText = decoder.decode()
		if (finalText) {
			const results = parser.processChunk<T>(finalText)
			for (const obj of results) {
				yield obj
			}
		}

		parser.finalize()
	}

	/**
	 * Parse JSONL data from a single decompressed buffer.
	 * Legacy method - prefer parseStream for streaming data.
	 *
	 * @param data - Decompressed JSONL data as Uint8Array
	 * @yields Parsed JSON objects
	 * @deprecated Use parseStream for streaming data to handle chunks properly
	 */
	static async *parse<T>(data: Uint8Array): AsyncGenerator<T> {
		const parser = new JsonlParser()
		const decoder = new TextDecoder('utf-8')
		const text = decoder.decode(data)

		const results = parser.processChunk<T>(text)
		for (const obj of results) {
			yield obj
		}

		parser.finalize()
	}

	/**
	 * Parse JSONL from a string synchronously.
	 * Uses the same streaming approach for consistency.
	 *
	 * @param text - JSONL text content
	 * @yields Parsed JSON objects
	 */
	static *parseSync<T>(text: string): Generator<T> {
		const parser = new JsonlParser()
		const results = parser.processChunk<T>(text)
		for (const obj of results) {
			yield obj
		}
	}

	/**
	 * Parse JSONL with error tracking.
	 * Returns both parsed objects and errors for quality monitoring.
	 *
	 * @param data - Decompressed JSONL data
	 * @returns Object with results array and error count
	 */
	static parseAll<T>(data: Uint8Array): { results: T[]; errorCount: number; totalLines: number } {
		const parser = new JsonlParser()
		const decoder = new TextDecoder('utf-8')
		const text = decoder.decode(data)

		const results = parser.processChunk<T>(text)

		const stats = parser.getStats()
		return {
			results,
			errorCount: stats.errorCount,
			totalLines: stats.objectCount,
		}
	}
}
