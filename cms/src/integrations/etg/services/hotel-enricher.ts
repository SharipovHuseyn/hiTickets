// cms/src/integrations/etg/services/hotel-enricher.ts
//
// Enriches SERP search results with static data, reviews, and POI
// from CMS MongoDB collections. Handles package policy enforcement.

import type { Payload } from 'payload'
import type { CmsLocale } from '@/app/api/v1/locale-utils'
import type { HotelSearchResult } from '../providers/hotel/types'
import {
  extractHotelAmenityCodes,
  extractMetapolicyCodes,
  extractRoomAmenityCodes,
  loadAmenityFallbackIcons,
  loadAmenityIcons,
  resolveAmenities,
  type AmenityCategoryFallbackIcons,
  type ResolvedAmenity,
} from './amenity-records'

// ---------------------------------------------------------------------------
// Output types
// ---------------------------------------------------------------------------

export type ResolvedRoomAmenity = ResolvedAmenity
export type ResolvedMetapolicy = ResolvedAmenity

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
  amenities: ResolvedAmenity[] // hotel-level amenities with localized labels/icons
  roomAmenities: ResolvedAmenity[] // amenities from first room group with resolved icons
  metapolicies: ResolvedAmenity[] // resolved metapolicy keys with optional icons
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

export class HotelEnricher {
  private hotelAmenityIconsCache: Map<string, { label: string; iconUrl: string | null }> | null = null
  private hotelAmenityIconsCacheLocale: CmsLocale | null = null
  private roomAmenityIconsCache: Map<string, { label: string; iconUrl: string | null }> | null = null
  private roomAmenityIconsCacheLocale: CmsLocale | null = null
  private metapolicyIconsCache: Map<string, { label: string; iconUrl: string | null }> | null = null
  private metapolicyIconsCacheLocale: CmsLocale | null = null
  private amenityFallbackIconsCache: AmenityCategoryFallbackIcons | null = null
  private amenityFallbackIconsCacheLocale: CmsLocale | null = null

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

  private async loadHotelAmenityIcons(
    locale: CmsLocale,
  ): Promise<Map<string, { label: string; iconUrl: string | null }>> {
    if (this.hotelAmenityIconsCache && this.hotelAmenityIconsCacheLocale === locale) {
      return this.hotelAmenityIconsCache
    }

    const map = await loadAmenityIcons(this.payload, 'hotel-amenity-icons', locale)
    this.hotelAmenityIconsCache = map
    this.hotelAmenityIconsCacheLocale = locale

    return map
  }

  private async loadRoomAmenityIcons(
    locale: CmsLocale,
  ): Promise<Map<string, { label: string; iconUrl: string | null }>> {
    if (this.roomAmenityIconsCache && this.roomAmenityIconsCacheLocale === locale) {
      return this.roomAmenityIconsCache
    }

    const map = await loadAmenityIcons(this.payload, 'room-amenity-icons', locale)
    this.roomAmenityIconsCache = map
    this.roomAmenityIconsCacheLocale = locale

    return map
  }

  private async loadMetapolicyIcons(
    locale: CmsLocale,
  ): Promise<Map<string, { label: string; iconUrl: string | null }>> {
    if (this.metapolicyIconsCache && this.metapolicyIconsCacheLocale === locale) {
      return this.metapolicyIconsCache
    }

    const map = await loadAmenityIcons(this.payload, 'hotel-metapolicy-icons', locale)

    this.metapolicyIconsCache = map
    this.metapolicyIconsCacheLocale = locale

    return map
  }

  private async loadFallbackIcons(locale: CmsLocale): Promise<AmenityCategoryFallbackIcons> {
    if (this.amenityFallbackIconsCache && this.amenityFallbackIconsCacheLocale === locale) {
      return this.amenityFallbackIconsCache
    }

    const icons = await loadAmenityFallbackIcons(this.payload, locale)
    this.amenityFallbackIconsCache = icons
    this.amenityFallbackIconsCacheLocale = locale

    return icons
  }

  // --- Static hotel data ---

  private async fetchStaticData(
    hids: number[],
    locale: CmsLocale,
  ): Promise<Map<number, EnrichedHotelStatic>> {
    const [hotelAmenityIconsMap, roomAmenityIconsMap, metapolicyIconsMap, fallbackIcons] = await Promise.all([
      this.loadHotelAmenityIcons(locale),
      this.loadRoomAmenityIcons(locale),
      this.loadMetapolicyIcons(locale),
      this.loadFallbackIcons(locale),
    ])

    const result = await this.payload.find({
      collection: 'etg-hotels',
      where: { hid: { in: hids } },
      limit: hids.length,
      locale, // dynamic locale support
    })

    const map = new Map<number, EnrichedHotelStatic>()
    for (const doc of result.docs) {
      const hid = doc.hid as number
      const hotelAmenityCodes = extractHotelAmenityCodes(doc.amenityGroups)
      const roomAmenityCodes = extractRoomAmenityCodes(doc.roomGroups)
      const metapolicyCodes = extractMetapolicyCodes(doc.metapolicyStruct)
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
        amenities: resolveAmenities(hotelAmenityCodes, hotelAmenityIconsMap, fallbackIcons.hotel),
        roomAmenities: resolveAmenities(roomAmenityCodes, roomAmenityIconsMap, fallbackIcons.room),
        metapolicies: resolveAmenities(
          metapolicyCodes,
          metapolicyIconsMap,
          fallbackIcons.metapolicy,
        ),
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
