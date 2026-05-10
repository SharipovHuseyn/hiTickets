// cms/src/integrations/etg/services/hotel-enricher.ts
//
// Enriches SERP search results with static data, reviews, and POI
// from CMS MongoDB collections. Handles package policy enforcement.

import type { Payload } from 'payload'
import type { CmsLocale } from '@/app/api/v1/locale-utils'
import type { HotelSearchResult } from '../providers/hotel/types'

// ---------------------------------------------------------------------------
// Output types
// ---------------------------------------------------------------------------

/** Resolved room amenity with icon URL from CMS */
export interface ResolvedRoomAmenity {
  code: string
  label: string
  iconUrl: string | null
}

/** Resolved hotel metapolicy with icon URL from CMS */
export interface ResolvedMetapolicy {
  code: string
  label: string
  iconUrl: string | null
}

export interface EnrichedHotelStatic {
  hid: number
  etgRegionId: number | null
  name: string | null
  starRating: number | null
  primaryPhoto: string | null
  address: string | null
  kind: string | null
  latitude: number | null
  longitude: number | null
  images: string[] // gallery URLs (size-resolved from imagesExt)
  amenities: string[] // flat deduplicated amenity names (hotel-level)
  roomAmenities: ResolvedRoomAmenity[] // amenities from first room group with resolved icons
  metapolicies: ResolvedMetapolicy[] // resolved metapolicy keys with optional icons
}

export interface EnrichedReviewData {
  averageRating: number | null
  reviewCount: number | null
}

export interface EnrichedPoiItem {
  name: string
  type: string
  distance: number // meters
}

export interface EnrichedHotelRate {
  price: number | null
  currency: string | null
  matchHash: string | null
  bookHash: string | null
  /** When true, this rate cannot be displayed as standalone hotel price */
  isPackage: boolean
  /** Meal type code: 'ro'|'bb'|'hb'|'fb'|'ai' (null if not available in SERP) */
  meal: string | null
  /** True if free cancellation is available */
  freeCancellation: boolean | null
  /** Payment type: 'now' | 'at_property' | null */
  paymentType: string | null
}

export interface EnrichedHotelCard {
  hid: number
  hotel: EnrichedHotelStatic | null
  rate: EnrichedHotelRate
  reviews: EnrichedReviewData
  pois: EnrichedPoiItem[]
}

// ---------------------------------------------------------------------------
// Image helper
// ---------------------------------------------------------------------------

const DEFAULT_PHOTO_SIZE = '240x240'

function resolvePhotoUrl(imagesExt: unknown, size: string = DEFAULT_PHOTO_SIZE): string | null {
  if (!Array.isArray(imagesExt) || imagesExt.length === 0) return null
  const url = (imagesExt[0] as Record<string, unknown>)?.url
  if (typeof url !== 'string') return null
  return url.replace('{size}', size)
}

// ---------------------------------------------------------------------------
// HotelEnricher
// ---------------------------------------------------------------------------

/** Cached amenity icon mapping: code -> { label, iconUrl } */
interface AmenityIconEntry {
  label: string
  iconUrl: string | null
}

interface MetapolicyIconEntry {
  label: string
  iconUrl: string | null
}

export class HotelEnricher {
  private amenityIconsCache: Map<string, AmenityIconEntry> | null = null
  private amenityIconsCacheLocale: CmsLocale | null = null
  private metapolicyIconsCache: Map<string, MetapolicyIconEntry> | null = null
  private metapolicyIconsCacheLocale: CmsLocale | null = null

  constructor(private readonly payload: Payload) {}

  /**
   * Enriches SERP results with static hotel data, reviews, and POI.
   *
   * @param results  - Raw SERP search results from HotelProvider
   * @param locale   - Any supported CMS locale for localized fields
   * @param currency - Requested currency code (from user preferences). ETG converts
   *                   prices but may return original supplier currency_code in response.
   *                   We use the requested currency for consistent display.
   * @returns Enriched hotel cards ready for API response
   */
  async enrich(
    results: HotelSearchResult[],
    locale: CmsLocale = 'ru',
    currency: string = 'RUB',
  ): Promise<EnrichedHotelCard[]> {
    if (results.length === 0) return []

    const hids = results.map((r) => r.hid)

    // Batch lookups in parallel
    const [staticMap, reviewMap, poiMap] = await Promise.all([
      this.fetchStaticData(hids, locale),
      this.fetchReviews(hids),
      this.fetchPois(hids),
    ])

    return results.map((r) => ({
      hid: r.hid,
      hotel: staticMap.get(r.hid) ?? null,
      rate: {
        price: r.isPackage ? null : r.price, // package policy: hide standalone price
        // Use requested currency, not ETG response currency (may differ per supplier)
        currency: r.isPackage ? null : currency,
        matchHash: r.matchHash,
        bookHash: r.bookHash,
        isPackage: r.isPackage,
        // Rate features (null if not available in SERP)
        meal: r.meal ?? null,
        freeCancellation: r.freeCancellation ?? null,
        paymentType: r.paymentType ?? null,
      },
      reviews: reviewMap.get(r.hid) ?? { averageRating: null, reviewCount: null },
      pois: poiMap.get(r.hid) ?? [],
    }))
  }

