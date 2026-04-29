import 'dotenv/config'
import * as fzstd from 'fzstd'
import { getPayload } from 'payload'
import config from '../../../payload.config'
import { getEtgConfig } from '../config'
import { resolveLocale } from '@/lib/i18n/cms-locales'
import type { CmsLocale } from '@/lib/i18n/cms-locales'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface EtgIncrementalRecord {
  id: number
  name: string
  star_rating?: number
  region_id: number
  country_code: string
  latitude?: number
  longitude?: number
  images?: Array<{ url: string; tmpl: string }>
  amenity_groups?: Array<{ name: string; amenities: string[] }>
  description_struct?: Array<{ title: string; paragraphs: string[] }>
  is_deleted?: boolean
}

export interface ParsedIncrementalRecord {
  record: EtgIncrementalRecord
  isDeleted: boolean
}

type HotelBulkWriteOperation = {
  updateOne: {
    filter: { etgHotelId: number }
    update: { $set: Record<string, unknown> }
    upsert: boolean
  }
}

// ---------------------------------------------------------------------------
// Pure functions (exported for unit testing)
// ---------------------------------------------------------------------------

/**
 * Resolves the target date for an incremental dump.
 * If a date string is provided: validates it is a real date, returns as-is.
 * If undefined: returns yesterday in YYYY-MM-DD format.
 * Throws Error('Invalid date: ...') for unparseable strings.
 */
export function resolveTargetDate(dateArg: string | undefined): string {
  if (dateArg === undefined) {
    const yesterday = new Date(Date.now() - 86_400_000)
    return yesterday.toISOString().slice(0, 10)
  }
  const d = new Date(dateArg)
  if (isNaN(d.getTime())) {
    throw new Error(`Invalid date: ${dateArg}`)
  }
  return dateArg
}

/**
 * Parses a raw incremental dump record, extracting the deletion flag.
 */
export function parseIncrementalRecord(raw: EtgIncrementalRecord): ParsedIncrementalRecord {
  return {
    record: raw,
    isDeleted: raw.is_deleted === true,
  }
}

/**
 * Builds a hotel document $set object for an active hotel.
 * Writes locale-specific keys for localized fields (dot-notation).
 * This is a local copy of buildHotelDocument — scripts are intentionally independent.
 */
function buildHotelDocumentIncremental(
  record: EtgIncrementalRecord,
  language: CmsLocale,
): Record<string, unknown> {
  return {
    etgHotelId: record.id,
    [`name.${language}`]: record.name ?? null,
    starRating: record.star_rating ?? null,
    regionId: record.region_id ?? null,
    countryCode: record.country_code ?? null,
    'coordinates.lat': record.latitude ?? null,
    'coordinates.lng': record.longitude ?? null,
    photos: record.images ?? [],
    [`amenities.${language}`]: record.amenity_groups ?? [],
    [`description.${language}`]: record.description_struct ?? [],
    isClosed: false,
  }
}

/**
 * Converts an array of parsed incremental records to bulkWrite operations.
 * - Active records: updateOne with full $set + upsert:true
 * - Deleted records: updateOne with { $set: { isClosed: true } } + upsert:false
 */
export function buildIncrementalOps(
  records: ParsedIncrementalRecord[],
  language: CmsLocale,
): HotelBulkWriteOperation[] {
  return records.map(({ record, isDeleted }) => {
    if (isDeleted) {
      return {
        updateOne: {
          filter: { etgHotelId: record.id },
          update: { $set: { isClosed: true } },
          upsert: false,
        },
      }
    }
    return {
      updateOne: {
        filter: { etgHotelId: record.id },
        update: { $set: buildHotelDocumentIncremental(record, language) },
        upsert: true,
      },
    }
  })
}

// ---------------------------------------------------------------------------
// Internal batch flush
// ---------------------------------------------------------------------------

async function flushIncrementalBatch(
  records: EtgIncrementalRecord[],
  db: {
    bulkWrite: (
      ops: HotelBulkWriteOperation[],
      opts: { ordered: boolean },
    ) => Promise<{ upsertedCount: number; modifiedCount: number }>
  },
  language: CmsLocale,
): Promise<{ added: number; updated: number; closed: number; errors: number }> {
  const parsed = records.map(parseIncrementalRecord)
  const ops = buildIncrementalOps(parsed, language)
  const closedCount = parsed.filter(p => p.isDeleted).length
  try {
    const result = await db.bulkWrite(ops, { ordered: false })
    return {
      added: result.upsertedCount ?? 0,
      updated: result.modifiedCount ?? 0,
      closed: closedCount,
      errors: 0,
    }
  } catch (err: unknown) {
    console.error('[import-hotels-incremental] Batch bulkWrite error:', err)
    return { added: 0, updated: 0, closed: 0, errors: records.length }
  }
}

// ---------------------------------------------------------------------------
// Arg parsing (top-level, before async function)
// ---------------------------------------------------------------------------

const dateArgRaw =
  process.argv.find(a => a.startsWith('--date='))?.split('=')[1] ??
  (() => {
    const idx = process.argv.indexOf('--date')
    return idx >= 0 ? process.argv[idx + 1] : undefined
  })()

