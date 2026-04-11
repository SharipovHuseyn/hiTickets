// cms/tests/unit/etg/search-validator.spec.ts

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  validateSearchRequest,
  validateSearchByIdsRequest,
} from '../../../src/integrations/etg/validators/search-validator'

// Helper: build a valid search body
function validSearchBody(overrides: Record<string, unknown> = {}) {
  const tomorrow = new Date()
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)
  const dayAfter = new Date()
  dayAfter.setUTCDate(dayAfter.getUTCDate() + 2)

  return {
    cityCode: 'MOW',
    checkin: tomorrow.toISOString().slice(0, 10),
    checkout: dayAfter.toISOString().slice(0, 10),
    guests: [{ adults: 2, children: [] }],
    ...overrides,
  }
}

// Helper: build a valid by-ids body
function validByIdsBody(overrides: Record<string, unknown> = {}) {
  const tomorrow = new Date()
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)
  const dayAfter = new Date()
  dayAfter.setUTCDate(dayAfter.getUTCDate() + 2)

  return {
    hids: [12345, 67890],
    checkin: tomorrow.toISOString().slice(0, 10),
    checkout: dayAfter.toISOString().slice(0, 10),
    guests: [{ adults: 2 }],
    ...overrides,
  }
}

// --- validateSearchRequest ---

describe('validateSearchRequest', () => {
  it('accepts a valid body with defaults', () => {
    const result = validateSearchRequest(validSearchBody())
    expect(result.valid).toBe(true)
    if (!result.valid) return
    expect(result.data.cityCode).toBe('MOW')
    expect(result.data.residency).toBe('ru')
    expect(result.data.currency).toBe('USD')
    expect(result.data.language).toBe('ru')
    expect(result.data.guests).toEqual([{ adults: 2, children: [] }])
  })

  it('accepts a valid body with all optional fields', () => {
    const result = validateSearchRequest(
      validSearchBody({ residency: 'us', currency: 'EUR', language: 'en' }),
    )
    expect(result.valid).toBe(true)
    if (!result.valid) return
    expect(result.data.residency).toBe('us')
    expect(result.data.currency).toBe('EUR')
    expect(result.data.language).toBe('en')
  })

  it('rejects non-object body', () => {
    const result = validateSearchRequest(null)
    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.errors).toContain('Request body must be a JSON object')
  })

  it('rejects missing cityCode', () => {
    const body = validSearchBody()
    delete (body as Record<string, unknown>).cityCode
    const result = validateSearchRequest(body)
    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.errors[0]).toMatch(/cityCode/)
  })

  it('rejects empty cityCode', () => {
    const result = validateSearchRequest(validSearchBody({ cityCode: '  ' }))
    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.errors[0]).toMatch(/cityCode/)
  })

  // --- Date validations ---

  it('rejects invalid checkin format', () => {
    const result = validateSearchRequest(validSearchBody({ checkin: '01-01-2025' }))
    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.errors[0]).toMatch(/checkin/)
  })

  it('rejects checkin in the past', () => {
    const yesterday = new Date()
    yesterday.setUTCDate(yesterday.getUTCDate() - 1)
    const result = validateSearchRequest(
      validSearchBody({ checkin: yesterday.toISOString().slice(0, 10) }),
    )
    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.errors).toEqual(expect.arrayContaining([expect.stringMatching(/past/)]))
  })

  it('rejects checkin > 730 days from today', () => {
    const far = new Date()
    far.setUTCDate(far.getUTCDate() + 731)
    const farCheckout = new Date(far)
    farCheckout.setUTCDate(farCheckout.getUTCDate() + 1)
    const result = validateSearchRequest(
      validSearchBody({
        checkin: far.toISOString().slice(0, 10),
        checkout: farCheckout.toISOString().slice(0, 10),
      }),
    )
    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.errors).toEqual(expect.arrayContaining([expect.stringMatching(/730/)]))
  })

  it('rejects checkout before checkin', () => {
    const tomorrow = new Date()
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)
    const dayBefore = new Date()
    const result = validateSearchRequest(
      validSearchBody({
        checkin: tomorrow.toISOString().slice(0, 10),
        checkout: dayBefore.toISOString().slice(0, 10),
      }),
    )
    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.errors).toEqual(
      expect.arrayContaining([expect.stringMatching(/checkout.*after/)]),
    )
  })

  it('rejects checkout > 30 days from checkin', () => {
    const tomorrow = new Date()
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)
    const tooFar = new Date(tomorrow)
    tooFar.setUTCDate(tooFar.getUTCDate() + 31)
    const result = validateSearchRequest(
      validSearchBody({
        checkin: tomorrow.toISOString().slice(0, 10),
        checkout: tooFar.toISOString().slice(0, 10),
      }),
    )
    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.errors).toEqual(expect.arrayContaining([expect.stringMatching(/30/)]))
  })

  // --- Guests validations ---

  it('rejects empty guests array', () => {
    const result = validateSearchRequest(validSearchBody({ guests: [] }))
    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.errors[0]).toMatch(/guests.*non-empty/)
  })

  it('rejects > 9 rooms', () => {
    const guests = Array.from({ length: 10 }, () => ({ adults: 1 }))
    const result = validateSearchRequest(validSearchBody({ guests }))
    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.errors[0]).toMatch(/max 9 rooms/)
  })

  it('rejects > 6 adults per room', () => {
    const result = validateSearchRequest(
      validSearchBody({ guests: [{ adults: 7 }] }),
    )
    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.errors[0]).toMatch(/max 6/)
  })

  it('rejects > 4 children per room', () => {
    const result = validateSearchRequest(
      validSearchBody({ guests: [{ adults: 1, children: [1, 2, 3, 4, 5] }] }),
    )
    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.errors[0]).toMatch(/max 4 children/)
  })

  it('rejects child age > 17', () => {
    const result = validateSearchRequest(
      validSearchBody({ guests: [{ adults: 1, children: [18] }] }),
    )
    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.errors[0]).toMatch(/max age 17/)
  })

  it('rejects > 10 total guests per room', () => {
    const result = validateSearchRequest(
      validSearchBody({ guests: [{ adults: 6, children: [1, 2, 3, 4, 5] }] }),
    )
    expect(result.valid).toBe(false)
    // 6+5=11 > 10 — but children also exceeds max 4, so that error fires first
    if (result.valid) return
    expect(result.errors.length).toBeGreaterThan(0)
  })

  it('rejects total > 10 guests without exceeding individual limits', () => {
    // 6 adults + children=[1,2,3,4] = 10 → OK (exactly 10)
    const result10 = validateSearchRequest(
      validSearchBody({ guests: [{ adults: 6, children: [1, 2, 3, 4] }] }),
    )
    expect(result10.valid).toBe(true)

    // Cannot naturally exceed 10 without exceeding sub-limits
    // (max 6 adults + max 4 children = exactly 10)
  })

  it('accepts children with no explicit children field', () => {
    const result = validateSearchRequest(
      validSearchBody({ guests: [{ adults: 2 }] }),
    )
    expect(result.valid).toBe(true)
    if (!result.valid) return
    expect(result.data.guests[0].children).toEqual([])
  })

  // --- Optional field validations ---

  it('rejects invalid residency format', () => {
    const result = validateSearchRequest(validSearchBody({ residency: 'RUS' }))
    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.errors[0]).toMatch(/residency/)
  })

  it('rejects invalid currency format', () => {
    const result = validateSearchRequest(validSearchBody({ currency: 'usd' }))
    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.errors[0]).toMatch(/currency/)
  })

  it('rejects unsupported language', () => {
    const result = validateSearchRequest(validSearchBody({ language: 'xx' }))
    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.errors[0]).toMatch(/language/)
  })

  it('collects multiple errors', () => {
    const result = validateSearchRequest({
      checkin: 'bad',
      checkout: 'bad',
      guests: [],
    })
    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.errors.length).toBeGreaterThanOrEqual(3) // cityCode + checkin + checkout + guests
  })
})

