// cms/src/integrations/etg/utils/zstd-decompressor.ts

import { Readable } from 'stream'
import { createZstdDecompress } from 'zlib'

import * as fzstd from 'fzstd'

/**
 * Utility for decompressing Zstandard (.zst) compressed data.
 * ETG dumps are provided as JSONL files compressed with Zstd.
 *
 * Uses native Node.js 24 zstd for streaming decompression from URLs,
 * and fzstd for synchronous buffer decompression.
 */
export class ZstdDecompressor {
	/**
	 * Decompress a Zstd-compressed buffer synchronously.
	 * Uses fzstd for in-memory buffer decompression.
	 *
	 * @param input - Zstd compressed data
	 * @returns Decompressed data as Uint8Array
	 */
	static decompress(input: Uint8Array): Uint8Array {
		return fzstd.decompress(input)
	}

	/**
	 * Stream decompress from URL using native Node.js zstd.
	 * Yields decompressed chunks as they arrive - no need to download entire file first.
	 *
	 * IMPORTANT: The generator supports early termination - when the consumer
	 * breaks out of the loop, the HTTP connection is properly closed.
	 *
	 * @param url - URL to download and decompress from
	 * @yields Decompressed chunks as Uint8Array
	 */
	static async *decompressFromUrl(url: string): AsyncGenerator<Uint8Array> {
		const response = await fetch(url)

		if (!response.ok) {
			throw new Error(`Failed to download: ${response.status} ${response.statusText}`)
		}

		if (!response.body) {
			throw new Error('No response body')
		}

		// Convert Web ReadableStream to Node Readable
		const nodeStream = Readable.fromWeb(response.body as any)

		// Create zstd decompressor
		const decompressor = createZstdDecompress()

		// Pipe through decompressor
		const decompressedStream = nodeStream.pipe(decompressor)

		try {
			for await (const chunk of decompressedStream) {
				yield chunk as Uint8Array
			}
		} finally {
			// Clean up on early termination (important for --limit flag)
			if (!nodeStream.destroyed) {
				nodeStream.destroy()
			}
			if (!decompressor.destroyed) {
				decompressor.destroy()
			}
		}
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