const langArg =
  process.argv.find(a => a.startsWith('--language='))?.split('=')[1] ??
  (() => {
    const idx = process.argv.indexOf('--language')
    return idx >= 0 ? process.argv[idx + 1] : undefined
  })()

const BATCH_SIZE = 500

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

async function importHotelsIncremental(): Promise<void> {
  const etgConfig = getEtgConfig()

  // Resolve target date
  let targetDate: string
  try {
    targetDate = resolveTargetDate(dateArgRaw)
  } catch (err: unknown) {
    console.error(
      '[import-hotels-incremental]',
      err instanceof Error ? err.message : String(err),
    )
    process.exit(1)
  }

  const payload = await getPayload({ config })
  const localeResolution = resolveLocale(langArg, payload.config)

  if (localeResolution.invalidLocale) {
    console.error(
      `[import-hotels-incremental] Invalid --language "${localeResolution.invalidLocale}". Supported CMS locales: ${localeResolution.validLocales.join(', ')}`,
    )
    process.exit(1)
  }

  const language = localeResolution.locale

  console.log(
    `[import-hotels-incremental] Starting incremental import for date: ${targetDate} (language: ${language})...`,
  )

  // Build auth header
  const credentials = `${etgConfig.keyId}:${etgConfig.apiKey}`
  const authHeader = `Basic ${Buffer.from(credentials).toString('base64')}`

  console.log('[import-hotels-incremental] Downloading incremental dump...')
  const response = await fetch(`${etgConfig.baseUrl}/api/b2b/v3/hotel/info/dump/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: authHeader },
    body: JSON.stringify({ language, date: targetDate }),
    signal: AbortSignal.timeout(1_800_000),
  })

  if (!response.ok) {
    throw new Error(
      `[import-hotels-incremental] Dump download failed: ${response.status} ${response.statusText}`,
    )
  }
  console.log(
    `[import-hotels-incremental] Content-Type: ${response.headers.get('content-type') ?? 'unknown'}`,
  )
  console.log('[import-hotels-incremental] Streaming and decompressing...')

  // Streaming pipeline
  const db = (payload.db as any).collections['hotels']
  let batch: EtgIncrementalRecord[] = []
  let leftover = ''
  let totalProcessed = 0
  let totalAdded = 0
  let totalUpdated = 0
  let totalClosed = 0
  let totalErrors = 0
  const flushPromises: Promise<void>[] = []
  const decoder = new TextDecoder()

  const stream = new fzstd.Decompress((chunk, isLast) => {
    const chunkText = decoder.decode(chunk)
    const text = leftover + chunkText
    const parts = text.split('\n')
    leftover = (isLast ?? false) ? '' : (parts.pop() ?? '')

    const records: EtgIncrementalRecord[] = []
    for (const line of parts) {
      if (!line.trim()) continue
      try {
        records.push(JSON.parse(line) as EtgIncrementalRecord)
      } catch {
        console.error('[import-hotels-incremental] JSON parse error:', line.slice(0, 100))
      }
    }

    for (const record of records) {
      batch.push(record)
      if (batch.length >= BATCH_SIZE) {
        const currentBatch = batch
        batch = []
        flushPromises.push(
          flushIncrementalBatch(currentBatch, db, language).then(r => {
            totalProcessed += currentBatch.length
            totalAdded += r.added
            totalUpdated += r.updated
            totalClosed += r.closed
            totalErrors += r.errors
            console.log(
              `[import-hotels-incremental] Processed ${totalProcessed} (added: ${totalAdded}, updated: ${totalUpdated}, closed: ${totalClosed}, errors: ${totalErrors})`,
            )
          }),
        )
      }
    }

    if ((isLast ?? false) && batch.length > 0) {
      const currentBatch = batch
      batch = []
      flushPromises.push(
        flushIncrementalBatch(currentBatch, db, language).then(r => {
          totalProcessed += currentBatch.length
          totalAdded += r.added
          totalUpdated += r.updated
          totalClosed += r.closed
          totalErrors += r.errors
        }),
      )
    }
  })

  const reader = response.body!.getReader()
  while (true) {
    const { done, value } = await reader.read()
    if (done) {
      stream.push(new Uint8Array(0), true)
      break
    }
    stream.push(value)
  }

  await Promise.all(flushPromises)

  console.log(
    `[import-hotels-incremental] ✅ Done. Total: ${totalProcessed}, Added: ${totalAdded}, Updated: ${totalUpdated}, Closed: ${totalClosed}, Errors: ${totalErrors}`,
  )
  process.exit(0)
}

// ---------------------------------------------------------------------------
// isMain guard — prevents process.exit during vitest import
// ---------------------------------------------------------------------------

const isMain =
  typeof process !== 'undefined' &&
  process.argv[1] != null &&
  import.meta.url === new URL(process.argv[1], 'file://').href

if (isMain) {
  importHotelsIncremental().catch((err: unknown) => {
    console.error('[import-hotels-incremental] Fatal error:', err)
    process.exit(1)
  })
}
