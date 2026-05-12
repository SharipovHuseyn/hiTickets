// cms/tests/unit/etg/hotel-enricher.spec.ts

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { HotelEnricher } from '../../../src/integrations/etg/services/hotel-enricher'
import type { HotelSearchResult } from '../../../src/integrations/etg/providers/hotel/types'
import type { ResolvedAmenity } from '../../../src/integrations/etg/services/amenity-records'

// --- Mock Payload ---

function createMockPayload() {
  return {
    find: vi.fn(),
    findGlobal: vi.fn(),
  } as unknown as import('payload').Payload
}

function amenity(code: string, label = code, iconUrl: string | null = null): ResolvedAmenity {
  return { code, label, iconUrl }
}

// --- Test fixtures ---

const serpResults: HotelSearchResult[] = [
  {
    id: 'test_hotel',
    hid: 12345,
    name: 'Test Hotel',
    stars: 4,
    price: 150,
    currency: 'USD',
    matchHash: 'mh_1',
    bookHash: 'bh_1',
    isPackage: false,
    meal: 'breakfast',
    freeCancellation: true,
    paymentType: 'now',
  },
  {
    id: 'package_hotel',
    hid: 67890,
    name: 'Package Hotel',
    stars: 3,
    price: 200,
    currency: 'USD',
    matchHash: 'mh_2',
    bookHash: 'bh_2',
    isPackage: true,
    meal: 'ro',
    freeCancellation: false,
    paymentType: 'at_property',
  },
]

const staticDocs = [
  {
    hid: 12345,
    name: 'Отель Тест',
    starRating: 4,
    address: 'ул. Тестовая 1',
    kind: 'hotel',
    latitude: 55.7558,
    longitude: 37.6173,
    imagesExt: [{ url: 'https://photos.etg.com/{size}/photo1.jpg' }],
  },
  {
    hid: 67890,
    name: 'Пакетный Отель',
    starRating: 3,
    address: 'ул. Пакетная 2',
    kind: 'hostel',
    latitude: 40.7128,
    longitude: -74.006,
    imagesExt: [],
  },
]

const reviewDocs = [
  {
    hid: 12345,
    averageRating: 8.5,
    reviewCount: 120,
  },
]

const poiDocs = [
  {
    hid: 12345,
    pois: [
      { poi_name: 'Red Square', poi_type: 'landmark', distance: 500 },
      { poi_name: 'Metro', poi_type: 'transport', distance: 100 },
    ],
  },
  {
    hid: 67890,
    pois: [
      { poi_name: 'Central Park', poi_type: 'park', distance: 300 },
    ],
  },
]

// --- Tests ---

