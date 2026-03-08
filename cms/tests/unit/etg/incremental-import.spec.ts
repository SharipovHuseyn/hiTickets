import { describe, it, expect } from 'vitest'
import {
  resolveTargetDate,
  parseIncrementalRecord,
  buildIncrementalOps,
  type EtgIncrementalRecord,
} from '@/integrations/etg/scripts/import-hotels-incremental'

// ---------------------------------------------------------------------------
// Fixture records
// ---------------------------------------------------------------------------

const ACTIVE_RECORD: EtgIncrementalRecord = {
  id: 1001,
  name: 'Active Hotel',
  star_rating: 3,
  region_id: 500,
  country_code: 'RU',
  latitude: 55.75,
  longitude: 37.62,
  is_deleted: false,
}

const DELETED_RECORD: EtgIncrementalRecord = {
  id: 2002,
  name: 'Closed Hotel',
  star_rating: 4,
  region_id: 501,
  country_code: 'RU',
  latitude: 48.85,
  longitude: 2.35,
  is_deleted: true,
}

// ---------------------------------------------------------------------------
// resolveTargetDate
// ---------------------------------------------------------------------------

describe('resolveTargetDate', () => {
  it('returns provided valid date string unchanged', () => {
    const result = resolveTargetDate('2026-03-08')
    expect(result).toBe('2026-03-08')
  })

  it('returns yesterday YYYY-MM-DD when no date provided', () => {
    const result = resolveTargetDate(undefined)
    // Should be a valid ISO date string
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    // Should be in the past (before today)
    const today = new Date().toISOString().slice(0, 10)
    expect(result < today).toBe(true)
  })

  it('throws Error containing "Invalid date" for a non-date string', () => {
    expect(() => resolveTargetDate('not-a-date')).toThrow('Invalid date')
  })
})

// ---------------------------------------------------------------------------
// parseIncrementalRecord
// ---------------------------------------------------------------------------

describe('parseIncrementalRecord', () => {
  it('returns isDeleted: false for a normal (active) record', () => {
    const result = parseIncrementalRecord(ACTIVE_RECORD)
    expect(result.isDeleted).toBe(false)
    expect(result.record).toEqual(ACTIVE_RECORD)
  })

  it('returns isDeleted: true for a record with is_deleted: true', () => {
    const result = parseIncrementalRecord(DELETED_RECORD)
    expect(result.isDeleted).toBe(true)
    expect(result.record).toEqual(DELETED_RECORD)
  })
})

// ---------------------------------------------------------------------------
// buildIncrementalOps
// ---------------------------------------------------------------------------

describe('buildIncrementalOps', () => {
  it('produces updateOne with upsert:true for an active record', () => {
    const parsed = [{ record: ACTIVE_RECORD, isDeleted: false }]
    const ops = buildIncrementalOps(parsed, 'ru')
    expect(ops).toHaveLength(1)
    const op = ops[0] as { updateOne: { filter: unknown; update: unknown; upsert: boolean } }
    expect(op.updateOne.filter).toEqual({ etgHotelId: ACTIVE_RECORD.id })
    expect(op.updateOne.upsert).toBe(true)
  })

  it('produces updateOne with upsert:false and isClosed:true for a deleted record', () => {
    const parsed = [{ record: DELETED_RECORD, isDeleted: true }]
    const ops = buildIncrementalOps(parsed, 'ru')
    expect(ops).toHaveLength(1)
    const op = ops[0] as {
      updateOne: { filter: unknown; update: { $set: Record<string, unknown> }; upsert: boolean }
    }
    expect(op.updateOne.filter).toEqual({ etgHotelId: DELETED_RECORD.id })
    expect(op.updateOne.upsert).toBe(false)
    expect(op.updateOne.update.$set).toEqual({ isClosed: true })
  })

  it('produces correct op types for a mixed active + deleted array', () => {
    const parsed = [
      { record: ACTIVE_RECORD, isDeleted: false },
      { record: DELETED_RECORD, isDeleted: true },
    ]
    const ops = buildIncrementalOps(parsed, 'en')
    expect(ops).toHaveLength(2)
    // First op = active → upsert true
    const activeOp = ops[0] as { updateOne: { upsert: boolean } }
    expect(activeOp.updateOne.upsert).toBe(true)
    // Second op = deleted → upsert false
    const deletedOp = ops[1] as { updateOne: { upsert: boolean } }
    expect(deletedOp.updateOne.upsert).toBe(false)
  })
})
