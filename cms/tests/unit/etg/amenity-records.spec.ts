import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  loadAmenityFallbackIcons,
  loadAmenityIcons,
} from '../../../src/integrations/etg/services/amenity-records'

function createMockPayload() {
  return {
    find: vi.fn(),
    findGlobal: vi.fn(),
  } as unknown as import('payload').Payload
}

  const ORIGINAL_ENV = {
  S3_PUBLIC_BASE_URL: process.env.S3_PUBLIC_BASE_URL,
  PUBLIC_MEDIA_STORAGE_URL: process.env.PUBLIC_MEDIA_STORAGE_URL,
  S3_ENDPOINT: process.env.S3_ENDPOINT,
  S3_BUCKET: process.env.S3_BUCKET,
  S3_MEDIA_PREFIX: process.env.S3_MEDIA_PREFIX,
}

afterEach(() => {
  process.env.S3_PUBLIC_BASE_URL = ORIGINAL_ENV.S3_PUBLIC_BASE_URL
  process.env.PUBLIC_MEDIA_STORAGE_URL = ORIGINAL_ENV.PUBLIC_MEDIA_STORAGE_URL
  process.env.S3_ENDPOINT = ORIGINAL_ENV.S3_ENDPOINT
  process.env.S3_BUCKET = ORIGINAL_ENV.S3_BUCKET
  process.env.S3_MEDIA_PREFIX = ORIGINAL_ENV.S3_MEDIA_PREFIX
})

describe('amenity-records media URL normalization', () => {
  it('keeps absolute icon URLs unchanged', async () => {
    const payload = createMockPayload()
    const findMock = payload.find as ReturnType<typeof vi.fn>

    findMock.mockResolvedValue({
      docs: [{ code: 'wifi', label: 'Wi-Fi', icon: { url: 'https://cdn.test/wifi.svg' } }],
    })

    const icons = await loadAmenityIcons(payload, 'hotel-amenity-icons', 'ru')
    expect(icons.get('wifi')).toEqual({
      label: 'Wi-Fi',
      iconUrl: 'https://cdn.test/wifi.svg',
    })
  })

  it('builds absolute icon URL from relative storage path', async () => {
    process.env.S3_PUBLIC_BASE_URL = 'https://storage.example.com'
    process.env.S3_BUCKET = 'example-bucket'

    const payload = createMockPayload()
    const findMock = payload.find as ReturnType<typeof vi.fn>

    findMock.mockResolvedValue({
      docs: [{ code: 'wifi', label: 'Wi-Fi', icon: { filename: 'wifi.svg', url: '/hitickets/media/wifi.svg' } }],
    })

    const icons = await loadAmenityIcons(payload, 'hotel-amenity-icons', 'ru')
    expect(icons.get('wifi')).toEqual({
      label: 'Wi-Fi',
      iconUrl: 'https://storage.example.com/example-bucket/hitickets%2Fmedia%2Fwifi.svg',
    })
  })

  it('builds absolute icon URL from adapter url with prefix query param', async () => {
    process.env.S3_PUBLIC_BASE_URL = 'https://storage.example.com'
    process.env.S3_BUCKET = 'example-bucket'

    const payload = createMockPayload()
    const findMock = payload.find as ReturnType<typeof vi.fn>

    findMock.mockResolvedValue({
      docs: [{ code: 'wifi', label: 'Wi-Fi', icon: { filename: 'wifi.svg', url: 'wifi.svg?prefix=hitickets%2Fmedia' } }],
    })

    const icons = await loadAmenityIcons(payload, 'hotel-amenity-icons', 'ru')
    expect(icons.get('wifi')).toEqual({
      label: 'Wi-Fi',
      iconUrl: 'https://storage.example.com/example-bucket/hitickets%2Fmedia%2Fwifi.svg',
    })
  })

  it('builds absolute icon URL from cms media file route with prefix query param', async () => {
    process.env.S3_PUBLIC_BASE_URL = 'https://storage.example.com'
    process.env.S3_BUCKET = 'example-bucket'

    const payload = createMockPayload()
    const findMock = payload.find as ReturnType<typeof vi.fn>

    findMock.mockResolvedValue({
      docs: [
        {
          code: 'wifi',
          label: 'Wi-Fi',
          icon: { filename: 'wifi.svg', url: 'api/media/file/wifi.svg?prefix=hitickets%2Fmedia' },
        },
      ],
    })

    const icons = await loadAmenityIcons(payload, 'hotel-amenity-icons', 'ru')
    expect(icons.get('wifi')).toEqual({
      label: 'Wi-Fi',
      iconUrl: 'https://storage.example.com/example-bucket/hitickets%2Fmedia%2Fwifi.svg',
    })
  })

  it('builds absolute fallback icon URL from filename when url is missing', async () => {
    process.env.S3_PUBLIC_BASE_URL = 'https://storage.example.com'
    process.env.S3_BUCKET = 'example-bucket'
    process.env.S3_MEDIA_PREFIX = 'hitickets/media'

    const payload = createMockPayload()
    const findGlobalMock = payload.findGlobal as ReturnType<typeof vi.fn>

    findGlobalMock.mockResolvedValue({
      amenityDefaultIcons: {
        hotelAmenityDefaultImage: { src: { filename: 'hotel-default.svg' } },
        roomAmenityDefaultImage: { src: null },
        metapolicyDefaultImage: { src: { filename: 'policy-default.svg' } },
      },
    })

    const icons = await loadAmenityFallbackIcons(payload, 'ru')
    expect(icons).toEqual({
      hotel: 'https://storage.example.com/example-bucket/hitickets%2Fmedia%2Fhotel-default.svg',
      room: null,
      metapolicy: 'https://storage.example.com/example-bucket/hitickets%2Fmedia%2Fpolicy-default.svg',
    })
  })
})