describe('HotelEnricher', () => {
  let mockPayload: ReturnType<typeof createMockPayload>
  let enricher: HotelEnricher

  beforeEach(() => {
    mockPayload = createMockPayload()
    enricher = new HotelEnricher(mockPayload)

    // Default mock responses
    const findMock = mockPayload.find as ReturnType<typeof vi.fn>
    const findGlobalMock = mockPayload.findGlobal as ReturnType<typeof vi.fn>
    findMock.mockImplementation(({ collection }: { collection: string }) => {
      switch (collection) {
        case 'etg-hotels':
          return Promise.resolve({ docs: staticDocs })
        case 'etg-reviews':
          return Promise.resolve({ docs: reviewDocs })
        case 'etg-poi':
          return Promise.resolve({ docs: poiDocs })
        default:
          return Promise.resolve({ docs: [] })
      }
    })

    findGlobalMock.mockResolvedValue({
      amenityDefaultIcons: {
        hotelAmenityDefaultImage: { src: null },
        roomAmenityDefaultImage: { src: null },
        metapolicyDefaultImage: { src: null },
      },
    })
  })

  it('returns empty array for empty results', async () => {
    const cards = await enricher.enrich([])
    expect(cards).toEqual([])
    expect(mockPayload.find).not.toHaveBeenCalled()
  })

  it('enriches with static data, reviews, and POI', async () => {
    const cards = await enricher.enrich(serpResults)
    expect(cards).toHaveLength(2)

    // First hotel (non-package)
    const card1 = cards[0]
    expect(card1.hid).toBe(12345)
    expect(card1.hotel).not.toBeNull()
    expect(card1.hotel!.name).toBe('Отель Тест')
    expect(card1.hotel!.starRating).toBe(4)
    expect(card1.hotel!.primaryPhoto).toBe('https://photos.etg.com/240x240/photo1.jpg')
    expect(card1.hotel!.address).toBe('ул. Тестовая 1')
    expect(card1.hotel!.kind).toBe('hotel')
    expect(card1.hotel!.latitude).toBe(55.7558)
    expect(card1.hotel!.longitude).toBe(37.6173)

    // Reviews for first hotel
    expect(card1.reviews.averageRating).toBe(8.5)
    expect(card1.reviews.reviewCount).toBe(120)

    // POI for first hotel
    expect(card1.pois).toHaveLength(2)
    expect(card1.pois[0].name).toBe('Red Square')
    expect(card1.pois[0].type).toBe('landmark')
    expect(card1.pois[0].distance).toBe(500)
  })

  it('applies package policy: hides price/currency for isPackage=true', async () => {
    const cards = await enricher.enrich(serpResults)
    const packageCard = cards[1]

    // isPackage = true → price and currency should be null
    expect(packageCard.rate.price).toBeNull()
    expect(packageCard.rate.currency).toBeNull()
    expect(packageCard.rate.isPackage).toBe(true)
    // matchHash and bookHash are still present
    expect(packageCard.rate.matchHash).toBe('mh_2')
    expect(packageCard.rate.bookHash).toBe('bh_2')
  })

  it('preserves price/currency for non-package rates', async () => {
    const cards = await enricher.enrich(serpResults)
    const regularCard = cards[0]

    expect(regularCard.rate.price).toBe(150)
    expect(regularCard.rate.currency).toBe('RUB')
    expect(regularCard.rate.isPackage).toBe(false)
  })

  it('returns null hotel when not found in CMS', async () => {
    const findMock = mockPayload.find as ReturnType<typeof vi.fn>
    findMock.mockImplementation(({ collection }: { collection: string }) => {
      switch (collection) {
        case 'etg-hotels':
          return Promise.resolve({ docs: [] }) // no static data
        case 'etg-reviews':
          return Promise.resolve({ docs: [] })
        case 'etg-poi':
          return Promise.resolve({ docs: [] })
        default:
          return Promise.resolve({ docs: [] })
      }
    })

    const cards = await enricher.enrich([serpResults[0]])
    expect(cards[0].hotel).toBeNull()
    expect(cards[0].reviews).toEqual({ averageRating: null, reviewCount: null })
    expect(cards[0].pois).toEqual([])
  })

  it('handles hotel with no photos gracefully', async () => {
    const cards = await enricher.enrich(serpResults)
    const card2 = cards[1]
    // Hotel 67890 has empty imagesExt
    expect(card2.hotel!.primaryPhoto).toBeNull()
  })

  it('handles POI with missing fields (filters them out)', async () => {
    const findMock = mockPayload.find as ReturnType<typeof vi.fn>
    findMock.mockImplementation(({ collection }: { collection: string }) => {
      switch (collection) {
        case 'etg-hotels':
          return Promise.resolve({ docs: staticDocs })
        case 'etg-reviews':
          return Promise.resolve({ docs: [] })
        case 'etg-poi':
          return Promise.resolve({
            docs: [{
              hid: 12345,
              pois: [
                { poi_name: 'Valid', poi_type: 'landmark', distance: 100 },
                { poi_name: null, poi_type: 'landmark', distance: 100 }, // invalid
                { poi_name: 'NoType', distance: 100 },                  // invalid
              ],
            }],
          })
        default:
          return Promise.resolve({ docs: [] })
      }
    })

    const cards = await enricher.enrich([serpResults[0]])
    expect(cards[0].pois).toHaveLength(1)
    expect(cards[0].pois[0].name).toBe('Valid')
  })

  it('passes locale to etg-hotels query', async () => {
    await enricher.enrich(serpResults, 'en')
    const findMock = mockPayload.find as ReturnType<typeof vi.fn>

    const hotelsCall = findMock.mock.calls.find(
      (c: unknown[]) => (c[0] as Record<string, unknown>).collection === 'etg-hotels',
    )
    expect(hotelsCall).toBeDefined()
    expect((hotelsCall![0] as Record<string, unknown>).locale).toBe('en')
  })

  it('loads hotels, reviews, poi, and amenity icon collections', async () => {
    await enricher.enrich(serpResults)
    expect(mockPayload.find).toHaveBeenCalledTimes(6)
    expect(mockPayload.findGlobal).toHaveBeenCalledTimes(1)
  })

  // -----------------------------------------------------------------
  // Phase 9.5: images and amenities
  // -----------------------------------------------------------------

  describe('Phase 9.5: images and amenities', () => {
    it('enriches images from imagesExt at 640x400 size', async () => {
      const findMock = mockPayload.find as ReturnType<typeof vi.fn>
      findMock.mockImplementation(({ collection }: { collection: string }) => {
        switch (collection) {
          case 'etg-hotels':
            return Promise.resolve({
              docs: [
                {
                  hid: 12345,
                  name: 'Отель Тест',
                  starRating: 4,
                  address: 'ул. Тестовая 1',
                  kind: 'hotel',
                  latitude: 55.7558,
                  longitude: 37.6173,
                  imagesExt: [
                    { url: 'https://img.example.com/{size}/a.jpg' },
                    { url: 'https://img.example.com/{size}/b.jpg' },
                    { url: 'https://img.example.com/{size}/c.jpg' },
                  ],
                  amenityGroups: [],
                },
              ],
            })
          case 'etg-reviews':
            return Promise.resolve({ docs: [] })
          case 'etg-poi':
            return Promise.resolve({ docs: [] })
          default:
            return Promise.resolve({ docs: [] })
        }
      })

      const cards = await enricher.enrich([serpResults[0]])
      const card = cards[0]

      expect(card.hotel).not.toBeNull()
      expect(card.hotel!.images).toHaveLength(3)
      for (const url of card.hotel!.images) {
        expect(url).toContain('640x400')
        expect(url).not.toContain('{size}')
      }
    })

    it('limits images to 10 maximum', async () => {
      const fifteenImages = Array.from({ length: 15 }, (_, i) => ({
        url: `https://img.example.com/{size}/img${i}.jpg`,
      }))

      const findMock = mockPayload.find as ReturnType<typeof vi.fn>
      findMock.mockImplementation(({ collection }: { collection: string }) => {
        switch (collection) {
          case 'etg-hotels':
            return Promise.resolve({
              docs: [
                {
                  hid: 12345,
                  name: 'Отель Тест',
                  starRating: 4,
                  address: 'ул. Тестовая 1',
                  kind: 'hotel',
                  latitude: 55.7558,
                  longitude: 37.6173,
                  imagesExt: fifteenImages,
                  amenityGroups: [],
                },
              ],
            })
          case 'etg-reviews':
            return Promise.resolve({ docs: [] })
          case 'etg-poi':
            return Promise.resolve({ docs: [] })
          default:
            return Promise.resolve({ docs: [] })
        }
      })

      const cards = await enricher.enrich([serpResults[0]])
      expect(cards[0].hotel!.images).toHaveLength(10)
    })

    it('returns empty images array when imagesExt is null/undefined', async () => {
      const findMock = mockPayload.find as ReturnType<typeof vi.fn>
      findMock.mockImplementation(({ collection }: { collection: string }) => {
        switch (collection) {
          case 'etg-hotels':
            return Promise.resolve({
              docs: [
                {
                  hid: 12345,
                  name: 'Отель Тест',
                  starRating: 4,
                  address: 'ул. Тестовая 1',
                  kind: 'hotel',
                  latitude: 55.7558,
                  longitude: 37.6173,
                  imagesExt: null,
                  amenityGroups: null,
                },
              ],
            })
          case 'etg-reviews':
            return Promise.resolve({ docs: [] })
          case 'etg-poi':
            return Promise.resolve({ docs: [] })
          default:
            return Promise.resolve({ docs: [] })
        }
      })

      const cards = await enricher.enrich([serpResults[0]])
      expect(cards[0].hotel!.images).toEqual([])
    })

    it('resolves deduplicated hotel amenities into records', async () => {
      const findMock = mockPayload.find as ReturnType<typeof vi.fn>
      findMock.mockImplementation(({ collection }: { collection: string }) => {
        switch (collection) {
          case 'etg-hotels':
            return Promise.resolve({
              docs: [
                {
                  hid: 12345,
                  name: 'Отель Тест',
                  starRating: 4,
                  address: 'ул. Тестовая 1',
                  kind: 'hotel',
                  latitude: 55.7558,
                  longitude: 37.6173,
                  imagesExt: [],
                  amenityGroups: [
                    { group_name: 'General', amenities: ['WiFi', 'Parking'] },
                    { group_name: 'Room', amenities: ['TV', 'WiFi'] },
                  ],
                },
              ],
            })
          case 'hotel-amenity-icons':
            return Promise.resolve({
              docs: [
                { code: 'WiFi', label: 'Wi-Fi', icon: { url: 'https://cms.test/wifi.svg' } },
                { code: 'Parking', label: 'Парковка', icon: null },
              ],
            })
          case 'etg-reviews':
            return Promise.resolve({ docs: [] })
          case 'etg-poi':
            return Promise.resolve({ docs: [] })
          default:
            return Promise.resolve({ docs: [] })
        }
      })

      const cards = await enricher.enrich([serpResults[0]])
      expect(cards[0].hotel!.amenities).toEqual([
        amenity('WiFi', 'Wi-Fi', 'https://cms.test/wifi.svg'),
        amenity('Parking', 'Парковка', null),
        amenity('TV', 'TV', null),
      ])
    })

    it('returns empty amenities when amenityGroups is null', async () => {
      const findMock = mockPayload.find as ReturnType<typeof vi.fn>
      findMock.mockImplementation(({ collection }: { collection: string }) => {
        switch (collection) {
          case 'etg-hotels':
            return Promise.resolve({
              docs: [
                {
                  hid: 12345,
                  name: 'Отель Тест',
                  starRating: 4,
                  address: 'ул. Тестовая 1',
                  kind: 'hotel',
                  latitude: 55.7558,
                  longitude: 37.6173,
                  imagesExt: [],
                  amenityGroups: null,
                },
              ],
            })
          case 'etg-reviews':
            return Promise.resolve({ docs: [] })
          case 'etg-poi':
            return Promise.resolve({ docs: [] })
          default:
            return Promise.resolve({ docs: [] })
        }
      })

      const cards = await enricher.enrich([serpResults[0]])
      expect(cards[0].hotel!.amenities).toEqual([])
    })

    it('handles amenityGroups with empty amenities arrays', async () => {
      const findMock = mockPayload.find as ReturnType<typeof vi.fn>
      findMock.mockImplementation(({ collection }: { collection: string }) => {
        switch (collection) {
          case 'etg-hotels':
            return Promise.resolve({
              docs: [
                {
                  hid: 12345,
                  name: 'Отель Тест',
                  starRating: 4,
                  address: 'ул. Тестовая 1',
                  kind: 'hotel',
                  latitude: 55.7558,
                  longitude: 37.6173,
                  imagesExt: [],
                  amenityGroups: [{ group_name: 'Empty', amenities: [] }],
                },
              ],
            })
          case 'etg-reviews':
            return Promise.resolve({ docs: [] })
          case 'etg-poi':
            return Promise.resolve({ docs: [] })
          default:
            return Promise.resolve({ docs: [] })
        }
      })

      const cards = await enricher.enrich([serpResults[0]])
      expect(cards[0].hotel!.amenities).toEqual([])
    })

    it('uses category fallback icon when amenity icon is missing', async () => {
      const findMock = mockPayload.find as ReturnType<typeof vi.fn>
      const findGlobalMock = mockPayload.findGlobal as ReturnType<typeof vi.fn>

      findMock.mockImplementation(({ collection }: { collection: string }) => {
        switch (collection) {
          case 'etg-hotels':
            return Promise.resolve({
              docs: [
                {
                  hid: 12345,
                  name: 'Отель Тест',
                  starRating: 4,
                  address: 'ул. Тестовая 1',
                  kind: 'hotel',
                  latitude: 55.7558,
                  longitude: 37.6173,
                  imagesExt: [],
                  amenityGroups: [{ group_name: 'General', amenities: ['WiFi', 'Parking'] }],
                },
              ],
            })
          case 'hotel-amenity-icons':
            return Promise.resolve({
              docs: [
                { code: 'WiFi', label: 'Wi-Fi', icon: { url: 'https://cms.test/wifi.svg' } },
                { code: 'Parking', label: 'Парковка', icon: null },
              ],
            })
          case 'etg-reviews':
          case 'etg-poi':
            return Promise.resolve({ docs: [] })
          default:
            return Promise.resolve({ docs: [] })
        }
      })

      findGlobalMock.mockResolvedValue({
        amenityDefaultIcons: {
          hotelAmenityDefaultImage: { src: { url: 'https://cms.test/default-hotel.svg' } },
          roomAmenityDefaultImage: { src: null },
          metapolicyDefaultImage: { src: null },
        },
      })

      const cards = await enricher.enrich([serpResults[0]])
      expect(cards[0].hotel!.amenities).toEqual([
        amenity('WiFi', 'Wi-Fi', 'https://cms.test/wifi.svg'),
        amenity('Parking', 'Парковка', 'https://cms.test/default-hotel.svg'),
      ])
    })

    it('uses room and metapolicy fallback icons when explicit icons are missing', async () => {
      const findMock = mockPayload.find as ReturnType<typeof vi.fn>
      const findGlobalMock = mockPayload.findGlobal as ReturnType<typeof vi.fn>

      findMock.mockImplementation(({ collection }: { collection: string }) => {
        switch (collection) {
          case 'etg-hotels':
            return Promise.resolve({
              docs: [
                {
                  hid: 12345,
                  name: 'Отель Тест',
                  starRating: 4,
                  address: 'ул. Тестовая 1',
                  kind: 'hotel',
                  latitude: 55.7558,
                  longitude: 37.6173,
                  imagesExt: [],
                  amenityGroups: [],
                  roomGroups: [{ amenities: ['kettle'] }],
                  metapolicyStruct: { children_not_allowed: true },
                },
              ],
            })
          case 'room-amenity-icons':
            return Promise.resolve({
              docs: [{ code: 'kettle', label: 'Чайник', icon: null }],
            })
          case 'hotel-metapolicy-icons':
            return Promise.resolve({
              docs: [{ code: 'children_not_allowed', label: 'Без детей', icon: null }],
            })
          case 'etg-reviews':
          case 'etg-poi':
            return Promise.resolve({ docs: [] })
          default:
            return Promise.resolve({ docs: [] })
        }
      })

      findGlobalMock.mockResolvedValue({
        amenityDefaultIcons: {
          hotelAmenityDefaultImage: { src: null },
          roomAmenityDefaultImage: { src: { url: 'https://cms.test/default-room.svg' } },
          metapolicyDefaultImage: { src: { url: 'https://cms.test/default-policy.svg' } },
        },
      })

      const cards = await enricher.enrich([serpResults[0]])
      expect(cards[0].hotel!.roomAmenities).toEqual([
        amenity('kettle', 'Чайник', 'https://cms.test/default-room.svg'),
      ])
      expect(cards[0].hotel!.metapolicies).toEqual([
        amenity('children_not_allowed', 'Без детей', 'https://cms.test/default-policy.svg'),
      ])
    })
  })
})
