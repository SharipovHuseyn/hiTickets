// cms/tests/unit/etg/zstd.spec.ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ZstdDecompressor } from '@/integrations/etg/utils/zstd-decompressor'
import { JsonlParser } from '@/integrations/etg/utils/jsonl-parser'
import { BatchProcessor } from '@/integrations/etg/utils/batch-processor'

// Mock fzstd module
vi.mock('fzstd', () => ({
	decompress: vi.fn(),
}))

// Import the mocked module
import * as fzstd from 'fzstd'

// Helper to convert async generator to array
async function collectAsync<T>(gen: AsyncGenerator<T>): Promise<T[]> {
	const results: T[] = []
	for await (const item of gen) {
		results.push(item)
	}
	return results
}

// Helper to create async iterable from array
async function* arrayToAsyncIterable<T>(arr: T[]): AsyncGenerator<T> {
	for (const item of arr) {
		yield item
	}
}

// =============================================================================
// ZstdDecompressor Tests
// =============================================================================
describe('ZstdDecompressor', () => {
	describe('decompress()', () => {
		beforeEach(() => {
			vi.mocked(fzstd.decompress).mockReset()
		})

		it('successfully decompresses valid zstd data', () => {
			const originalText = 'Hello, World!'
			const encoder = new TextEncoder()
			const expectedOutput = encoder.encode(originalText)
			const mockCompressed = new Uint8Array([0x28, 0xb5, 0x2f, 0xfd]) // zstd magic number + fake data

			vi.mocked(fzstd.decompress).mockReturnValueOnce(expectedOutput)

			const decompressed = ZstdDecompressor.decompress(mockCompressed)

			expect(fzstd.decompress).toHaveBeenCalledWith(mockCompressed)
			const decoder = new TextDecoder()
			expect(decoder.decode(decompressed)).toBe(originalText)
		})

		it('handles empty input - passes to fzstd which may throw', () => {
			const emptyInput = new Uint8Array(0)

			vi.mocked(fzstd.decompress).mockImplementationOnce(() => {
				throw new Error('Invalid zstd data')
			})

			expect(() => ZstdDecompressor.decompress(emptyInput)).toThrow('Invalid zstd data')
		})

		it('throws on invalid/corrupted zstd data', () => {
			const invalidData = new Uint8Array([0x00, 0x01, 0x02, 0x03, 0x04])

			vi.mocked(fzstd.decompress).mockImplementationOnce(() => {
				throw new Error('Invalid frame header')
			})

			expect(() => ZstdDecompressor.decompress(invalidData)).toThrow('Invalid frame header')
		})

		it('throws on truncated zstd data', () => {
			const truncatedData = new Uint8Array([0x28, 0xb5, 0x2f, 0xfd, 0x00])

			vi.mocked(fzstd.decompress).mockImplementationOnce(() => {
				throw new Error('Unexpected end of input')
			})

			expect(() => ZstdDecompressor.decompress(truncatedData)).toThrow('Unexpected end of input')
		})

		it('works with various buffer sizes - small data', () => {
			const smallText = 'a'
			const encoder = new TextEncoder()
			const expectedOutput = encoder.encode(smallText)
			const mockCompressed = new Uint8Array([0x28, 0xb5, 0x2f, 0xfd, 0x01])

			vi.mocked(fzstd.decompress).mockReturnValueOnce(expectedOutput)

			const decompressed = ZstdDecompressor.decompress(mockCompressed)

			expect(new TextDecoder().decode(decompressed)).toBe(smallText)
		})

		it('works with various buffer sizes - large data', () => {
			// Simulate large decompressed output (10KB of repeated content)
			const largeText = 'Lorem ipsum dolor sit amet. '.repeat(400)
			const encoder = new TextEncoder()
			const expectedOutput = encoder.encode(largeText)
			const mockCompressed = new Uint8Array(100) // Smaller compressed input

			vi.mocked(fzstd.decompress).mockReturnValueOnce(expectedOutput)

			const decompressed = ZstdDecompressor.decompress(mockCompressed)

			expect(new TextDecoder().decode(decompressed)).toBe(largeText)
			expect(decompressed.length).toBeGreaterThan(mockCompressed.length)
		})

		it('handles UTF-8 content including Russian text', () => {
			const russianText = 'Привет, мир! Это тестовые данные на русском языке.'
			const encoder = new TextEncoder()
			const expectedOutput = encoder.encode(russianText)
			const mockCompressed = new Uint8Array([0x28, 0xb5, 0x2f, 0xfd, 0x02])

			vi.mocked(fzstd.decompress).mockReturnValueOnce(expectedOutput)

			const decompressed = ZstdDecompressor.decompress(mockCompressed)

			expect(new TextDecoder('utf-8').decode(decompressed)).toBe(russianText)
		})

		it('handles binary data with null bytes', () => {
			const binaryData = new Uint8Array([0x00, 0x01, 0x00, 0xff, 0xfe, 0x00])
			const mockCompressed = new Uint8Array([0x28, 0xb5, 0x2f, 0xfd, 0x03])

			vi.mocked(fzstd.decompress).mockReturnValueOnce(binaryData)

			const decompressed = ZstdDecompressor.decompress(mockCompressed)

			expect(decompressed).toEqual(binaryData)
		})
	})

	describe('decompressBuffer()', () => {
		beforeEach(() => {
			vi.mocked(fzstd.decompress).mockReset()
		})

		it('yields decompressed data from buffer', async () => {
			const originalText = 'Test buffer decompression'
			const encoder = new TextEncoder()
			const expectedOutput = encoder.encode(originalText)
			const mockCompressed = new Uint8Array([0x28, 0xb5, 0x2f, 0xfd, 0x04])

			vi.mocked(fzstd.decompress).mockReturnValueOnce(expectedOutput)

			const chunks = await collectAsync(ZstdDecompressor.decompressBuffer(mockCompressed))

			expect(chunks).toHaveLength(1)
			expect(new TextDecoder().decode(chunks[0])).toBe(originalText)
		})

		it('yields single chunk (not streaming)', async () => {
			const largeOutput = new Uint8Array(1024 * 1024) // 1MB
			const mockCompressed = new Uint8Array(100)

			vi.mocked(fzstd.decompress).mockReturnValueOnce(largeOutput)

			const chunks = await collectAsync(ZstdDecompressor.decompressBuffer(mockCompressed))

			// fzstd decompresses all at once, so we get a single chunk
			expect(chunks).toHaveLength(1)
			expect(chunks[0].length).toBe(1024 * 1024)
		})
	})

	describe('decompressFromUrl()', () => {
		beforeEach(() => {
			vi.stubGlobal('fetch', vi.fn())
			vi.mocked(fzstd.decompress).mockReset()
			vi.spyOn(console, 'log').mockImplementation(() => {})
		})

		afterEach(() => {
			vi.unstubAllGlobals()
			vi.restoreAllMocks()
		})

		it('throws on non-ok response', async () => {
			const mockResponse = new Response(null, { status: 404, statusText: 'Not Found' })
			;(fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce(mockResponse)

			const generator = ZstdDecompressor.decompressFromUrl('https://example.com/test.zst')

			await expect(collectAsync(generator)).rejects.toThrow('Failed to download: 404 Not Found')
		})

		it('throws when response has no body', async () => {
			const mockResponse = {
				ok: true,
				body: null,
			}
			;(fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce(mockResponse)

			const generator = ZstdDecompressor.decompressFromUrl('https://example.com/test.zst')

			await expect(collectAsync(generator)).rejects.toThrow('No response body')
		})

		it('downloads, decompresses and yields data from URL', async () => {
			// Use real zstd compression (native zlib.createZstdDecompress is used now)
			const zlib = await import('zlib')
			const originalText = 'Downloaded and decompressed content'
			const encoder = new TextEncoder()
			const compressedBuffer = zlib.zstdCompressSync(encoder.encode(originalText))

			// Create a mock readable stream that yields the compressed data
			const stream = new ReadableStream({
				start(controller) {
					controller.enqueue(new Uint8Array(compressedBuffer))
					controller.close()
				},
			})

			const mockResponse = {
				ok: true,
				body: stream,
			}
			;(fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce(mockResponse)

			const chunks = await collectAsync(
				ZstdDecompressor.decompressFromUrl('https://example.com/test.zst'),
			)

			expect(chunks.length).toBeGreaterThanOrEqual(1)
			const result = new TextDecoder().decode(Buffer.concat(chunks.map((c) => Buffer.from(c))))
			expect(result).toBe(originalText)
		})

		it('handles multi-chunk downloads with streaming decompression', async () => {
			// Native zlib.createZstdDecompress handles streaming - test with real compressed data
			const zlib = await import('zlib')
			const originalText = 'Multi-chunk download test'
			const encoder = new TextEncoder()
			const compressedBuffer = zlib.zstdCompressSync(encoder.encode(originalText))

			// Split into two chunks (simulating chunked HTTP response)
			const midpoint = Math.floor(compressedBuffer.length / 2)
			const chunk1 = new Uint8Array(compressedBuffer.subarray(0, midpoint))
			const chunk2 = new Uint8Array(compressedBuffer.subarray(midpoint))

			const stream = new ReadableStream({
				start(controller) {
					controller.enqueue(chunk1)
					controller.enqueue(chunk2)
					controller.close()
				},
			})

			const mockResponse = {
				ok: true,
				body: stream,
			}
			;(fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce(mockResponse)

			const chunks = await collectAsync(
				ZstdDecompressor.decompressFromUrl('https://example.com/test.zst'),
			)

			// Native streaming may yield multiple decompressed chunks
			expect(chunks.length).toBeGreaterThanOrEqual(1)
			const result = new TextDecoder().decode(Buffer.concat(chunks.map((c) => Buffer.from(c))))
			expect(result).toBe(originalText)
		})

		it('calls fetch with correct URL', async () => {
			const testUrl = 'https://api.example.com/dumps/hotels.jsonl.zst'
			// Use real zstd compressed data
			const zlib = await import('zlib')
			const compressedBuffer = zlib.zstdCompressSync(new TextEncoder().encode('test'))

			const mockResponse = {
				ok: true,
				body: new ReadableStream({
					start(controller) {
						controller.enqueue(new Uint8Array(compressedBuffer))
						controller.close()
					},
				}),
			}
			;(fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce(mockResponse)

			await collectAsync(ZstdDecompressor.decompressFromUrl(testUrl))

			expect(fetch).toHaveBeenCalledWith(testUrl)
		})
	})
})

// =============================================================================
// JsonlParser Tests
// =============================================================================
describe('JsonlParser', () => {
	describe('parse()', () => {
		beforeEach(() => {
			vi.spyOn(console, 'log').mockImplementation(() => {})
			vi.spyOn(console, 'warn').mockImplementation(() => {})
		})

		afterEach(() => {
			vi.restoreAllMocks()
		})

		it('parses single JSON line correctly', async () => {
			const jsonl = '{"id": 1, "name": "test"}'
			const encoder = new TextEncoder()
			const data = encoder.encode(jsonl)

			const results = await collectAsync(JsonlParser.parse<{ id: number; name: string }>(data))

			expect(results).toHaveLength(1)
			expect(results[0]).toEqual({ id: 1, name: 'test' })
		})

		it('parses multiple JSON lines', async () => {
			const jsonl = '{"id": 1}\n{"id": 2}\n{"id": 3}'
			const encoder = new TextEncoder()
			const data = encoder.encode(jsonl)

			const results = await collectAsync(JsonlParser.parse<{ id: number }>(data))

			expect(results).toHaveLength(3)
			expect(results[0]).toEqual({ id: 1 })
			expect(results[1]).toEqual({ id: 2 })
			expect(results[2]).toEqual({ id: 3 })
		})

		it('handles empty lines between JSON objects', async () => {
			const jsonl = '{"id": 1}\n\n{"id": 2}\n\n\n{"id": 3}\n'
			const encoder = new TextEncoder()
			const data = encoder.encode(jsonl)

			const results = await collectAsync(JsonlParser.parse<{ id: number }>(data))

			expect(results).toHaveLength(3)
			expect(results.map((r) => r.id)).toEqual([1, 2, 3])
		})

		it('continues parsing after invalid JSON (logs warning but does not throw)', async () => {
			// Note: The brace-depth parser only detects objects starting with {
			// Use malformed JSON object to trigger an error
			const jsonl = '{"id": 1}\n{"bad": }\n{"id": 3}'
			const encoder = new TextEncoder()
			const data = encoder.encode(jsonl)

			const results = await collectAsync(JsonlParser.parse<{ id: number }>(data))

			expect(results).toHaveLength(2)
			expect(results[0]).toEqual({ id: 1 })
			expect(results[1]).toEqual({ id: 3 })
			expect(console.warn).toHaveBeenCalled()
		})

		it('suppresses warnings after 5 errors', async () => {
			// Create JSONL with 7 malformed JSON objects (must be {} to be detected)
			const lines = [
				'{"id": 1}',
				'{"bad1": }',
				'{"bad2": }',
				'{"bad3": }',
				'{"bad4": }',
				'{"bad5": }',
				'{"bad6": }', // 6th error - should trigger suppression message
				'{"bad7": }', // 7th error - should be suppressed
				'{"id": 2}',
			]
			const jsonl = lines.join('\n')
			const encoder = new TextEncoder()
			const data = encoder.encode(jsonl)

			const results = await collectAsync(JsonlParser.parse<{ id: number }>(data))

			expect(results).toHaveLength(2)
			// Check that suppression message was logged
			expect(console.warn).toHaveBeenCalledWith(
				'[JsonlParser] Suppressing further parse errors...',
			)
		})

		it('handles UTF-8 encoded content (Russian text)', async () => {
			const jsonl =
				'{"city": "Москва", "country": "Россия"}\n{"city": "Санкт-Петербург", "country": "Россия"}'
			const encoder = new TextEncoder()
			const data = encoder.encode(jsonl)

			const results = await collectAsync(
				JsonlParser.parse<{ city: string; country: string }>(data),
			)

			expect(results).toHaveLength(2)
			expect(results[0]).toEqual({ city: 'Москва', country: 'Россия' })
			expect(results[1]).toEqual({ city: 'Санкт-Петербург', country: 'Россия' })
		})

		it('handles mixed language content', async () => {
			const jsonl =
				'{"name_en": "Moscow", "name_ru": "Москва"}\n{"name_en": "Beijing", "name_zh": "北京"}'
			const encoder = new TextEncoder()
			const data = encoder.encode(jsonl)

			const results = await collectAsync(JsonlParser.parse<Record<string, string>>(data))

			expect(results).toHaveLength(2)
			expect(results[0]).toEqual({ name_en: 'Moscow', name_ru: 'Москва' })
			expect(results[1]).toEqual({ name_en: 'Beijing', name_zh: '北京' })
		})

		it('handles empty input', async () => {
			const encoder = new TextEncoder()
			const data = encoder.encode('')

			const results = await collectAsync(JsonlParser.parse(data))

			expect(results).toHaveLength(0)
		})

		it('handles whitespace-only input', async () => {
			const encoder = new TextEncoder()
			const data = encoder.encode('   \n\n   \n')

			const results = await collectAsync(JsonlParser.parse(data))

			expect(results).toHaveLength(0)
		})

		it('handles lines with leading/trailing whitespace', async () => {
			const jsonl = '  {"id": 1}  \n\t{"id": 2}\t'
			const encoder = new TextEncoder()
			const data = encoder.encode(jsonl)

			const results = await collectAsync(JsonlParser.parse<{ id: number }>(data))

			expect(results).toHaveLength(2)
			expect(results[0]).toEqual({ id: 1 })
			expect(results[1]).toEqual({ id: 2 })
		})

		it('parses complex nested objects', async () => {
			const jsonl = '{"hotel": {"id": 1, "rooms": [{"type": "suite"}]}, "active": true}'
			const encoder = new TextEncoder()
			const data = encoder.encode(jsonl)

			type HotelData = {
				hotel: { id: number; rooms: Array<{ type: string }> }
				active: boolean
			}
			const results = await collectAsync(JsonlParser.parse<HotelData>(data))

			expect(results).toHaveLength(1)
			expect(results[0].hotel.id).toBe(1)
			expect(results[0].hotel.rooms[0].type).toBe('suite')
			expect(results[0].active).toBe(true)
		})

		it('only parses objects, not arrays (brace-depth parser limitation)', async () => {
			// The new brace-depth parser only tracks {} not []
			// Arrays at the top level are ignored (this is by design for ETG hotel data)
			const jsonl = '[1, 2, 3]\n["a", "b", "c"]'
			const encoder = new TextEncoder()
			const data = encoder.encode(jsonl)

			const results = await collectAsync(JsonlParser.parse<unknown[]>(data))

			// Arrays are not parsed - they're ignored as non-object content
			expect(results).toHaveLength(0)
		})
	})

	describe('parseSync()', () => {
		it('parses single JSON line correctly', () => {
			const jsonl = '{"id": 1, "name": "test"}'

			const results = [...JsonlParser.parseSync<{ id: number; name: string }>(jsonl)]

			expect(results).toHaveLength(1)
			expect(results[0]).toEqual({ id: 1, name: 'test' })
		})

		it('parses multiple JSON lines', () => {
			const jsonl = '{"id": 1}\n{"id": 2}\n{"id": 3}'

			const results = [...JsonlParser.parseSync<{ id: number }>(jsonl)]

			expect(results).toHaveLength(3)
			expect(results.map((r) => r.id)).toEqual([1, 2, 3])
		})

		it('handles empty lines', () => {
			const jsonl = '{"id": 1}\n\n{"id": 2}'

			const results = [...JsonlParser.parseSync<{ id: number }>(jsonl)]

			expect(results).toHaveLength(2)
		})

		it('ignores non-object content between valid objects', () => {
			// The brace-depth parser ignores content that doesn't start with {
			// This is different from old line-based behavior
			const jsonl = '{"id": 1}\ninvalid\n{"id": 2}'

			const results = [...JsonlParser.parseSync<{ id: number }>(jsonl)]

			// Both valid objects are parsed, 'invalid' is silently ignored
			expect(results).toHaveLength(2)
			expect(results[0]).toEqual({ id: 1 })
			expect(results[1]).toEqual({ id: 2 })
		})

		it('handles empty string input', () => {
			const results = [...JsonlParser.parseSync('')]

			expect(results).toHaveLength(0)
		})

		it('handles Russian text', () => {
			const jsonl = '{"name": "Отель Москва"}'

			const results = [...JsonlParser.parseSync<{ name: string }>(jsonl)]

			expect(results[0].name).toBe('Отель Москва')
		})
	})

	describe('parseAll()', () => {
		it('returns all parsed results with error count', () => {
			// Use malformed JSON object to trigger an error (plain text is ignored)
			const jsonl = '{"id": 1}\n{"bad": }\n{"id": 3}'
			const encoder = new TextEncoder()
			const data = encoder.encode(jsonl)

			const { results, errorCount, totalLines } = JsonlParser.parseAll<{ id: number }>(data)

			expect(results).toHaveLength(2)
			expect(results[0]).toEqual({ id: 1 })
			expect(results[1]).toEqual({ id: 3 })
			expect(errorCount).toBe(1)
			// totalLines is now objectCount (number of {} objects detected)
			expect(totalLines).toBe(3)
		})

		it('returns zero errors for valid JSONL', () => {
			const jsonl = '{"id": 1}\n{"id": 2}'
			const encoder = new TextEncoder()
			const data = encoder.encode(jsonl)

			const { results, errorCount } = JsonlParser.parseAll<{ id: number }>(data)

			expect(results).toHaveLength(2)
			expect(errorCount).toBe(0)
		})

		it('handles empty input', () => {
			const encoder = new TextEncoder()
			const data = encoder.encode('')

			const { results, errorCount, totalLines } = JsonlParser.parseAll(data)

			expect(results).toHaveLength(0)
			expect(errorCount).toBe(0)
			// totalLines is now objectCount - no objects in empty input
			expect(totalLines).toBe(0)
		})

		it('counts multiple errors correctly', () => {
			// Use malformed JSON objects to trigger errors (plain text is ignored)
			const jsonl = '{"bad1": }\n{"bad2": }\n{"id": 1}\n{"bad3": }'
			const encoder = new TextEncoder()
			const data = encoder.encode(jsonl)

			const { results, errorCount, totalLines } = JsonlParser.parseAll<{ id: number }>(data)

			expect(results).toHaveLength(1)
			expect(results[0]).toEqual({ id: 1 })
			expect(errorCount).toBe(3)
			// totalLines is now objectCount (4 objects detected)
			expect(totalLines).toBe(4)
		})

		it('skips empty lines without counting as errors', () => {
			const jsonl = '{"id": 1}\n\n\n{"id": 2}'
			const encoder = new TextEncoder()
			const data = encoder.encode(jsonl)

			const { results, errorCount, totalLines } = JsonlParser.parseAll<{ id: number }>(data)

			expect(results).toHaveLength(2)
			expect(errorCount).toBe(0)
			// totalLines is now objectCount (only 2 objects, empty lines don't count)
			expect(totalLines).toBe(2)
		})
	})
})

// =============================================================================
// BatchProcessor Tests
// =============================================================================
describe('BatchProcessor', () => {
	describe('constructor', () => {
		it('creates processor with default batch size of 500', () => {
			const processor = new BatchProcessor()

			// Test by processing items and checking batch sizes
			const items = Array.from({ length: 600 }, (_, i) => i)
			const batches = [...processor.processSync(items)]

			expect(batches).toHaveLength(2)
			expect(batches[0]).toHaveLength(500)
			expect(batches[1]).toHaveLength(100)
		})

		it('creates processor with custom batch size', () => {
			const processor = new BatchProcessor(10)

			const items = Array.from({ length: 25 }, (_, i) => i)
			const batches = [...processor.processSync(items)]

			expect(batches).toHaveLength(3)
			expect(batches[0]).toHaveLength(10)
			expect(batches[1]).toHaveLength(10)
			expect(batches[2]).toHaveLength(5)
		})

		it('throws error for batch size of 0', () => {
			expect(() => new BatchProcessor(0)).toThrow('Batch size must be at least 1')
		})

		it('throws error for negative batch size', () => {
			expect(() => new BatchProcessor(-1)).toThrow('Batch size must be at least 1')
			expect(() => new BatchProcessor(-100)).toThrow('Batch size must be at least 1')
		})

		it('accepts batch size of 1', () => {
			const processor = new BatchProcessor(1)

			const items = [1, 2, 3]
			const batches = [...processor.processSync(items)]

			expect(batches).toHaveLength(3)
			expect(batches[0]).toEqual([1])
			expect(batches[1]).toEqual([2])
			expect(batches[2]).toEqual([3])
		})

		it('accepts large batch size', () => {
			const processor = new BatchProcessor(10000)

			const items = Array.from({ length: 100 }, (_, i) => i)
			const batches = [...processor.processSync(items)]

			expect(batches).toHaveLength(1)
			expect(batches[0]).toHaveLength(100)
		})
	})

	describe('process() (async)', () => {
		it('processes items in correct batch sizes', async () => {
			const processor = new BatchProcessor(3)
			const items = [1, 2, 3, 4, 5, 6, 7]

			const batches = await collectAsync(processor.process(arrayToAsyncIterable(items)))

			expect(batches).toHaveLength(3)
			expect(batches[0]).toEqual([1, 2, 3])
			expect(batches[1]).toEqual([4, 5, 6])
			expect(batches[2]).toEqual([7])
		})

		it('handles items fewer than batch size', async () => {
			const processor = new BatchProcessor(10)
			const items = [1, 2, 3]

			const batches = await collectAsync(processor.process(arrayToAsyncIterable(items)))

			expect(batches).toHaveLength(1)
			expect(batches[0]).toEqual([1, 2, 3])
		})

		it('handles empty input array', async () => {
			const processor = new BatchProcessor(10)
			const items: number[] = []

			const batches = await collectAsync(processor.process(arrayToAsyncIterable(items)))

			expect(batches).toHaveLength(0)
		})

		it('handles exact batch size multiple', async () => {
			const processor = new BatchProcessor(3)
			const items = [1, 2, 3, 4, 5, 6]

			const batches = await collectAsync(processor.process(arrayToAsyncIterable(items)))

			expect(batches).toHaveLength(2)
			expect(batches[0]).toEqual([1, 2, 3])
			expect(batches[1]).toEqual([4, 5, 6])
		})

		it('processes complex objects', async () => {
			const processor = new BatchProcessor<{ id: number; name: string }>(2)
			const items = [
				{ id: 1, name: 'one' },
				{ id: 2, name: 'two' },
				{ id: 3, name: 'three' },
			]

			const batches = await collectAsync(processor.process(arrayToAsyncIterable(items)))

			expect(batches).toHaveLength(2)
			expect(batches[0]).toEqual([
				{ id: 1, name: 'one' },
				{ id: 2, name: 'two' },
			])
			expect(batches[1]).toEqual([{ id: 3, name: 'three' }])
		})

		it('maintains item order across batches', async () => {
			const processor = new BatchProcessor(2)
			const items = ['a', 'b', 'c', 'd', 'e']

			const batches = await collectAsync(processor.process(arrayToAsyncIterable(items)))
			const flattened = batches.flat()

			expect(flattened).toEqual(['a', 'b', 'c', 'd', 'e'])
		})

		it('handles single item', async () => {
			const processor = new BatchProcessor(5)
			const items = [42]

			const batches = await collectAsync(processor.process(arrayToAsyncIterable(items)))

			expect(batches).toHaveLength(1)
			expect(batches[0]).toEqual([42])
		})
	})

	describe('processSync()', () => {
		it('processes items in correct batch sizes', () => {
			const processor = new BatchProcessor(3)
			const items = [1, 2, 3, 4, 5, 6, 7]

			const batches = [...processor.processSync(items)]

			expect(batches).toHaveLength(3)
			expect(batches[0]).toEqual([1, 2, 3])
			expect(batches[1]).toEqual([4, 5, 6])
			expect(batches[2]).toEqual([7])
		})

		it('handles empty input', () => {
			const processor = new BatchProcessor(10)

			const batches = [...processor.processSync([])]

			expect(batches).toHaveLength(0)
		})

		it('handles Set as input', () => {
			const processor = new BatchProcessor(2)
			const items = new Set([1, 2, 3, 4])

			const batches = [...processor.processSync(items)]

			expect(batches).toHaveLength(2)
			expect(batches[0]).toHaveLength(2)
			expect(batches[1]).toHaveLength(2)
		})

		it('handles generator as input', () => {
			const processor = new BatchProcessor(2)

			function* numberGenerator() {
				yield 1
				yield 2
				yield 3
			}

			const batches = [...processor.processSync(numberGenerator())]

			expect(batches).toHaveLength(2)
			expect(batches[0]).toEqual([1, 2])
			expect(batches[1]).toEqual([3])
		})
	})

	describe('processWithProgress()', () => {
		it('calls progress callback with correct values', async () => {
			const processor = new BatchProcessor(3)
			const items = [1, 2, 3, 4, 5, 6, 7]
			const progressCalls: Array<{ processed: number; batchNumber: number }> = []

			const onProgress = (processed: number, batchNumber: number) => {
				progressCalls.push({ processed, batchNumber })
			}

			const batches = await collectAsync(
				processor.processWithProgress(arrayToAsyncIterable(items), onProgress),
			)

			expect(batches).toHaveLength(3)
			expect(progressCalls).toHaveLength(3)
			expect(progressCalls[0]).toEqual({ processed: 3, batchNumber: 1 })
			expect(progressCalls[1]).toEqual({ processed: 6, batchNumber: 2 })
			expect(progressCalls[2]).toEqual({ processed: 7, batchNumber: 3 })
		})

		it('does not call progress callback for empty input', async () => {
			const processor = new BatchProcessor(10)
			const onProgress = vi.fn()

			await collectAsync(processor.processWithProgress(arrayToAsyncIterable([]), onProgress))

			expect(onProgress).not.toHaveBeenCalled()
		})

		it('yields same batches as process()', async () => {
			const processor = new BatchProcessor(3)
			const items = [1, 2, 3, 4, 5]
			const onProgress = vi.fn()

			const batchesWithProgress = await collectAsync(
				processor.processWithProgress(arrayToAsyncIterable(items), onProgress),
			)
			const batchesWithoutProgress = await collectAsync(
				processor.process(arrayToAsyncIterable(items)),
			)

			expect(batchesWithProgress).toEqual(batchesWithoutProgress)
		})

		it('calls progress callback in correct order', async () => {
			const processor = new BatchProcessor(2)
			const items = [1, 2, 3, 4, 5, 6]
			const order: number[] = []

			const onProgress = (_processed: number, batchNumber: number) => {
				order.push(batchNumber)
			}

			await collectAsync(
				processor.processWithProgress(arrayToAsyncIterable(items), onProgress),
			)

			expect(order).toEqual([1, 2, 3])
		})

		it('progress callback receives cumulative processed count', async () => {
			const processor = new BatchProcessor(3)
			const items = Array.from({ length: 10 }, (_, i) => i)
			const processedCounts: number[] = []

			const onProgress = (processed: number) => {
				processedCounts.push(processed)
			}

			await collectAsync(
				processor.processWithProgress(arrayToAsyncIterable(items), onProgress),
			)

			expect(processedCounts).toEqual([3, 6, 9, 10])
		})
	})

	describe('count() static method', () => {
		it('counts items correctly', async () => {
			const items = [1, 2, 3, 4, 5]

			const count = await BatchProcessor.count(arrayToAsyncIterable(items))

			expect(count).toBe(5)
		})

		it('returns zero for empty input', async () => {
			const count = await BatchProcessor.count(arrayToAsyncIterable([]))

			expect(count).toBe(0)
		})

		it('counts complex objects', async () => {
			const items = [{ a: 1 }, { b: 2 }, { c: 3 }]

			const count = await BatchProcessor.count(arrayToAsyncIterable(items))

			expect(count).toBe(3)
		})

		it('counts large iterables', async () => {
			const items = Array.from({ length: 10000 }, (_, i) => i)

			const count = await BatchProcessor.count(arrayToAsyncIterable(items))

			expect(count).toBe(10000)
		})

		it('works with generic types', async () => {
			const stringItems = ['a', 'b', 'c']
			const numberItems = [1, 2, 3, 4]
			const objectItems = [{ x: 1 }, { x: 2 }]

			const stringCount = await BatchProcessor.count(arrayToAsyncIterable(stringItems))
			const numberCount = await BatchProcessor.count(arrayToAsyncIterable(numberItems))
			const objectCount = await BatchProcessor.count(arrayToAsyncIterable(objectItems))

			expect(stringCount).toBe(3)
			expect(numberCount).toBe(4)
			expect(objectCount).toBe(2)
		})
	})
})
