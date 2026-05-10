// cms/src/integrations/etg/utils/dump-downloader.ts

import { createGunzip } from 'zlib'
import { Readable } from 'stream'
import { EtgHttpClient } from '../core/http-client'
import { ZstdDecompressor } from './zstd-decompressor'
import { JsonlParser } from './jsonl-parser'
import type {
	EtgRegionDump,
	EtgHotelDump,
	EtgHotelUpdate,
	EtgDumpUrlResponse,
	EtgReviewDump,
} from '../types'
import type { EtgPoiDump } from '../types/poi'

/**
 * High-level class for downloading and parsing ETG dumps.
 * Combines HTTP client, Zstd decompression, and JSONL parsing.
 *
 * ETG dump endpoints:
 * - /api/b2b/v3/hotel/region/dump/ (GET) - Region dump URL
 * - /api/b2b/v3/hotel/info/dump/ (POST with JSON body) - Hotel dump URL
 * - /api/b2b/v3/hotel/info/incremental_dump/ (POST with JSON body) - Previous-day changes
 */
export class DumpDownloader {
	constructor(private client: EtgHttpClient) {}

	/**
	 * Download and parse regions dump.
	 * Regions include cities, countries, and geographic areas.
	 *
	 * @yields Parsed region objects
	 */
	async *downloadRegions(locale?: string): AsyncGenerator<EtgRegionDump> {
		// Get download URL - this endpoint uses GET method
		// However our client is POST-only, so we use empty body
		const response = await this.client.request<EtgDumpUrlResponse>(
			'/api/b2b/v3/hotel/region/dump/',
			{ body: locale ? { language: locale } : {} },
		)

		if (!response.ok) {
			throw new Error(`Failed to get regions dump URL: ${response.status} ${response.statusText}`)
		}

		const url = response.data.data.url
		const localeLabel = locale ? ` (${locale})` : ''
		console.log(`[DumpDownloader] Downloading regions dump${localeLabel} from ${url}`)
		console.log(`[DumpDownloader] Last update: ${response.data.data.last_update || 'unknown'}`)

		// Download, decompress, parse - use parseStream to handle chunks properly
		const chunks = ZstdDecompressor.decompressFromUrl(url)
		for await (const region of JsonlParser.parseStream<EtgRegionDump>(chunks)) {
			yield region
		}
	}

	/**
	 * Download and parse full hotels dump.
	 * Contains all static hotel information.
	 *
	 * Note: Full dump is ~2GB compressed, ~20GB decompressed (~2M hotels).
	 * Use with caution regarding memory constraints.
	 *
	 * @param locale - Locale string (e.g., 'ru', 'en'). Caller validates against Payload localization config.
	 * @yields Parsed hotel objects
	 */
	async *downloadHotels(locale: string): AsyncGenerator<EtgHotelDump> {
		// Get download URL - POST with JSON body per ETG docs
		const response = await this.client.request<EtgDumpUrlResponse>(
			'/api/b2b/v3/hotel/info/dump/',
			{
				body: {
					language: locale, // ETG API uses "language" internally
					inventory: 'all',
				},
			},
		)

		if (!response.ok) {
			throw new Error(`Failed to get hotels dump URL: ${response.status} ${response.statusText}`)
		}

		const url = response.data.data.url
		console.log(`[DumpDownloader] Downloading hotels dump (${locale}) from ${url}`)
		console.log(`[DumpDownloader] Last update: ${response.data.data.last_update || 'unknown'}`)

		// Use parseStream to handle chunks properly
		const chunks = ZstdDecompressor.decompressFromUrl(url)
		for await (const hotel of JsonlParser.parseStream<EtgHotelDump>(chunks)) {
			yield hotel
		}
	}