  // --- Image & amenity helpers ---

  /**
   * Resolve gallery image URLs from imagesExt.
   * @param size - ETG {size} placeholder replacement, e.g. '640x400'
   * @param limit - max number of images to return
   */
  private resolveImageUrls(imagesExt: unknown, size = '640x400', limit = 10): string[] {
    if (!Array.isArray(imagesExt)) return []
    return imagesExt
      .slice(0, limit)
      .map((img: { url?: string }) => img?.url?.replace('{size}', size) ?? null)
      .filter((url): url is string => typeof url === 'string' && url.length > 0)
  }

  /**
   * Flatten amenityGroups into a deduplicated list of amenity names.
   */
  private flattenAmenities(amenityGroups: unknown): string[] {
    if (!Array.isArray(amenityGroups)) return []
    const all: string[] = []
    for (const group of amenityGroups) {
      if (group && Array.isArray(group.amenities)) {
        all.push(...group.amenities)
      }
    }
    return [...new Set(all)]
  }

  /**
   * Extract amenities from the first room group (for search card display).
   * Room groups are Payload blocks with amenities as JSON array.
   * Returns raw codes - use resolveRoomAmenities to get full objects with icons.
   */
  private extractRoomAmenityCodes(roomGroups: unknown): string[] {
    if (!Array.isArray(roomGroups) || roomGroups.length === 0) return []
    const firstRoom = roomGroups[0]
    if (!firstRoom || !Array.isArray(firstRoom.amenities)) return []
    return firstRoom.amenities.filter((a: unknown): a is string => typeof a === 'string')
  }

  /**
   * Resolve room amenity codes to full objects with label and iconUrl.
   * Uses cached mapping from room-amenity-icons collection.
   */
  private resolveRoomAmenities(
    codes: string[],
    iconsMap: Map<string, AmenityIconEntry>,
  ): ResolvedRoomAmenity[] {
    return codes.map((code) => {
      const entry = iconsMap.get(code)
      return {
        code,
        label: entry?.label ?? code,
        iconUrl: entry?.iconUrl ?? null,
      }
    })
  }

  private hasMetapolicyValue(value: unknown): boolean {
    if (value === null || value === undefined) return false
    if (Array.isArray(value)) return value.length > 0
    if (typeof value === 'string') return value.trim().length > 0
    if (typeof value === 'boolean') return value
    if (typeof value === 'number') return true
    if (typeof value === 'object') return Object.keys(value as Record<string, unknown>).length > 0
    return false
  }

  private extractMetapolicyCodes(metapolicyStruct: unknown): string[] {
    if (!metapolicyStruct || typeof metapolicyStruct !== 'object') return []
    const entries = Object.entries(metapolicyStruct as Record<string, unknown>)
    return entries.filter(([, value]) => this.hasMetapolicyValue(value)).map(([key]) => key)
  }

  private resolveMetapolicies(
    codes: string[],
    iconsMap: Map<string, MetapolicyIconEntry>,
  ): ResolvedMetapolicy[] {
    return codes.map((code) => {
      const entry = iconsMap.get(code)
      return {
        code,
        label: entry?.label ?? code,
        iconUrl: entry?.iconUrl ?? null,
      }
    })
  }

  /**
   * Load amenity icons mapping from CMS collection.
   * Caches result per locale for performance.
   * @param locale - Any supported locale code (ru, en, etc.)
   */
  private async loadAmenityIcons(locale: CmsLocale): Promise<Map<string, AmenityIconEntry>> {
    // Return cached if same locale
    if (this.amenityIconsCache && this.amenityIconsCacheLocale === locale) {
      return this.amenityIconsCache
    }

    const result = await this.payload.find({
      collection: 'room-amenity-icons',
      limit: 500, // all icons
      locale, // dynamic locale support (ru, en, future languages)
      depth: 1, // populate icon relation
    })

    const map = new Map<string, AmenityIconEntry>()
    for (const doc of result.docs) {
      const code = doc.code as string
      const label = (doc.label as string) ?? code
      // Icon is a relation to room-amenity-icons-media
      const iconDoc = doc.icon as { url?: string } | null
      const iconUrl = iconDoc?.url ?? null

      map.set(code, { label, iconUrl })
    }

    // Cache it
    this.amenityIconsCache = map
    this.amenityIconsCacheLocale = locale

    return map
  }

