// cms/src/integrations/etg/utils/dump-downloader.ts

import { EtgHttpClient } from '../core/http-client'
import { ZstdDecompressor } from './zstd-decompressor'
import { JsonlParser } from './jsonl-parser'
import type { EtgRegionDump, EtgHotelDump, EtgHotelUpdate, EtgDumpUrlResponse } from '../types'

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
	async *downloadRegions(): AsyncGenerator<EtgRegionDump> {
		// Get download URL - this endpoint uses GET method
		// However our client is POST-only, so we use empty body
		const response = await this.client.request<EtgDumpUrlResponse>(
			'/api/b2b/v3/hotel/region/dump/',
			{ body: {} },
		)

		if (!response.ok) {
			throw new Error(`Failed to get regions dump URL: ${response.status} ${response.statusText}`)
		}

		const url = response.data.data.url
		console.log(`[DumpDownloader] Downloading regions dump from ${url}`)
		console.log(`[DumpDownloader] Last update: ${response.data.data.last_update || 'unknown'}`)

		// Download, decompress, parse
		for await (const chunk of ZstdDecompressor.decompressFromUrl(url)) {
			for await (const region of JsonlParser.parse<EtgRegionDump>(chunk)) {
				yield region
			}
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

		for await (const chunk of ZstdDecompressor.decompressFromUrl(url)) {
			for await (const hotel of JsonlParser.parse<EtgHotelDump>(chunk)) {
				yield hotel
			}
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

		for await (const chunk of ZstdDecompressor.decompressFromUrl(url)) {
			for await (const hotel of JsonlParser.parse<EtgHotelUpdate>(chunk)) {
				yield hotel
			}
		}
	}
}
