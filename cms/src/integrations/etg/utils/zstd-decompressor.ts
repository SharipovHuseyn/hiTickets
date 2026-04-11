// cms/src/integrations/etg/utils/zstd-decompressor.ts

import * as fzstd from 'fzstd'

/**
 * Utility for decompressing Zstandard (.zst) compressed data.
 * ETG dumps are provided as JSONL files compressed with Zstd.
 *
 * Note: fzstd decompression is synchronous and requires the full buffer.
 * For very large files (>2GB compressed), this may require significant memory.
 */
export class ZstdDecompressor {
	/**
	 * Decompress a Zstd-compressed buffer synchronously
	 * @param input - Zstd compressed data
	 * @returns Decompressed data as Uint8Array
	 */
	static decompress(input: Uint8Array): Uint8Array {
		return fzstd.decompress(input)
	}

	/**
	 * Decompress from a URL by downloading the full file first.
	 * fzstd doesn't support true streaming, so we collect all chunks
	 * before decompression.
	 *
	 * @param url - URL to download compressed file from
	 * @yields Decompressed data as single Uint8Array chunk
	 */
	static async *decompressFromUrl(url: string): AsyncGenerator<Uint8Array> {
		const response = await fetch(url)

		if (!response.ok) {
			throw new Error(`Failed to download: ${response.status} ${response.statusText}`)
		}

		if (!response.body) {
			throw new Error('No response body')
		}

		// Collect all chunks - fzstd requires complete buffer
		const chunks: Uint8Array[] = []
		const reader = response.body.getReader()
		let totalSize = 0

		while (true) {
			const { done, value } = await reader.read()
			if (done) break
			chunks.push(value)
			totalSize += value.length
		}

		console.log(`[ZstdDecompressor] Downloaded ${(totalSize / 1024 / 1024).toFixed(2)} MB`)

		// Combine chunks into single buffer
		const compressed = new Uint8Array(totalSize)
		let offset = 0
		for (const chunk of chunks) {
			compressed.set(chunk, offset)
			offset += chunk.length
		}

		// Decompress and yield
		const decompressed = fzstd.decompress(compressed)
		console.log(`[ZstdDecompressor] Decompressed to ${(decompressed.length / 1024 / 1024).toFixed(2)} MB`)

		yield decompressed
	}

	/**
	 * Decompress from a buffer that was already downloaded.
	 * Useful when the compressed data is already in memory.
	 *
	 * @param compressed - Zstd compressed buffer
	 * @yields Decompressed data as single Uint8Array chunk
	 */
	static async *decompressBuffer(compressed: Uint8Array): AsyncGenerator<Uint8Array> {
		const decompressed = fzstd.decompress(compressed)
		yield decompressed
	}
}