  private async loadMetapolicyIcons(locale: CmsLocale): Promise<Map<string, MetapolicyIconEntry>> {
    if (this.metapolicyIconsCache && this.metapolicyIconsCacheLocale === locale) {
      return this.metapolicyIconsCache
    }

    const result = await this.payload.find({
      collection: 'hotel-metapolicy-icons',
      limit: 500,
      locale,
      depth: 1,
    })

    const map = new Map<string, MetapolicyIconEntry>()
    for (const doc of result.docs) {
      const code = doc.code as string
      const label = (doc.label as string) ?? code
      const iconDoc = doc.icon as { url?: string } | null
      const iconUrl = iconDoc?.url ?? null
      map.set(code, { label, iconUrl })
    }

    this.metapolicyIconsCache = map
    this.metapolicyIconsCacheLocale = locale

    return map
  }

  // --- Static hotel data ---

  private async fetchStaticData(
    hids: number[],
    locale: CmsLocale,
  ): Promise<Map<number, EnrichedHotelStatic>> {
    // Load amenity icons mapping (cached)
    const amenityIconsMap = await this.loadAmenityIcons(locale)
    const metapolicyIconsMap = await this.loadMetapolicyIcons(locale)

    const result = await this.payload.find({
      collection: 'etg-hotels',
      where: { hid: { in: hids } },
      limit: hids.length,
      locale, // dynamic locale support
    })

    const map = new Map<number, EnrichedHotelStatic>()
    for (const doc of result.docs) {
      const hid = doc.hid as number
      const roomAmenityCodes = this.extractRoomAmenityCodes(doc.roomGroups)
      const metapolicyCodes = this.extractMetapolicyCodes(doc.metapolicyStruct)
      map.set(hid, {
        hid,
        etgRegionId: (doc.etgRegionId as number) ?? null,
        name: (doc.name as string) ?? null,
        starRating: (doc.starRating as number) ?? null,
        primaryPhoto: resolvePhotoUrl(doc.imagesExt),
        address: (doc.address as string) ?? null,
        kind: (doc.kind as string) ?? null,
        latitude: (doc.latitude as number) ?? null,
        longitude: (doc.longitude as number) ?? null,
        images: this.resolveImageUrls(doc.imagesExt, '640x400', 10),
        amenities: this.flattenAmenities(doc.amenityGroups),
        roomAmenities: this.resolveRoomAmenities(roomAmenityCodes, amenityIconsMap),
        metapolicies: this.resolveMetapolicies(metapolicyCodes, metapolicyIconsMap),
      })
    }

    // Log any hids that were not found in the local DB
    const missingHids = hids.filter((hid) => !map.has(hid))
    if (missingHids.length > 0) {
      console.warn('[HotelEnricher] Hotels not found in local DB (etg-hotels):', missingHids.length)
    }
    console.log(
      `[HotelEnricher] Static data: requested ${hids.length}, found ${map.size}, missing ${missingHids.length}`,
    )

    return map
  }

  // --- Reviews ---

  private async fetchReviews(hids: number[]): Promise<Map<number, EnrichedReviewData>> {
    const result = await this.payload.find({
      collection: 'etg-reviews',
      where: { hid: { in: hids } },
      limit: hids.length,
    })

    const map = new Map<number, EnrichedReviewData>()
    for (const doc of result.docs) {
      const hid = doc.hid as number
      map.set(hid, {
        averageRating: (doc.averageRating as number) ?? null,
        reviewCount: (doc.reviewCount as number) ?? null,
      })
    }
    return map
  }

  // --- POI ---

  private async fetchPois(hids: number[]): Promise<Map<number, EnrichedPoiItem[]>> {
    const result = await this.payload.find({
      collection: 'etg-poi',
      where: { hid: { in: hids } },
      limit: hids.length,
    })

    const map = new Map<number, EnrichedPoiItem[]>()
    for (const doc of result.docs) {
      const hid = doc.hid as number
      const rawPois = doc.pois as unknown
      if (!Array.isArray(rawPois)) {
        map.set(hid, [])
        continue
      }

      const items: EnrichedPoiItem[] = rawPois
        .filter(
          (p: Record<string, unknown>) =>
            typeof p.poi_name === 'string' &&
            typeof p.poi_type === 'string' &&
            typeof p.distance === 'number',
        )
        .map((p: Record<string, unknown>) => ({
          name: p.poi_name as string,
          type: p.poi_type as string,
          distance: p.distance as number,
        }))

      map.set(hid, items)
    }
    return map
  }
}
