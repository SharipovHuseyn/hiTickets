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
  throw new Error('not implemented')
}

/**
 * Maps a single ETG hotel record to a MongoDB $set-compatible object.
 * Writes only to the locale-specific sub-key for localized fields (dot-notation).
 */
export function buildHotelDocument(
  record: EtgHotelRecord,
  language: 'ru' | 'en',
): Record<string, unknown> {
  throw new Error('not implemented')
}

/**
 * Converts a batch of ETG hotel records to AnyBulkWriteOperation[] for bulkWrite.
 * Each operation is updateOne with filter={etgHotelId: record.id}, upsert=true.
 */
export function buildBulkOperations(
  records: EtgHotelRecord[],
  language: 'ru' | 'en',
): AnyBulkWriteOperation[] {
  throw new Error('not implemented')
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
  throw new Error('not implemented')
}

// ---------------------------------------------------------------------------
// Entry point (stub — implemented in Wave 1)
// ---------------------------------------------------------------------------

async function importHotels(): Promise<void> {
  console.log('[import-hotels] stub — not yet implemented')
  process.exit(0)
}

importHotels().catch((err: unknown) => {
  console.error('[import-hotels] Fatal error:', err)
  process.exit(1)
})
