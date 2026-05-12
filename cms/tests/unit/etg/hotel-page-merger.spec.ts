// cms/tests/unit/etg/hotel-page-merger.spec.ts

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { HotelPageMerger } from '../../../src/integrations/etg/services/hotel-page-merger'
import type { CmsHotelStatic, MergeContext } from '../../../src/integrations/etg/services/hotel-page-merger'
import type { HotelPageResult, NormalizedRate } from '../../../src/integrations/etg/providers/hotel/types'
import type { AffiliateUrlBuilder } from '../../../src/integrations/etg/utils/affiliate-url-builder'

// ---------------------------------------------------------------------------
// Mock AffiliateUrlBuilder
// ---------------------------------------------------------------------------

function createMockUrlBuilder(): AffiliateUrlBuilder {
  return {
    buildHotelPageUrl: vi.fn().mockReturnValue('https://mock-affiliate.url'),
    buildSerpUrl: vi.fn().mockReturnValue('https://mock-serp.url'),
  } as unknown as AffiliateUrlBuilder
}

// ---------------------------------------------------------------------------
// Factory helpers
// ---------------------------------------------------------------------------

function makeRate(overrides: Partial<NormalizedRate> = {}): NormalizedRate {
  return {
    roomName: 'Standard Double',
    boardType: 'bb',
    price: 100,
    currency: 'USD',
    taxesIncluded: true,
    cancellationPolicy: 'refundable',
    freeCancellationBefore: '2025-12-01T14:00:00Z',
    matchHash: 'mh_default',
    bookHash: 'bh_default',
    ...overrides,
  }
}

function makeHotelPageResult(overrides: Partial<HotelPageResult> = {}): HotelPageResult {
  return {
    hid: 'hotel_123',
    rates: [makeRate()],
    soldOut: false,
    ...overrides,
  }
}

function makeCmsHotel(overrides: Partial<CmsHotelStatic> = {}): CmsHotelStatic {
  return {
    hid: 'cms_123',
    name: 'Grand Hotel',
    starRating: 4,
    primaryPhoto: 'https://photos.example.com/hotel.jpg',
    cityCode: 'MOW',
    images: ['https://img.example.com/1024x768/a.jpg', 'https://img.example.com/1024x768/b.jpg'],
    address: '123 Test Street',
    kind: 'hotel',
    description: [{ title: 'Overview', paragraphs: ['A great hotel.'] }],
    amenities: [
      { code: 'wifi', label: 'WiFi', iconUrl: null },
      { code: 'parking', label: 'Parking', iconUrl: null },
      { code: 'pool', label: 'Pool', iconUrl: null },
    ],
    checkInTime: '14:00',
    checkOutTime: '12:00',
    latitude: 55.7558,
    longitude: 37.6173,
    reviews: [{ author: 'John', date: '2025-01-15', rating: 9, text: 'Excellent stay!' }],
    pois: [{ name: 'Red Square', type: 'landmark', subtype: null, distance: 500 }],
    roomGroups: [{ id: 1, name: 'Standard', images: ['https://img.example.com/640x400/room.jpg'], amenities: ['TV', 'AC'] }],
    ...overrides,
  }
}

