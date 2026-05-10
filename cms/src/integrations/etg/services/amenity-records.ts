import type { Payload } from 'payload'
import type { CmsLocale } from '@/lib/i18n/cms-locales'

const DEFAULT_MEDIA_PREFIX = 'hitickets/media'

export interface ResolvedAmenity {
  code: string
  label: string
  iconUrl: string | null
}

interface AmenityIconEntry {
  label: string
  iconUrl: string | null
}

interface MediaLike {
  url?: string | null
  filename?: string | null
}

export interface AmenityCategoryFallbackIcons {
  hotel: string | null
  room: string | null
  metapolicy: string | null
}

type AmenityIconCollection =
  | 'hotel-amenity-icons'
  | 'room-amenity-icons'
  | 'hotel-metapolicy-icons'

function ensureTrailingSlash(value: string): string {
  return value.endsWith('/') ? value : `${value}/`
}

function readEnv(name: string): string {
  const value = process.env[name]?.trim()
  if (!value || value === 'undefined' || value === 'null') return ''
  return value
}

function buildStoragePathFromRelativeUrl(rawUrl: string): string {
  const trimmedUrl = rawUrl.trim().replace(/^\/\/+/, '')

  const [pathnamePart, queryString = ''] = trimmedUrl.split('?')
  const pathname = pathnamePart
    .replace(/^\/+/, '')
    .replace(/^api\/media\/file\//, '')
  const params = new URLSearchParams(queryString)
  const prefix = params.get('prefix')?.replace(/^\/+|\/+$/g, '')

  if (!prefix) return pathname
  return pathname ? `${prefix}/${pathname}` : prefix
}

function buildPublicObjectUrl(filename: string): string | null {
  const storageBaseUrl = readEnv('S3_PUBLIC_BASE_URL') || readEnv('PUBLIC_MEDIA_STORAGE_URL') || readEnv('S3_ENDPOINT')
  const bucket = readEnv('S3_BUCKET')

  if (!storageBaseUrl || !bucket) return null

  const normalizedBaseUrl = ensureTrailingSlash(storageBaseUrl)
  const mediaPrefix = (readEnv('S3_MEDIA_PREFIX') || DEFAULT_MEDIA_PREFIX).replace(/^\/+|\/+$/g, '')
  const objectKey = `${mediaPrefix}/${filename}`

  return new URL(`${bucket}/${encodeURIComponent(objectKey)}`, normalizedBaseUrl).toString()
}

function normalizeMediaUrl(media: MediaLike | null | undefined): string | null {
  const rawUrl = typeof media?.url === 'string' ? media.url.trim() : ''
  if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) return rawUrl

  const filename = typeof media?.filename === 'string' ? media.filename.trim() : ''
  if (filename) {
    const publicObjectUrl = buildPublicObjectUrl(filename)
    if (publicObjectUrl) return publicObjectUrl
  }

  const mediaBaseUrl = readEnv('S3_PUBLIC_BASE_URL') || readEnv('PUBLIC_MEDIA_STORAGE_URL') || readEnv('S3_ENDPOINT')

  if (!mediaBaseUrl) return rawUrl || null

  const normalizedBaseUrl = ensureTrailingSlash(mediaBaseUrl)

  if (rawUrl) {
    return new URL(buildStoragePathFromRelativeUrl(rawUrl), normalizedBaseUrl).toString()
  }

  if (!filename) return null

  const mediaPrefix = (readEnv('S3_MEDIA_PREFIX') || DEFAULT_MEDIA_PREFIX).replace(/^\/+|\/+$/g, '')
  return new URL(`${mediaPrefix}/${filename}`, normalizedBaseUrl).toString()
}

export async function loadAmenityIcons(
  payload: Payload,
  collection: AmenityIconCollection,
  locale: CmsLocale,
): Promise<Map<string, AmenityIconEntry>> {
  const result = await payload.find({
    collection,
    limit: 500,
    locale,
    depth: 1,
  })

  const map = new Map<string, AmenityIconEntry>()
  for (const doc of result.docs) {
    const code = doc.code as string
    const label = (doc.label as string) ?? code
    const iconDoc = doc.icon as MediaLike | null
    map.set(code, {
      label,
      iconUrl: normalizeMediaUrl(iconDoc),
    })
  }

  return map
}

function extractGlobalImageUrl(value: unknown): string | null {
  if (!value || typeof value !== 'object') return null

  const src = (value as { src?: unknown }).src
  if (!src || typeof src !== 'object') return null

  return normalizeMediaUrl(src as MediaLike)
}

export async function loadAmenityFallbackIcons(
  payload: Payload,
  locale: CmsLocale,
): Promise<AmenityCategoryFallbackIcons> {
  const globalDoc = await payload.findGlobal({
    slug: 'site-globals',
    locale,
    depth: 1,
  })

  const defaults = (globalDoc as { amenityDefaultIcons?: Record<string, unknown> | null })
    .amenityDefaultIcons

  return {
    hotel: extractGlobalImageUrl(defaults?.hotelAmenityDefaultImage),
    room: extractGlobalImageUrl(defaults?.roomAmenityDefaultImage),
    metapolicy: extractGlobalImageUrl(defaults?.metapolicyDefaultImage),
  }
}

export function extractHotelAmenityCodes(amenityGroups: unknown): string[] {
  if (!Array.isArray(amenityGroups)) return []

  const codes: string[] = []
  for (const group of amenityGroups) {
    if (!group || typeof group !== 'object') continue
    const amenities = (group as { amenities?: unknown }).amenities
    if (!Array.isArray(amenities)) continue
    codes.push(...amenities.filter((amenity): amenity is string => typeof amenity === 'string'))
  }

  return [...new Set(codes)]
}

export function extractRoomAmenityCodes(roomGroups: unknown): string[] {
  if (!Array.isArray(roomGroups) || roomGroups.length === 0) return []
  const firstRoom = roomGroups[0]
  if (!firstRoom || !Array.isArray((firstRoom as { amenities?: unknown }).amenities)) return []

  return (firstRoom as { amenities: unknown[] }).amenities.filter(
    (amenity): amenity is string => typeof amenity === 'string',
  )
}

function hasMetapolicyValue(value: unknown): boolean {
  if (value === null || value === undefined) return false
  if (Array.isArray(value)) return value.length > 0
  if (typeof value === 'string') return value.trim().length > 0
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return true
  if (typeof value === 'object') return Object.keys(value as Record<string, unknown>).length > 0
  return false
}

export function extractMetapolicyCodes(metapolicyStruct: unknown): string[] {
  if (!metapolicyStruct || typeof metapolicyStruct !== 'object') return []
  return Object.entries(metapolicyStruct as Record<string, unknown>)
    .filter(([, value]) => hasMetapolicyValue(value))
    .map(([key]) => key)
}

export function resolveAmenities(
  codes: string[],
  iconsMap: Map<string, AmenityIconEntry>,
  fallbackIconUrl: string | null = null,
): ResolvedAmenity[] {
  return codes.map((code) => {
    const entry = iconsMap.get(code)
    return {
      code,
      label: entry?.label ?? code,
      iconUrl: entry?.iconUrl ?? fallbackIconUrl,
    }
  })
}
