import 'dotenv/config'
import * as fzstd from 'fzstd'
import { getPayload } from 'payload'
import type { AnyBulkWriteOperation } from 'mongodb'
import config from '../../../payload.config'
import { etgConfig } from '../config'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface EtgHotelRecord {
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
  is_closed?: boolean
}

// ---------------------------------------------------------------------------
// Pure functions (exported for unit testing)
// ---------------------------------------------------------------------------

/**
 * Splits a decoded text chunk into complete NDJSON records and a leftover fragment.
 * Prepends `leftover` from the previous chunk to handle chunk-boundary splits.
 * On isLast=true, the final fragment is treated as a complete line.
 */
export function parseNdjsonChunk(
  chunk: string,
  leftover: string,
  isLast: boolean,
): { records: EtgHotelRecord[]; leftover: string } {
  const text = leftover + chunk
  const parts = text.split('\n')
  const newLeftover = isLast ? '' : (parts.pop() ?? '')
  const records: EtgHotelRecord[] = []
  for (const line of parts) {
    if (!line.trim()) continue
    try {
      records.push(JSON.parse(line) as EtgHotelRecord)
    } catch {
      console.error('[import-hotels] JSON parse error:', line.slice(0, 100))
    }
  }
  return { records, leftover: newLeftover }
}

/**
 * Maps a single ETG hotel record to a MongoDB $set-compatible object.
 * Writes only to the locale-specific sub-key for localized fields (dot-notation).
 */
export function buildHotelDocument(
  record: EtgHotelRecord,
  language: 'ru' | 'en',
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
 * Converts a batch of ETG hotel records to AnyBulkWriteOperation[] for bulkWrite.
 * Each operation is updateOne with filter={etgHotelId: record.id}, upsert=true.
 */
export function buildBulkOperations(
  records: EtgHotelRecord[],
  language: 'ru' | 'en',
): AnyBulkWriteOperation[] {
  return records.map(record => ({
    updateOne: {
      filter: { etgHotelId: record.id },
      update: { $set: buildHotelDocument(record, language) },
      upsert: true,
    },
  }))
}

/**
 * Executes a bulkWrite batch against the hotels collection.
 * Uses ordered:false so partial failures do not abort the batch.
 * Returns counts; never throws — errors are caught, logged, and counted.
 */
export async function flushBatch(
  records: EtgHotelRecord[],
  db: {
    bulkWrite: (
      ops: AnyBulkWriteOperation[],
      opts: { ordered: boolean },
    ) => Promise<{ upsertedCount: number; modifiedCount: number }>
  },
  language: 'ru' | 'en',
): Promise<{ upserted: number; modified: number; errors: number }> {
  const operations = buildBulkOperations(records, language)
  try {
    const result = await db.bulkWrite(operations, { ordered: false })
    return {
      upserted: result.upsertedCount ?? 0,
      modified: result.modifiedCount ?? 0,
      errors: 0,
    }
  } catch (err: unknown) {
    console.error('[import-hotels] Batch bulkWrite error:', err)
    return { upserted: 0, modified: 0, errors: records.length }
  }
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

// Parse --language flag (required)
const langArg =
  process.argv.find(a => a.startsWith('--language='))?.split('=')[1] ??
  (() => {
    const idx = process.argv.indexOf('--language')
    return idx >= 0 ? process.argv[idx + 1] : undefined
  })()
const INSPECT_MODE = process.argv.includes('--inspect')
const BATCH_SIZE = 500

async function importHotels(): Promise<void> {
  if (!langArg || !['ru', 'en'].includes(langArg)) {
    console.error('[import-hotels] --language ru|en is required')
    process.exit(1)
  }
  const language = langArg as 'ru' | 'en'

  console.log(
    `[import-hotels] Starting ETG hotel dump import (language: ${language})${INSPECT_MODE ? ' [INSPECT MODE]' : ''}...`,
  )

  const payload = await getPayload({ config })

  // Download dump (binary streaming — do NOT use EtgHttpClient.request() which calls .text()+JSON.parse())
  const credentials = `${etgConfig.keyId}:${etgConfig.apiKey}`
  const authHeader = `Basic ${Buffer.from(credentials).toString('base64')}`
  console.log('[import-hotels] Downloading hotel dump...')
  const response = await fetch(`${etgConfig.baseUrl}/api/b2b/v3/hotel/info/dump/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: authHeader },
    body: JSON.stringify({ language }),
    signal: AbortSignal.timeout(1_800_000),
  })

  if (!response.ok) {
    throw new Error(
      `[import-hotels] Dump download failed: ${response.status} ${response.statusText}`,
    )
  }
  console.log(`[import-hotels] Content-Type: ${response.headers.get('content-type') ?? 'unknown'}`)
  console.log('[import-hotels] Streaming and decompressing...')

  // Streaming decompression via fzstd.Decompress (NOT one-shot fzstd.decompress — OOM risk)
  // fzstd.Decompress callback fires synchronously inside .push() — collect promises, await after
  const db = (payload.db as any).collections['hotels']
  let batch: EtgHotelRecord[] = []
  let leftover = ''
  let totalProcessed = 0
  let totalUpserted = 0
  let totalUpdated = 0
  let totalErrors = 0
  const flushPromises: Promise<void>[] = []
  const inspectSamples: EtgHotelRecord[] = []
  const decoder = new TextDecoder()

  const stream = new fzstd.Decompress((chunk, isLast) => {
    const chunkText = decoder.decode(chunk)
    const { records, leftover: newLeftover } = parseNdjsonChunk(chunkText, leftover, isLast ?? false)
    leftover = newLeftover

    // In inspect mode: collect first 3 and exit
    if (INSPECT_MODE) {
      inspectSamples.push(...records.slice(0, 3 - inspectSamples.length))
      return
    }

    for (const record of records) {
      batch.push(record)
      if (batch.length >= BATCH_SIZE) {
        const currentBatch = batch
        batch = []
        flushPromises.push(
          flushBatch(currentBatch, db, language).then(r => {
            totalProcessed += currentBatch.length
            totalUpserted += r.upserted
            totalUpdated += r.modified
            totalErrors += r.errors
            console.log(
              `[import-hotels] Processed ${totalProcessed} records (upserted: ${totalUpserted}, updated: ${totalUpdated}, errors: ${totalErrors})`,
            )
          }),
        )
      }
    }

    if ((isLast ?? false) && batch.length > 0) {
      const currentBatch = batch
      batch = []
      flushPromises.push(
        flushBatch(currentBatch, db, language).then(r => {
          totalProcessed += currentBatch.length
          totalUpserted += r.upserted
          totalUpdated += r.modified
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

  // Inspect mode: print samples and exit without writing
  if (INSPECT_MODE) {
    console.log('[import-hotels] --inspect: first parsed records:')
    console.log(JSON.stringify(inspectSamples, null, 2))
    process.exit(0)
  }

  // Wait for all async batch flushes to complete
  await Promise.all(flushPromises)

  console.log(
    `[import-hotels] ✅ Done. Total: ${totalProcessed}, Upserted: ${totalUpserted}, Updated: ${totalUpdated}, Errors: ${totalErrors}`,
  )
  process.exit(0)
}

// Only run when executed directly (not when imported by tests)
const isMain =
  typeof process !== 'undefined' &&
  process.argv[1] != null &&
  import.meta.url === new URL(process.argv[1], 'file://').href

if (isMain) {
  importHotels().catch((err: unknown) => {
    console.error('[import-hotels] Fatal error:', err)
    process.exit(1)
  })
}