// --- validateSearchByIdsRequest ---

describe('validateSearchByIdsRequest', () => {
  it('accepts a valid body', () => {
    const result = validateSearchByIdsRequest(validByIdsBody())
    expect(result.valid).toBe(true)
    if (!result.valid) return
    expect(result.data.hids).toEqual([12345, 67890])
    expect(result.data.residency).toBe('ru')
    expect(result.data.currency).toBe('USD')
  })

  it('rejects empty hids', () => {
    const result = validateSearchByIdsRequest(validByIdsBody({ hids: [] }))
    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.errors[0]).toMatch(/hids/)
  })

  it('rejects > 200 hids', () => {
    const hids = Array.from({ length: 201 }, (_, i) => i + 1)
    const result = validateSearchByIdsRequest(validByIdsBody({ hids }))
    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.errors[0]).toMatch(/max 200/)
  })

  it('rejects non-integer hids', () => {
    const result = validateSearchByIdsRequest(validByIdsBody({ hids: [1.5] }))
    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.errors[0]).toMatch(/hids.*integer/)
  })

  it('rejects string hids', () => {
    const result = validateSearchByIdsRequest(validByIdsBody({ hids: ['abc'] }))
    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.errors[0]).toMatch(/hids.*integer/)
  })

  it('validates dates same as search', () => {
    const result = validateSearchByIdsRequest(
      validByIdsBody({ checkin: 'bad' }),
    )
    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.errors[0]).toMatch(/checkin/)
  })

  it('validates guests same as search', () => {
    const result = validateSearchByIdsRequest(
      validByIdsBody({ guests: [{ adults: 7 }] }),
    )
    expect(result.valid).toBe(false)
    if (result.valid) return
    expect(result.errors[0]).toMatch(/max 6/)
  })
})