	/**
	 * Download and parse incremental dump.
	 * Contains previous-day changes (new, updated, closed hotels).
	 *
	 * This is significantly smaller than full dump and suitable
	 * for daily synchronization.
	 *
	 * @param locale - Locale string (e.g., 'ru', 'en'). Caller validates against Payload localization config.
	 * @yields Parsed hotel update objects
	 */
	async *downloadIncremental(locale: string): AsyncGenerator<EtgHotelUpdate> {
		const response = await this.client.request<EtgDumpUrlResponse>(
			'/api/b2b/v3/hotel/info/incremental_dump/',
			{
				body: {
					language: locale, // ETG API uses "language" internally
					inventory: 'all',
				},
			},
		)

		if (!response.ok) {
			throw new Error(
				`Failed to get incremental dump URL: ${response.status} ${response.statusText}`,
			)
		}

		const url = response.data.data.url
		console.log(`[DumpDownloader] Downloading incremental dump (${locale}) from ${url}`)

		// Use parseStream to handle chunks properly
		const chunks = ZstdDecompressor.decompressFromUrl(url)
		for await (const hotel of JsonlParser.parseStream<EtgHotelUpdate>(chunks)) {
			yield hotel
		}
	}

	/**
	 * Download and parse POI (Points of Interest) dump.
	 * Contains POIs near each hotel (landmarks, transport, shopping, etc.).
	 *
	 * @param locale - Locale string (e.g., 'ru', 'en'). Affects poi_name field.
	 * @yields Parsed POI objects per hotel
	 */
	async *downloadPoi(locale: string): AsyncGenerator<EtgPoiDump> {
		const response = await this.client.request<EtgDumpUrlResponse>(
			'/api/b2b/v3/hotel/poi/dump/',
			{
				body: {
					language: locale,
				},
			},
		)

		if (!response.ok) {
			throw new Error(`Failed to get POI dump URL: ${response.status} ${response.statusText}`)
		}

		const url = response.data.data.url
		console.log(`[DumpDownloader] Downloading POI dump (${locale}) from ${url}`)
		console.log(`[DumpDownloader] Last update: ${response.data.data.last_update || 'unknown'}`)

		// Use parseStream to handle chunks properly
		const chunks = ZstdDecompressor.decompressFromUrl(url)
		for await (const poi of JsonlParser.parseStream<EtgPoiDump>(chunks)) {
			yield poi
		}
	}

	/**
	 * Download and parse reviews dump.
	 * Reviews dump format: gzip-compressed JSON object { "hotel_id": { hid, rating, reviews: [...] }, ... }
	 *
	 * IMPORTANT: TripAdvisor reviews must be filtered out per ETG compliance.
	 * Filtering should be done in the transformer, not here.
	 *
	 * @param locale - Locale string (e.g., 'ru', 'en').
	 * @yields Parsed review dump records (one per hotel)
	 */
	async *downloadReviews(locale: string): AsyncGenerator<EtgReviewDump> {
		const response = await this.client.request<EtgDumpUrlResponse>(
			'/api/b2b/v3/hotel/reviews/dump/',
			{
				body: {
					language: locale,
				},
			},
		)

		if (!response.ok) {
			throw new Error(`Failed to get reviews dump URL: ${response.status} ${response.statusText}`)
		}

		const url = response.data.data.url
		console.log(`[DumpDownloader] Downloading reviews dump (${locale}) from ${url.substring(0, 80)}...`)
		console.log(`[DumpDownloader] Last update: ${response.data.data.last_update || 'unknown'}`)

		// Reviews dump is gzip-compressed JSON object (not JSONL)
		// Format: { "hotel_slug": { hid, rating, reviews: [...] }, ... }
		// Use stream-json withParserAsStream to stream key-value pairs without loading entire file
		const { createRequire } = await import('module')
		const require = createRequire(import.meta.url)
		const { withParserAsStream } = require('stream-json/streamers/stream-object.js')

		const httpResponse = await fetch(url)
		if (!httpResponse.ok) {
			throw new Error(`Failed to download reviews dump: ${httpResponse.status} ${httpResponse.statusText}`)
		}
		if (!httpResponse.body) {
			throw new Error('No response body for reviews dump')
		}

		const nodeStream = Readable.fromWeb(httpResponse.body as Parameters<typeof Readable.fromWeb>[0])
		const gunzip = createGunzip()
		const streamer = withParserAsStream()

		nodeStream.pipe(gunzip).pipe(streamer)

		for await (const { value } of streamer as AsyncIterable<{ key: string; value: unknown }>) {
			yield value as EtgReviewDump
		}
	}
}
