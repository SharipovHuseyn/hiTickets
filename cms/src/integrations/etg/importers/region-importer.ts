import type { CmsLocale } from '@/lib/i18n/cms-locales'
import type { Payload } from 'payload'
import type { EtgRegionDump } from '../types'

interface BulkWriteOperation {
	updateOne: {
		filter: Record<string, unknown>
		update: {
			$set: Record<string, unknown>
			$setOnInsert?: Record<string, unknown>
		}
		upsert: boolean
	}
}

export interface RegionImportStats {
	inserted: number
	updated: number
	errors: number
	total: number
	startTime: number
}

export interface RegionImportOptions {
	batchSize?: number
	progressInterval?: number
	onProgress?: (stats: RegionImportStats) => void
	locale?: CmsLocale
}

function getLocalizedValue(
	value: EtgRegionDump['name'] | EtgRegionDump['country_name'],
	locale?: CmsLocale,
): string | null {
	if (typeof value === 'string') {
		return value
	}

	if (!value || typeof value !== 'object') {
		return null
	}

	if (locale && value[locale]) {
		return value[locale]
	}

	return value.ru || value.en || Object.values(value).find(Boolean) || null
}

function buildLocalizedSetDocument(
	field: 'name' | 'countryName',
	value: EtgRegionDump['name'] | EtgRegionDump['country_name'],
	locale?: CmsLocale,
): Record<string, unknown> {
	if (typeof value === 'string') {
		return locale ? { [`${field}.${locale}`]: value } : {}
	}

	if (!value || typeof value !== 'object') {
		return {}
	}

	return Object.fromEntries(
		Object.entries(value).map(([key, localizedValue]) => [`${field}.${key}`, localizedValue]),
	)
}

function getDisplayName(region: EtgRegionDump, locale?: CmsLocale): string {
	return getLocalizedValue(region.name, locale) || `ETG region ${region.id}`
}

export class RegionDumpImporter {
	private readonly batchSize: number
	private readonly progressInterval: number
	private readonly onProgress?: (stats: RegionImportStats) => void
	private readonly locale?: CmsLocale

	constructor(
		private readonly payload: Payload,
		options: RegionImportOptions = {},
	) {
		this.batchSize = options.batchSize ?? 500
		this.progressInterval = options.progressInterval ?? 10000
		this.onProgress = options.onProgress
		this.locale = options.locale
	}

	async importBatch(regions: EtgRegionDump[]): Promise<{ inserted: number; updated: number }> {
		if (regions.length === 0) {
			return { inserted: 0, updated: 0 }
		}

		const db = (this.payload.db as any).collections['etg-regions']
		const importedAt = new Date().toISOString()
		const operations: BulkWriteOperation[] = regions.map((region) => ({
			updateOne: {
				filter: { etgRegionId: region.id },
				update: {
					$set: {
						etgRegionId: region.id,
						type: region.type ?? null,
						countryCode: region.country_code ?? null,
						iata: region.iata ?? null,
						latitude: region.center?.latitude ?? null,
						longitude: region.center?.longitude ?? null,
						hotelCount: Array.isArray(region.hids) ? region.hids.length : 0,
						hids: region.hids ?? [],
						hotelSlugs: region.hotels ?? [],
						raw: region,
						lastImportedAt: importedAt,
						...(this.locale === 'ru' || !this.locale
							? { displayName: getDisplayName(region, this.locale) }
							: {}),
						...buildLocalizedSetDocument('name', region.name, this.locale),
						...buildLocalizedSetDocument('countryName', region.country_name, this.locale),
					},
					$setOnInsert: {
						displayName: getDisplayName(region, this.locale),
					},
				},
				upsert: true,
			},
		}))

		const result = await db.bulkWrite(operations, { ordered: false })
		return {
			inserted: result.upsertedCount ?? 0,
			updated: result.modifiedCount ?? 0,
		}
	}

	async importAll(regions: AsyncIterable<EtgRegionDump>): Promise<RegionImportStats> {
		const stats: RegionImportStats = {
			inserted: 0,
			updated: 0,
			errors: 0,
			total: 0,
			startTime: Date.now(),
		}

		let batch: EtgRegionDump[] = []
		let lastProgressReport = 0
		this.payload.logger.info('📦 Processing ETG regions...')

		for await (const region of regions) {
			batch.push(region)
			if (batch.length >= this.batchSize) {
				await this.processBatch(batch, stats)
				batch = []
				if (stats.total - lastProgressReport >= this.progressInterval) {
					this.reportProgress(stats)
					lastProgressReport = stats.total
				}
			}
		}

		if (batch.length > 0) {
			await this.processBatch(batch, stats)
		}

		this.reportFinalSummary(stats)
		return stats
	}

	private async processBatch(batch: EtgRegionDump[], stats: RegionImportStats): Promise<void> {
		try {
			const result = await this.importBatch(batch)
			stats.inserted += result.inserted
			stats.updated += result.updated
			stats.total += batch.length
		} catch (error) {
			console.error(`[RegionDumpImporter] Batch error (${batch.length} regions):`, error)
			stats.errors += batch.length
			stats.total += batch.length
		}

		if (this.onProgress) {
			this.onProgress({ ...stats })
		}
	}

	private reportProgress(stats: RegionImportStats): void {
		this.payload.logger.info(
			`   ${stats.total.toLocaleString()} processed (inserted: ${stats.inserted.toLocaleString()}, updated: ${stats.updated.toLocaleString()})`,
		)
	}

	private reportFinalSummary(stats: RegionImportStats): void {
		const elapsed = (Date.now() - stats.startTime) / 1000
		const timeStr = elapsed < 60 ? `${elapsed.toFixed(1)}s` : `${(elapsed / 60).toFixed(1)}m`
		this.payload.logger.info(
			`✅ ETG regions import complete: ${stats.total.toLocaleString()} records (inserted: ${stats.inserted.toLocaleString()}, updated: ${stats.updated.toLocaleString()}, errors: ${stats.errors.toLocaleString()})`,
		)
		this.payload.logger.info(`⏱️  Time: ${timeStr}`)
	}
}
