import { describe, it, expect } from 'vitest'
import {
  parseNdjsonChunk,
  buildHotelDocument,
  buildBulkOperations,
  flushBatch,
  type EtgHotelRecord,
} from '@/integrations/etg/scripts/import-hotels'

// ---------------------------------------------------------------------------
// Minimal fixture records
// ---------------------------------------------------------------------------

const HOTEL_EN: EtgHotelRecord = {
  id: 12345,
  name: 'Test Hotel',
  star_rating: 4,
  region_id: 100,
  country_code: 'RU',
  latitude: 55.75,
  longitude: 37.62,
  images: [{ url: 'https://example.com/photo.jpg', tmpl: 'https://example.com/{size}/photo.jpg' }],
  amenity_groups: [{ name: 'General', amenities: ['WiFi', 'Parking'] }],
  description_struct: [{ title: 'About', paragraphs: ['Great hotel.'] }],
}

const HOTEL_MINIMAL: EtgHotelRecord = {
  id: 99,
  name: 'Minimal Hotel',
  region_id: 200,
  country_code: 'DE',
}

// ---------------------------------------------------------------------------
// parseNdjsonChunk
// ---------------------------------------------------------------------------

describe('parseNdjsonChunk', () => {
  it('parses a single complete NDJSON line with no leftover', () => {
    const line = JSON.stringify(HOTEL_EN) + '\n'
    const result = parseNdjsonChunk(line, '', false)
    expect(result.records).toHaveLength(1)
    expect(result.records[0].id).toBe(12345)
    expect(result.leftover).toBe('')
  })

  it('parses two complete lines and returns both records', () => {
    const input = JSON.stringify(HOTEL_EN) + '\n' + JSON.stringify(HOTEL_MINIMAL) + '\n'
    const result = parseNdjsonChunk(input, '', false)
    expect(result.records).toHaveLength(2)
    expect(result.records[0].id).toBe(12345)
    expect(result.records[1].id).toBe(99)
    expect(result.leftover).toBe('')
  })

  it('prepends leftover from previous chunk to form a complete record', () => {
    const fullLine = JSON.stringify(HOTEL_EN)
    // Simulate a split in the middle: first half in leftover, second half in chunk
    const splitAt = Math.floor(fullLine.length / 2)
    const leftover = fullLine.slice(0, splitAt)
    const chunk = fullLine.slice(splitAt) + '\n'
    const result = parseNdjsonChunk(chunk, leftover, false)
    expect(result.records).toHaveLength(1)
    expect(result.records[0].id).toBe(12345)
    expect(result.leftover).toBe('')
  })

  it('skips blank/empty lines and does not count them as records', () => {
    const input = JSON.stringify(HOTEL_EN) + '\n\n' + JSON.stringify(HOTEL_MINIMAL) + '\n'
    const result = parseNdjsonChunk(input, '', false)
    expect(result.records).toHaveLength(2)
  })

  it('on isLast=true, treats trailing non-empty fragment as a complete line', () => {
    // No trailing newline — fragment is incomplete but isLast=true forces it to be parsed
    const input = JSON.stringify(HOTEL_EN)
    const result = parseNdjsonChunk(input, '', true)
    expect(result.records).toHaveLength(1)
    expect(result.records[0].id).toBe(12345)
    expect(result.leftover).toBe('')
  })

  it('on isLast=false, saves trailing fragment as leftover without parsing it', () => {
    // No trailing newline — incomplete record
    const fullLine = JSON.stringify(HOTEL_EN)
    const result = parseNdjsonChunk(fullLine, '', false)
    expect(result.records).toHaveLength(0)
    expect(result.leftover).toBe(fullLine)
  })
})

// ---------------------------------------------------------------------------
// buildHotelDocument
// ---------------------------------------------------------------------------

