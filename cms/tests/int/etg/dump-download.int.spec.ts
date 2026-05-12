import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { DumpDownloader } from '@/integrations/etg/utils/dump-downloader'
import { EtgHttpClient, type EtgHttpResponse } from '@/integrations/etg/core/http-client'
import { ZstdDecompressor } from '@/integrations/etg/utils/zstd-decompressor'
import type { EtgDumpUrlResponse, EtgRegionDump, EtgHotelDump } from '@/integrations/etg/types'

// Mock the ZstdDecompressor to avoid actual decompression in tests
vi.mock('@/integrations/etg/utils/zstd-decompressor', () => ({
	ZstdDecompressor: {
		decompressFromUrl: vi.fn(),
	},
}))

/**
 * DumpDownloader Integration Tests
 *
 * Tests for the high-level dump downloading and parsing functionality.
 * Uses mocked HTTP client and ZstdDecompressor to avoid external dependencies.
 */
describe('DumpDownloader Integration (int)', () => {
	let mockClient: {
		request: ReturnType<typeof vi.fn>
	}
	let downloader: DumpDownloader

	beforeEach(() => {
		vi.clearAllMocks()

		// Create a mock HTTP client
		mockClient = {
			request: vi.fn(),
		}

		// Create DumpDownloader with mock client
		downloader = new DumpDownloader(mockClient as unknown as EtgHttpClient)
	})

	afterEach(() => {
		vi.restoreAllMocks()
	})

	describe('Constructor', () => {
		it('accepts valid EtgHttpClient configuration', () => {
			const realClient = new EtgHttpClient({
				keyId: 'test-key-id',
				apiKey: 'test-api-key',
				baseUrl: 'https://api.test.com',
				marker: 'test-marker',
				timeout: 60000,
			})

			const instance = new DumpDownloader(realClient)
			expect(instance).toBeInstanceOf(DumpDownloader)
		})
	})

	describe('downloadRegions()', () => {
		it('requests region dump URL from correct endpoint', async () => {
			const mockResponse: EtgHttpResponse<EtgDumpUrlResponse> = {
				ok: true,
				status: 200,
				statusText: 'OK',
				data: {
					data: {
						url: 'https://dumps.etg.test/regions.jsonl.zst',
						last_update: '2024-01-15T10:00:00Z',
					},
				},
				duration: 100,
			}
			mockClient.request.mockResolvedValueOnce(mockResponse)

			// Mock ZstdDecompressor to return JSONL data
			const mockRegions: EtgRegionDump[] = [
				{ id: 1, name: 'Moscow', type: 'city', country_name: 'Russia', country_code: 'RU' },
				{ id: 2, name: 'Russia', type: 'country', country_name: 'Russia', country_code: 'RU' },
			]
			const jsonlData = mockRegions.map((r) => JSON.stringify(r)).join('\n')
			const encoder = new TextEncoder()

			vi.mocked(ZstdDecompressor.decompressFromUrl).mockImplementation(async function* () {
				yield encoder.encode(jsonlData)
			})

			const results: EtgRegionDump[] = []
			for await (const region of downloader.downloadRegions()) {
				results.push(region)
			}

			// Verify correct endpoint was called
			expect(mockClient.request).toHaveBeenCalledWith('/api/b2b/v3/hotel/region/dump/', {
				body: {},
			})

			// Verify regions were parsed correctly
			expect(results).toHaveLength(2)
			expect(results[0]).toMatchObject({ id: 1, name: 'Moscow', type: 'city' })
			expect(results[1]).toMatchObject({ id: 2, name: 'Russia', type: 'country' })
		})

		it('throws error when API returns non-OK response', async () => {
			const mockResponse: EtgHttpResponse<EtgDumpUrlResponse> = {
				ok: false,
				status: 500,
				statusText: 'Internal Server Error',
				data: {} as EtgDumpUrlResponse,
				duration: 50,
			}
			mockClient.request.mockResolvedValueOnce(mockResponse)

			const iterator = downloader.downloadRegions()
			await expect(iterator.next()).rejects.toThrow(
				'Failed to get regions dump URL: 500 Internal Server Error',
			)
		})

		it('throws error on 404 response', async () => {
			const mockResponse: EtgHttpResponse<EtgDumpUrlResponse> = {
				ok: false,
				status: 404,
				statusText: 'Not Found',
				data: {} as EtgDumpUrlResponse,
				duration: 30,
			}
			mockClient.request.mockResolvedValueOnce(mockResponse)

			const iterator = downloader.downloadRegions()
			await expect(iterator.next()).rejects.toThrow(
				'Failed to get regions dump URL: 404 Not Found',
			)
		})

		it('yields regions as async iterable', async () => {
			const mockResponse: EtgHttpResponse<EtgDumpUrlResponse> = {
				ok: true,
				status: 200,
				statusText: 'OK',
				data: { data: { url: 'https://dumps.etg.test/regions.jsonl.zst' } },
				duration: 100,
			}
			mockClient.request.mockResolvedValueOnce(mockResponse)

			const mockRegions: EtgRegionDump[] = [
				{ id: 100, name: 'Test City', type: 'city', country_name: 'Test Country', country_code: 'TC' },
				{ id: 200, name: 'Test Country', type: 'country', country_name: 'Test Country', country_code: 'TC' },
				{ id: 300, name: 'Test Region', type: 'region', country_name: 'Test Country', country_code: 'TC' },
			]
			const jsonlData = mockRegions.map((r) => JSON.stringify(r)).join('\n')
			const encoder = new TextEncoder()

			vi.mocked(ZstdDecompressor.decompressFromUrl).mockImplementation(async function* () {
				yield encoder.encode(jsonlData)
			})

			const results: EtgRegionDump[] = []
			for await (const region of downloader.downloadRegions()) {
				results.push(region)
			}

			expect(results).toHaveLength(3)
			expect(results.map((r) => r.id)).toEqual([100, 200, 300])
		})
	})

	describe('downloadHotels(locale)', () => {
		it('constructs correct URL with locale parameter', async () => {
			const mockResponse: EtgHttpResponse<EtgDumpUrlResponse> = {
				ok: true,
				status: 200,
				statusText: 'OK',
				data: {
					data: {
						url: 'https://dumps.etg.test/hotels_ru.jsonl.zst',
						last_update: '2024-01-15T12:00:00Z',
					},
				},
				duration: 150,
			}
			mockClient.request.mockResolvedValueOnce(mockResponse)

			const mockHotels: EtgHotelDump[] = [
				{
					id: '12345',
					hid: 12345,
					name: 'Test Hotel',
					latitude: 55.75,
					longitude: 37.62,
					region: { id: 1, type: 'city', name: 'Moscow', country_code: 'RU' },
					kind: 'hotel',
					star_rating: 4,
					check_in_time: '14:00:00',
					check_out_time: '12:00:00',
				},
			]
			const jsonlData = mockHotels.map((h) => JSON.stringify(h)).join('\n')
			const encoder = new TextEncoder()

			vi.mocked(ZstdDecompressor.decompressFromUrl).mockImplementation(async function* () {
				yield encoder.encode(jsonlData)
			})

			const results: EtgHotelDump[] = []
			for await (const hotel of downloader.downloadHotels('ru')) {
				results.push(hotel)
			}

			// Verify endpoint and body with locale/language parameter
			expect(mockClient.request).toHaveBeenCalledWith('/api/b2b/v3/hotel/info/dump/', {
				body: {
					language: 'ru', // ETG API uses 'language' internally
					inventory: 'all',
				},
			})
		})

		it('accepts different locale values without validation', async () => {
			const mockResponse: EtgHttpResponse<EtgDumpUrlResponse> = {
				ok: true,
				status: 200,
				statusText: 'OK',
				data: { data: { url: 'https://dumps.etg.test/hotels_en.jsonl.zst' } },
				duration: 100,
			}
			mockClient.request.mockResolvedValueOnce(mockResponse)

			const encoder = new TextEncoder()
			vi.mocked(ZstdDecompressor.decompressFromUrl).mockImplementation(async function* () {
				yield encoder.encode('{"id":1,"name":"Hotel"}')
			})

			// Call with 'en' locale
			const results: EtgHotelDump[] = []
			for await (const hotel of downloader.downloadHotels('en')) {
				results.push(hotel)
			}

			expect(mockClient.request).toHaveBeenCalledWith('/api/b2b/v3/hotel/info/dump/', {
				body: {
					language: 'en',
					inventory: 'all',
				},
			})
		})

		it('does not validate locale internally - passes through any string', async () => {
			// DumpDownloader should NOT validate locales - that's caller's responsibility
			const mockResponse: EtgHttpResponse<EtgDumpUrlResponse> = {
				ok: true,
				status: 200,
				statusText: 'OK',
				data: { data: { url: 'https://dumps.etg.test/hotels.jsonl.zst' } },
				duration: 100,
			}
			mockClient.request.mockResolvedValueOnce(mockResponse)

			const encoder = new TextEncoder()
			vi.mocked(ZstdDecompressor.decompressFromUrl).mockImplementation(async function* () {
				yield encoder.encode('{"id":1,"name":"Hotel"}')
			})

			// Pass an arbitrary locale - DumpDownloader should not reject it
			const results: EtgHotelDump[] = []
			for await (const hotel of downloader.downloadHotels('fr')) {
				results.push(hotel)
			}

			// Verify it was passed through to the API
			expect(mockClient.request).toHaveBeenCalledWith('/api/b2b/v3/hotel/info/dump/', {
				body: {
					language: 'fr',
					inventory: 'all',
				},
			})
		})

		it('throws error on HTTP 500 response', async () => {
			const mockResponse: EtgHttpResponse<EtgDumpUrlResponse> = {
				ok: false,
				status: 500,
				statusText: 'Internal Server Error',
				data: {} as EtgDumpUrlResponse,
				duration: 100,
			}
			mockClient.request.mockResolvedValueOnce(mockResponse)

			const iterator = downloader.downloadHotels('ru')
			await expect(iterator.next()).rejects.toThrow(
				'Failed to get hotels dump URL: 500 Internal Server Error',
			)
		})

		it('throws error on HTTP 404 response', async () => {
			const mockResponse: EtgHttpResponse<EtgDumpUrlResponse> = {
				ok: false,
				status: 404,
				statusText: 'Not Found',
				data: {} as EtgDumpUrlResponse,
				duration: 50,
			}
			mockClient.request.mockResolvedValueOnce(mockResponse)

			const iterator = downloader.downloadHotels('en')
			await expect(iterator.next()).rejects.toThrow(
				'Failed to get hotels dump URL: 404 Not Found',
			)
		})

		it('parses hotel dump with full hotel data', async () => {
			const mockResponse: EtgHttpResponse<EtgDumpUrlResponse> = {
				ok: true,
				status: 200,
				statusText: 'OK',
				data: { data: { url: 'https://dumps.etg.test/hotels.jsonl.zst' } },
				duration: 100,
			}
			mockClient.request.mockResolvedValueOnce(mockResponse)

			const mockHotels: EtgHotelDump[] = [
				{
					id: '12345',
					hid: 12345,
					name: 'Grand Hotel Moscow',
					address: 'Red Square 1',
					latitude: 55.7558,
					longitude: 37.6173,
					region: { id: 1, type: 'city', name: 'Moscow', country_code: 'RU' },
					kind: 'hotel',
					star_rating: 5,
					check_in_time: '14:00:00',
					check_out_time: '12:00:00',
					amenity_groups: [
						{ group_name: 'General', amenities: ['WiFi', 'Parking'] },
					],
					is_closed: false,
				},
				{
					id: '67890',
					hid: 67890,
					name: 'Budget Inn',
					latitude: 55.751,
					longitude: 37.61,
					region: { id: 1, type: 'city', name: 'Moscow', country_code: 'RU' },
					kind: 'hostel',
					star_rating: 2,
					check_in_time: '14:00:00',
					check_out_time: '12:00:00',
					is_closed: false,
				},
			]
			const jsonlData = mockHotels.map((h) => JSON.stringify(h)).join('\n')
			const encoder = new TextEncoder()

			vi.mocked(ZstdDecompressor.decompressFromUrl).mockImplementation(async function* () {
				yield encoder.encode(jsonlData)
			})

			const results: EtgHotelDump[] = []
			for await (const hotel of downloader.downloadHotels('ru')) {
				results.push(hotel)
			}

			expect(results).toHaveLength(2)
			expect(results[0]).toMatchObject({
				id: '12345',
				hid: 12345,
				name: 'Grand Hotel Moscow',
				star_rating: 5,
			})
			expect(results[1]).toMatchObject({
				id: '67890',
				hid: 67890,
				name: 'Budget Inn',
				kind: 'hostel',
			})
		})
	})

	describe('downloadIncremental(locale)', () => {
		it('requests incremental dump from correct endpoint', async () => {
			const mockResponse: EtgHttpResponse<EtgDumpUrlResponse> = {
				ok: true,
				status: 200,
				statusText: 'OK',
				data: { data: { url: 'https://dumps.etg.test/incremental_ru.jsonl.zst' } },
				duration: 100,
			}
			mockClient.request.mockResolvedValueOnce(mockResponse)

			const encoder = new TextEncoder()
			vi.mocked(ZstdDecompressor.decompressFromUrl).mockImplementation(async function* () {
				yield encoder.encode('{"id":1,"name":"Updated Hotel"}')
			})

			const results: EtgHotelDump[] = []
			for await (const hotel of downloader.downloadIncremental('ru')) {
				results.push(hotel)
			}

			expect(mockClient.request).toHaveBeenCalledWith(
				'/api/b2b/v3/hotel/info/incremental_dump/',
				{
					body: {
						language: 'ru',
						inventory: 'all',
					},
				},
			)
		})

		it('throws error on API failure', async () => {
			const mockResponse: EtgHttpResponse<EtgDumpUrlResponse> = {
				ok: false,
				status: 503,
				statusText: 'Service Unavailable',
				data: {} as EtgDumpUrlResponse,
				duration: 100,
			}
			mockClient.request.mockResolvedValueOnce(mockResponse)

			const iterator = downloader.downloadIncremental('en')
			await expect(iterator.next()).rejects.toThrow(
				'Failed to get incremental dump URL: 503 Service Unavailable',
			)
		})
	})

	describe('Network Error Handling', () => {
		it('propagates network errors from HTTP client', async () => {
			const networkError = new Error('Network timeout')
			networkError.name = 'AbortError'
			mockClient.request.mockRejectedValueOnce(networkError)

			const iterator = downloader.downloadRegions()
			await expect(iterator.next()).rejects.toThrow('Network timeout')
		})

		it('propagates DNS resolution errors', async () => {
			const dnsError = new Error('getaddrinfo ENOTFOUND api.test.com')
			mockClient.request.mockRejectedValueOnce(dnsError)

			const iterator = downloader.downloadHotels('ru')
			await expect(iterator.next()).rejects.toThrow('getaddrinfo ENOTFOUND')
		})

		it('propagates connection refused errors', async () => {
			const connError = new Error('connect ECONNREFUSED')
			mockClient.request.mockRejectedValueOnce(connError)

			const iterator = downloader.downloadIncremental('en')
			await expect(iterator.next()).rejects.toThrow('connect ECONNREFUSED')
		})
	})

	describe('Decompression Error Handling', () => {
		it('propagates decompression errors from ZstdDecompressor', async () => {
			const mockResponse: EtgHttpResponse<EtgDumpUrlResponse> = {
				ok: true,
				status: 200,
				statusText: 'OK',
				data: { data: { url: 'https://dumps.etg.test/regions.jsonl.zst' } },
				duration: 100,
			}
			mockClient.request.mockResolvedValueOnce(mockResponse)

			vi.mocked(ZstdDecompressor.decompressFromUrl).mockImplementation(async function* () {
				throw new Error('Failed to download: 500 Internal Server Error')
			})

			const iterator = downloader.downloadRegions()
			await expect(iterator.next()).rejects.toThrow('Failed to download: 500 Internal Server Error')
		})
	})

	describe('Dump Types Handling', () => {
		it('handles regions dump type', async () => {
			const mockResponse: EtgHttpResponse<EtgDumpUrlResponse> = {
				ok: true,
				status: 200,
				statusText: 'OK',
				data: { data: { url: 'https://dumps.etg.test/regions.jsonl.zst' } },
				duration: 100,
			}
			mockClient.request.mockResolvedValueOnce(mockResponse)

			const mockRegion: EtgRegionDump = {
				id: 1,
				name: 'Test Region',
				type: 'region',
				country_name: 'Test Country',
				country_code: 'TC',
				iata: 'TST',
			}

			const encoder = new TextEncoder()
			vi.mocked(ZstdDecompressor.decompressFromUrl).mockImplementation(async function* () {
				yield encoder.encode(JSON.stringify(mockRegion))
			})

			const results: EtgRegionDump[] = []
			for await (const region of downloader.downloadRegions()) {
				results.push(region)
			}

			expect(results[0]).toMatchObject({ id: 1, type: 'region', iata: 'TST' })
		})

		it('handles hotels dump type', async () => {
			const mockResponse: EtgHttpResponse<EtgDumpUrlResponse> = {
				ok: true,
				status: 200,
				statusText: 'OK',
				data: { data: { url: 'https://dumps.etg.test/hotels.jsonl.zst' } },
				duration: 100,
			}
			mockClient.request.mockResolvedValueOnce(mockResponse)

			const mockHotel: EtgHotelDump = {
				id: '12345',
				hid: 12345,
				name: 'Test Hotel',
				kind: 'hotel',
				star_rating: 4,
				latitude: 55.75,
				longitude: 37.62,
				region: { id: 1, type: 'city', name: 'Moscow', country_code: 'RU' },
				check_in_time: '14:00:00',
				check_out_time: '12:00:00',
			}

			const encoder = new TextEncoder()
			vi.mocked(ZstdDecompressor.decompressFromUrl).mockImplementation(async function* () {
				yield encoder.encode(JSON.stringify(mockHotel))
			})

			const results: EtgHotelDump[] = []
			for await (const hotel of downloader.downloadHotels('ru')) {
				results.push(hotel)
			}

			expect(results[0]).toMatchObject({
				id: '12345',
				hid: 12345,
				kind: 'hotel',
				star_rating: 4,
			})
		})
	})

	describe('URL Construction', () => {
		it('uses dump URL from API response for regions', async () => {
			const expectedDumpUrl = 'https://storage.etg.test/dumps/regions_v3_20240115.jsonl.zst'
			const mockResponse: EtgHttpResponse<EtgDumpUrlResponse> = {
				ok: true,
				status: 200,
				statusText: 'OK',
				data: { data: { url: expectedDumpUrl } },
				duration: 100,
			}
			mockClient.request.mockResolvedValueOnce(mockResponse)

			const encoder = new TextEncoder()
			vi.mocked(ZstdDecompressor.decompressFromUrl).mockImplementation(async function* () {
				yield encoder.encode('{"id":1,"name":"Region","type":"city"}')
			})

			for await (const _ of downloader.downloadRegions()) {
				// consume the generator
			}

			// Verify the dump URL from response was passed to decompressor
			expect(ZstdDecompressor.decompressFromUrl).toHaveBeenCalledWith(expectedDumpUrl)
		})

		it('uses dump URL from API response for hotels', async () => {
			const expectedDumpUrl = 'https://storage.etg.test/dumps/hotels_ru_v3.jsonl.zst'
			const mockResponse: EtgHttpResponse<EtgDumpUrlResponse> = {
				ok: true,
				status: 200,
				statusText: 'OK',
				data: { data: { url: expectedDumpUrl } },
				duration: 100,
			}
			mockClient.request.mockResolvedValueOnce(mockResponse)

			const encoder = new TextEncoder()
			vi.mocked(ZstdDecompressor.decompressFromUrl).mockImplementation(async function* () {
				yield encoder.encode('{"id":1,"name":"Hotel"}')
			})

			for await (const _ of downloader.downloadHotels('ru')) {
				// consume the generator
			}

			expect(ZstdDecompressor.decompressFromUrl).toHaveBeenCalledWith(expectedDumpUrl)
		})
	})

	describe('Async Iterable Return Type', () => {
		it('downloadRegions returns AsyncGenerator', async () => {
			const mockResponse: EtgHttpResponse<EtgDumpUrlResponse> = {
				ok: true,
				status: 200,
				statusText: 'OK',
				data: { data: { url: 'https://dumps.etg.test/regions.jsonl.zst' } },
				duration: 100,
			}
			mockClient.request.mockResolvedValueOnce(mockResponse)

			const encoder = new TextEncoder()
			vi.mocked(ZstdDecompressor.decompressFromUrl).mockImplementation(async function* () {
				yield encoder.encode('{"id":1,"name":"R1","type":"city"}\n{"id":2,"name":"R2","type":"country"}')
			})

			const generator = downloader.downloadRegions()

			// Verify it's an async generator
			expect(typeof generator[Symbol.asyncIterator]).toBe('function')

			// Can iterate with for-await-of
			const items: EtgRegionDump[] = []
			for await (const item of generator) {
				items.push(item)
			}
			expect(items).toHaveLength(2)
		})

		it('downloadHotels returns AsyncGenerator', async () => {
			const mockResponse: EtgHttpResponse<EtgDumpUrlResponse> = {
				ok: true,
				status: 200,
				statusText: 'OK',
				data: { data: { url: 'https://dumps.etg.test/hotels.jsonl.zst' } },
				duration: 100,
			}
			mockClient.request.mockResolvedValueOnce(mockResponse)

			const encoder = new TextEncoder()
			vi.mocked(ZstdDecompressor.decompressFromUrl).mockImplementation(async function* () {
				yield encoder.encode('{"id":"1","hid":1,"name":"H1"}\n{"id":"2","hid":2,"name":"H2"}')
			})

			const generator = downloader.downloadHotels('en')

			// Verify it's an async generator
			expect(typeof generator[Symbol.asyncIterator]).toBe('function')

			// Can use manual iteration
			const result1 = await generator.next()
			expect(result1.done).toBe(false)
			expect(result1.value).toMatchObject({ id: '1', hid: 1, name: 'H1' })

			const result2 = await generator.next()
			expect(result2.done).toBe(false)
			expect(result2.value).toMatchObject({ id: '2', hid: 2, name: 'H2' })

			const result3 = await generator.next()
			expect(result3.done).toBe(true)
		})

		it('downloadIncremental returns AsyncGenerator', async () => {
			const mockResponse: EtgHttpResponse<EtgDumpUrlResponse> = {
				ok: true,
				status: 200,
				statusText: 'OK',
				data: { data: { url: 'https://dumps.etg.test/incremental.jsonl.zst' } },
				duration: 100,
			}
			mockClient.request.mockResolvedValueOnce(mockResponse)

			const encoder = new TextEncoder()
			vi.mocked(ZstdDecompressor.decompressFromUrl).mockImplementation(async function* () {
				yield encoder.encode('{"id":1,"name":"Updated Hotel"}')
			})

			const generator = downloader.downloadIncremental('ru')

			expect(typeof generator[Symbol.asyncIterator]).toBe('function')
		})
	})
})