function makeMergeContext(overrides: Partial<MergeContext> = {}): MergeContext {
  return {
    checkin: '2025-07-01',
    checkout: '2025-07-05',
    guests: [{ adults: 2, childAges: [] }],
    currency: 'USD',
    locale: 'ru',
    ...overrides,
  }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('HotelPageMerger', () => {
  let mockUrlBuilder: AffiliateUrlBuilder
  let merger: HotelPageMerger

  beforeEach(() => {
    mockUrlBuilder = createMockUrlBuilder()
    merger = new HotelPageMerger(mockUrlBuilder)
  })

  describe('merge', () => {
    // ----- Rate enrichment -----

    describe('rate enrichment', () => {
      it('sets isPackage=false on all rates', () => {
        const hp = makeHotelPageResult({
          rates: [
            makeRate({ roomName: 'Room A', price: 100 }),
            makeRate({ roomName: 'Room B', price: 200 }),
            makeRate({ roomName: 'Room C', price: 300 }),
          ],
        })

        const result = merger.merge(hp, makeCmsHotel(), makeMergeContext())

        expect(result.rates).toHaveLength(3)
        result.rates.forEach(rate => {
          expect(rate.isPackage).toBe(false)
        })
      })

      it('preserves all original rate fields', () => {
        const original = makeRate({
          roomName: 'Deluxe Suite',
          boardType: 'fb',
          price: 450,
          currency: 'EUR',
          taxesIncluded: false,
          cancellationPolicy: 'non-refundable',
          freeCancellationBefore: null,
          matchHash: 'mh_special',
          bookHash: 'bh_special',
        })

        const hp = makeHotelPageResult({ rates: [original] })
        const result = merger.merge(hp, makeCmsHotel(), makeMergeContext())

        const enriched = result.rates[0]
        expect(enriched.roomName).toBe('Deluxe Suite')
        expect(enriched.boardType).toBe('fb')
        expect(enriched.price).toBe(450)
        expect(enriched.currency).toBe('EUR')
        expect(enriched.taxesIncluded).toBe(false)
        expect(enriched.cancellationPolicy).toBe('non-refundable')
        expect(enriched.freeCancellationBefore).toBeNull()
        expect(enriched.matchHash).toBe('mh_special')
        expect(enriched.bookHash).toBe('bh_special')
        expect(enriched.isPackage).toBe(false)
      })
    })

    // ----- bookHash selection -----

    describe('bookHash selection', () => {
      it('selects cheapest rate bookHash when multiple rates exist', () => {
        const hp = makeHotelPageResult({
          rates: [
            makeRate({ price: 300, bookHash: 'bh_expensive' }),
            makeRate({ price: 100, bookHash: 'bh_cheapest' }),
            makeRate({ price: 200, bookHash: 'bh_mid' }),
          ],
        })

        const result = merger.merge(hp, makeCmsHotel(), makeMergeContext())
        expect(result.bookHash).toBe('bh_cheapest')
      })

      it('identifies cheapest by price, not by array position', () => {
        const hp = makeHotelPageResult({
          rates: [
            makeRate({ price: 500, bookHash: 'bh_last' }),
            makeRate({ price: 50, bookHash: 'bh_first' }),
            makeRate({ price: 250, bookHash: 'bh_middle' }),
          ],
        })

        const result = merger.merge(hp, makeCmsHotel(), makeMergeContext())
        expect(result.bookHash).toBe('bh_first')
      })

      it('returns null bookHash when sold out (no rates)', () => {
        const hp = makeHotelPageResult({
          rates: [],
          soldOut: true,
        })

        const result = merger.merge(hp, makeCmsHotel(), makeMergeContext())
        expect(result.bookHash).toBeNull()
      })

      it('returns null bookHash when all rates have empty bookHash', () => {
        const hp = makeHotelPageResult({
          rates: [
            makeRate({ price: 100, bookHash: '' }),
            makeRate({ price: 200, bookHash: '' }),
          ],
        })

        const result = merger.merge(hp, makeCmsHotel(), makeMergeContext())
        expect(result.bookHash).toBeNull()
      })
    })

    // ----- Affiliate URL construction -----

    describe('affiliate URL construction', () => {
      it('calls buildHotelPageUrl with correct params', () => {
        const hp = makeHotelPageResult({ hid: 'hotel_999' })
        const ctx = makeMergeContext({
          checkin: '2025-08-10',
          checkout: '2025-08-15',
          guests: [{ adults: 2, childAges: [5] }],
          currency: 'EUR',
          locale: 'en',
        })
        const cms = makeCmsHotel({ cityCode: 'SPB' })

        merger.merge(hp, cms, ctx)

        expect(mockUrlBuilder.buildHotelPageUrl).toHaveBeenCalledTimes(1)
        expect(mockUrlBuilder.buildHotelPageUrl).toHaveBeenCalledWith({
          hotelId: 'hotel_999',
          checkin: '2025-08-10',
          checkout: '2025-08-15',
          guests: [{ adults: 2, childAges: [5] }],
          currency: 'EUR',
          lang: 'en',
          partnerExtra: 'hp_SPB',
        })
      })

      it('uses hp_${cityCode} as partnerExtra when cityCode is available', () => {
        const cms = makeCmsHotel({ cityCode: 'KZN' })

        merger.merge(makeHotelPageResult(), cms, makeMergeContext())

        const call = (mockUrlBuilder.buildHotelPageUrl as ReturnType<typeof vi.fn>).mock.calls[0][0]
        expect(call.partnerExtra).toBe('hp_KZN')
      })

      it('falls back to hp_${hid} as partnerExtra when cityCode is null', () => {
        const cms = makeCmsHotel({ cityCode: null })
        const hp = makeHotelPageResult({ hid: 'hotel_456' })

        merger.merge(hp, cms, makeMergeContext())

        const call = (mockUrlBuilder.buildHotelPageUrl as ReturnType<typeof vi.fn>).mock.calls[0][0]
        expect(call.partnerExtra).toBe('hp_hotel_456')
      })

      it('falls back to hp_${hid} as partnerExtra when cityCode is undefined', () => {
        const cms = makeCmsHotel({ cityCode: undefined })
        // Remove cityCode entirely to test undefined path
        delete (cms as unknown as { cityCode?: string | null }).cityCode
        const hp = makeHotelPageResult({ hid: 'hotel_789' })

        merger.merge(hp, cms, makeMergeContext())

        const call = (mockUrlBuilder.buildHotelPageUrl as ReturnType<typeof vi.fn>).mock.calls[0][0]
        expect(call.partnerExtra).toBe('hp_hotel_789')
      })

      it('returns the affiliate URL from the builder', () => {
        const result = merger.merge(makeHotelPageResult(), makeCmsHotel(), makeMergeContext())
        expect(result.affiliateUrl).toBe('https://mock-affiliate.url')
      })
    })

    // ----- Static data merge -----

    describe('static data merge', () => {
      it('uses cms.name, cms.starRating, cms.primaryPhoto for output', () => {
        const cms = makeCmsHotel({
          name: 'CMS Hotel Name',
          starRating: 5,
          primaryPhoto: 'https://photos.cms.com/hotel.jpg',
        })

        const result = merger.merge(makeHotelPageResult(), cms, makeMergeContext())

        expect(result.name).toBe('CMS Hotel Name')
        expect(result.starRating).toBe(5)
        expect(result.primaryPhoto).toBe('https://photos.cms.com/hotel.jpg')
      })

      it('uses hp.hid for the hid field, not cms.hid', () => {
        const hp = makeHotelPageResult({ hid: 'hp_hid_value' })
        const cms = makeCmsHotel({ hid: 'cms_hid_value' })

        const result = merger.merge(hp, cms, makeMergeContext())

        expect(result.hid).toBe('hp_hid_value')
        expect(result.hid).not.toBe('cms_hid_value')
      })

      it('preserves hp.soldOut flag', () => {
        const hpSoldOut = makeHotelPageResult({ soldOut: true, rates: [] })
        const hpAvailable = makeHotelPageResult({ soldOut: false })

        const resultSoldOut = merger.merge(hpSoldOut, makeCmsHotel(), makeMergeContext())
        const resultAvailable = merger.merge(hpAvailable, makeCmsHotel(), makeMergeContext())

        expect(resultSoldOut.soldOut).toBe(true)
        expect(resultAvailable.soldOut).toBe(false)
      })

      it('handles null values in CMS static data', () => {
        const cms = makeCmsHotel({
          name: null,
          starRating: null,
          primaryPhoto: null,
        })

        const result = merger.merge(makeHotelPageResult(), cms, makeMergeContext())

        expect(result.name).toBeNull()
        expect(result.starRating).toBeNull()
        expect(result.primaryPhoto).toBeNull()
      })
    })

    // ----- Sold-out handling -----

    describe('sold-out handling', () => {
      it('returns soldOut=true, empty rates, and null bookHash when sold out', () => {
        const hp = makeHotelPageResult({
          soldOut: true,
          rates: [],
        })

        const result = merger.merge(hp, makeCmsHotel(), makeMergeContext())

        expect(result.soldOut).toBe(true)
        expect(result.rates).toEqual([])
        expect(result.bookHash).toBeNull()
        // affiliate URL is still generated even for sold-out hotels
        expect(result.affiliateUrl).toBe('https://mock-affiliate.url')
      })
    })

    // ----- Phase 9.5: expanded fields pass-through -----

    describe('Phase 9.5: expanded fields pass-through', () => {
      it('passes through images from CMS to merged output', () => {
        const cms = makeCmsHotel({
          images: ['https://img.example.com/a.jpg', 'https://img.example.com/b.jpg', 'https://img.example.com/c.jpg'],
        })

        const result = merger.merge(makeHotelPageResult(), cms, makeMergeContext())

        expect(result.images).toEqual([
          'https://img.example.com/a.jpg',
          'https://img.example.com/b.jpg',
          'https://img.example.com/c.jpg',
        ])
      })

      it('passes through address and kind', () => {
        const cms = makeCmsHotel({
          address: '456 Moscow Avenue',
          kind: 'aparthotel',
        })

        const result = merger.merge(makeHotelPageResult(), cms, makeMergeContext())

        expect(result.address).toBe('456 Moscow Avenue')
        expect(result.kind).toBe('aparthotel')
      })

      it('passes through description sections', () => {
        const cms = makeCmsHotel({
          description: [{ title: 'About', paragraphs: ['P1', 'P2'] }],
        })

        const result = merger.merge(makeHotelPageResult(), cms, makeMergeContext())

        expect(result.description).toEqual([{ title: 'About', paragraphs: ['P1', 'P2'] }])
      })

      it('passes through amenities', () => {
        const cms = makeCmsHotel({
          amenities: [
            { code: 'wifi', label: 'WiFi', iconUrl: null },
            { code: 'pool', label: 'Pool', iconUrl: null },
          ],
        })

        const result = merger.merge(makeHotelPageResult(), cms, makeMergeContext())

        expect(result.amenities).toEqual([
          { code: 'wifi', label: 'WiFi', iconUrl: null },
          { code: 'pool', label: 'Pool', iconUrl: null },
        ])
      })

      it('passes through checkInTime and checkOutTime', () => {
        const cms = makeCmsHotel({
          checkInTime: '15:00',
          checkOutTime: '11:00',
        })

        const result = merger.merge(makeHotelPageResult(), cms, makeMergeContext())

        expect(result.checkInTime).toBe('15:00')
        expect(result.checkOutTime).toBe('11:00')

        // Also test with null values
        const cmsNull = makeCmsHotel({
          checkInTime: null,
          checkOutTime: null,
        })

        const resultNull = merger.merge(makeHotelPageResult(), cmsNull, makeMergeContext())

        expect(resultNull.checkInTime).toBeNull()
        expect(resultNull.checkOutTime).toBeNull()
      })

      it('passes through coordinates', () => {
        const cms = makeCmsHotel({
          latitude: 48.8566,
          longitude: 2.3522,
        })

        const result = merger.merge(makeHotelPageResult(), cms, makeMergeContext())

        expect(result.latitude).toBe(48.8566)
        expect(result.longitude).toBe(2.3522)
      })

      it('passes through reviews', () => {
        const cms = makeCmsHotel({
          reviews: [{ author: 'Alice', date: '2025-03-01', rating: 8, text: 'Good' }],
        })

        const result = merger.merge(makeHotelPageResult(), cms, makeMergeContext())

        expect(result.reviews).toEqual([{ author: 'Alice', date: '2025-03-01', rating: 8, text: 'Good' }])
      })

      it('passes through pois', () => {
        const cms = makeCmsHotel({
          pois: [
            { name: 'Kremlin', type: 'landmark', subtype: 'historical', distance: 300 },
            { name: 'Metro Station', type: 'transport', subtype: null, distance: 150 },
          ],
        })

        const result = merger.merge(makeHotelPageResult(), cms, makeMergeContext())

        expect(result.pois).toEqual([
          { name: 'Kremlin', type: 'landmark', subtype: 'historical', distance: 300 },
          { name: 'Metro Station', type: 'transport', subtype: null, distance: 150 },
        ])
      })

      it('passes through roomGroups', () => {
        const cms = makeCmsHotel({
          roomGroups: [
            { id: 10, name: 'Deluxe', images: ['https://img.example.com/deluxe.jpg'], amenities: ['Minibar', 'Bathrobe'] },
            { id: 20, name: 'Suite', images: [], amenities: ['Jacuzzi'] },
          ],
        })

        const result = merger.merge(makeHotelPageResult(), cms, makeMergeContext())

        expect(result.roomGroups).toEqual([
          { id: 10, name: 'Deluxe', images: ['https://img.example.com/deluxe.jpg'], amenities: ['Minibar', 'Bathrobe'] },
          { id: 20, name: 'Suite', images: [], amenities: ['Jacuzzi'] },
        ])
      })

      it('passes through empty arrays for images, reviews, pois, roomGroups when CMS has none', () => {
        const cms = makeCmsHotel({
          images: [],
          description: [],
          amenities: [],
          reviews: [],
          pois: [],
          roomGroups: [],
        })

        const result = merger.merge(makeHotelPageResult(), cms, makeMergeContext())

        expect(result.images).toEqual([])
        expect(result.description).toEqual([])
        expect(result.amenities).toEqual([])
        expect(result.reviews).toEqual([])
        expect(result.pois).toEqual([])
        expect(result.roomGroups).toEqual([])
      })
    })
  })
})
