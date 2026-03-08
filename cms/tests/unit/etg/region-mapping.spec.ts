import { describe, it, expect } from 'vitest'
import { haversineKm, matchByName, applyOverrides } from '@/integrations/etg/scripts/map-regions'

describe('haversineKm', () => {
  it('returns 0 for the same point', () => {
    expect(haversineKm(55.75, 37.62, 55.75, 37.62)).toBe(0)
  })

  it('returns a short distance for nearby points', () => {
    // Moscow area: ~1.2 km apart
    expect(haversineKm(55.75, 37.62, 55.76, 37.63)).toBeLessThan(2)
  })

  it('returns a large distance for Moscow → Paris', () => {
    // Moscow (55.75, 37.62) → Paris (48.85, 2.35) ≈ 2486 km
    expect(haversineKm(55.75, 37.62, 48.85, 2.35)).toBeGreaterThan(2000)
  })
})

describe('matchByName', () => {
  it('returns the matching entry when name matches case-insensitively', () => {
    const index = new Map([['moscow', { id: 1, name: 'Moscow' }]])
    expect(matchByName('Moscow', index)).toEqual({ id: 1, name: 'Moscow' })
  })

  it('returns undefined when name is not in the index', () => {
    const index = new Map([['moscow', { id: 1, name: 'Moscow' }]])
    expect(matchByName('London', index)).toBeUndefined()
  })

  it('trims whitespace before lookup', () => {
    const index = new Map([['moscow', { id: 1, name: 'Moscow' }]])
    expect(matchByName('  Moscow  ', index)).toEqual({ id: 1, name: 'Moscow' })
  })
})

describe('applyOverrides', () => {
  it('returns { collection: "cities", payloadId } when regionId found in overrides.cities', () => {
    const overrides = {
      cities: { '123': 'abc' },
      countries: {},
    }
    expect(applyOverrides(123, overrides)).toEqual({ collection: 'cities', payloadId: 'abc' })
  })

  it('returns { collection: "countries", payloadId } when regionId found in overrides.countries', () => {
    const overrides = {
      cities: {},
      countries: { '456': 'xyz' },
    }
    expect(applyOverrides(456, overrides)).toEqual({ collection: 'countries', payloadId: 'xyz' })
  })

  it('returns undefined when regionId not found in either map', () => {
    const overrides = {
      cities: {},
      countries: {},
    }
    expect(applyOverrides(999, overrides)).toBeUndefined()
  })

  it('cities takes precedence if regionId appears in both maps', () => {
    // Assumption: cities lookup takes priority over countries when regionId exists in both.
    // This is a deliberate design decision — cities are more specific than countries.
    const overrides = {
      cities: { '100': 'city-payload-id' },
      countries: { '100': 'country-payload-id' },
    }
    expect(applyOverrides(100, overrides)).toEqual({ collection: 'cities', payloadId: 'city-payload-id' })
  })
})