describe('buildHotelDocument', () => {
  it('returns key "name.en" (not "name") when language is "en"', () => {
    const doc = buildHotelDocument(HOTEL_EN, 'en')
    expect(doc).toHaveProperty('name.en')
    expect(doc).not.toHaveProperty('name')
  })

  it('returns key "name.ru" (not "name") when language is "ru"', () => {
    const doc = buildHotelDocument(HOTEL_EN, 'ru')
    expect(doc).toHaveProperty('name.ru')
    expect(doc).not.toHaveProperty('name')
  })

  it('returns key "amenities.en" when language is "en"', () => {
    const doc = buildHotelDocument(HOTEL_EN, 'en')
    expect(doc).toHaveProperty('amenities.en')
  })

  it('returns key "amenities.ru" when language is "ru"', () => {
    const doc = buildHotelDocument(HOTEL_EN, 'ru')
    expect(doc).toHaveProperty('amenities.ru')
  })

  it('returns key "description.en" when language is "en"', () => {
    const doc = buildHotelDocument(HOTEL_EN, 'en')
    expect(doc).toHaveProperty('description.en')
  })

  it('returns key "description.ru" when language is "ru"', () => {
    const doc = buildHotelDocument(HOTEL_EN, 'ru')
    expect(doc).toHaveProperty('description.ru')
  })

  it('photos key is NOT locale-suffixed — present as "photos" directly', () => {
    const doc = buildHotelDocument(HOTEL_EN, 'en')
    expect(doc).toHaveProperty('photos')
    expect(doc).not.toHaveProperty('photos.en')
  })

  it('sets "coordinates.lat" and "coordinates.lng" (dot-notation group field)', () => {
    const doc = buildHotelDocument(HOTEL_EN, 'en')
    expect(doc).toHaveProperty('coordinates.lat', 55.75)
    expect(doc).toHaveProperty('coordinates.lng', 37.62)
  })

  it('sets "etgHotelId" to record.id', () => {
    const doc = buildHotelDocument(HOTEL_EN, 'en')
    expect(doc['etgHotelId']).toBe(12345)
  })

  it('sets "starRating" to record.star_rating', () => {
    const doc = buildHotelDocument(HOTEL_EN, 'en')
    expect(doc['starRating']).toBe(4)
  })

  it('sets "starRating" to null when star_rating is absent', () => {
    const doc = buildHotelDocument(HOTEL_MINIMAL, 'en')
    expect(doc['starRating']).toBeNull()
  })

  it('sets "regionId" to record.region_id', () => {
    const doc = buildHotelDocument(HOTEL_EN, 'en')
    expect(doc['regionId']).toBe(100)
  })

  it('sets "countryCode" to record.country_code', () => {
    const doc = buildHotelDocument(HOTEL_EN, 'en')
    expect(doc['countryCode']).toBe('RU')
  })

  it('missing optional fields default to null (not undefined)', () => {
    const doc = buildHotelDocument(HOTEL_MINIMAL, 'en')
    // latitude and longitude are absent in HOTEL_MINIMAL
    expect(doc['coordinates.lat']).toBeNull()
    expect(doc['coordinates.lng']).toBeNull()
  })
})

// ---------------------------------------------------------------------------
// buildBulkOperations
// ---------------------------------------------------------------------------

describe('buildBulkOperations', () => {
  it('returns an array of the same length as the input records', () => {
    const ops = buildBulkOperations([HOTEL_EN, HOTEL_MINIMAL], 'en')
    expect(ops).toHaveLength(2)
  })

  it('each operation has shape { updateOne: { filter, update, upsert: true } }', () => {
    const ops = buildBulkOperations([HOTEL_EN], 'en')
    expect(ops[0]).toHaveProperty('updateOne')
    const { updateOne } = ops[0] as { updateOne: Record<string, unknown> }
    expect(updateOne).toHaveProperty('filter')
    expect(updateOne).toHaveProperty('update')
    expect(updateOne['upsert']).toBe(true)
  })

  it('filter.etgHotelId equals record.id', () => {
    const ops = buildBulkOperations([HOTEL_EN], 'en')
    const { updateOne } = ops[0] as { updateOne: { filter: { etgHotelId: number } } }
    expect(updateOne.filter.etgHotelId).toBe(12345)
  })

  it('upsert is true on every operation', () => {
    const ops = buildBulkOperations([HOTEL_EN, HOTEL_MINIMAL], 'ru')
    for (const op of ops) {
      const { updateOne } = op as { updateOne: { upsert: boolean } }
      expect(updateOne.upsert).toBe(true)
    }
  })
})

// ---------------------------------------------------------------------------
// flushBatch
// ---------------------------------------------------------------------------

describe('flushBatch', () => {
  it('calls db.bulkWrite with { ordered: false }', async () => {
    let capturedOpts: { ordered: boolean } | null = null
    const mockDb = {
      bulkWrite: async (_ops: unknown[], opts: { ordered: boolean }) => {
        capturedOpts = opts
        return { upsertedCount: 1, modifiedCount: 0 }
      },
    }
    await flushBatch([HOTEL_EN], mockDb, 'en')
    expect(capturedOpts).not.toBeNull()
    expect(capturedOpts!.ordered).toBe(false)
  })

  it('returns { upserted, modified, errors: 0 } on success', async () => {
    const mockDb = {
      bulkWrite: async () => ({ upsertedCount: 2, modifiedCount: 3 }),
    }
    const result = await flushBatch([HOTEL_EN, HOTEL_MINIMAL], mockDb, 'en')
    expect(result).toEqual({ upserted: 2, modified: 3, errors: 0 })
  })

  it('catches bulkWrite errors, returns { upserted: 0, modified: 0, errors: N } — does NOT re-throw', async () => {
    const mockDb = {
      bulkWrite: async () => {
        throw new Error('bulkWrite failed')
      },
    }
    const result = await flushBatch([HOTEL_EN, HOTEL_MINIMAL], mockDb, 'en')
    expect(result).toEqual({ upserted: 0, modified: 0, errors: 2 })
  })

  it('does NOT call bulkWrite with ordered: true', async () => {
    let capturedOpts: { ordered: boolean } | null = null
    const mockDb = {
      bulkWrite: async (_ops: unknown[], opts: { ordered: boolean }) => {
        capturedOpts = opts
        return { upsertedCount: 0, modifiedCount: 1 }
      },
    }
    await flushBatch([HOTEL_EN], mockDb, 'ru')
    expect(capturedOpts!.ordered).not.toBe(true)
  })
})
