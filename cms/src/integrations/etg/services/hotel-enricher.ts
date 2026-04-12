// cms/src/integrations/etg/services/hotel-enricher.ts
//
// Enriches SERP search results with static data, reviews, and POI
// from CMS MongoDB collections. Handles package policy enforcement.

import type { Payload } from 'payload'
import type { HotelSearchResult } from '../providers/hotel/types'

// ---------------------------------------------------------------------------
// Output types
// ---------------------------------------------------------------------------

export interface EnrichedHotelStatic {
  hid: number
  name: string | null
  starRating: number | null
  primaryPhoto: string | null
  address: string | null
  kind: string | null
  latitude: number | null
  longitude: number | null
  images: string[] // gallery URLs (size-resolved from imagesExt)
  amenities: string[] // flat deduplicated amenity names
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

function resolvePhotoUrl(
  imagesExt: unknown,
  size: string = DEFAULT_PHOTO_SIZE,
): string | null {
  if (!Array.isArray(imagesExt) || imagesExt.length === 0) return null
  const url = (imagesExt[0] as Record<string, unknown>)?.url
  if (typeof url !== 'string') return null
  return url.replace('{size}', size)
}

// ---------------------------------------------------------------------------
// HotelEnricher
// ---------------------------------------------------------------------------

export class HotelEnricher {
  constructor(private readonly payload: Payload) {}

  /**
   * Enriches SERP results with static hotel data, reviews, and POI.
   *
   * @param results  - Raw SERP search results from HotelProvider
   * @param locale   - 'ru' | 'en' for localized fields
   * @param currency - Requested currency code (from user preferences). ETG converts
   *                   prices but may return original supplier currency_code in response.
   *                   We use the requested currency for consistent display.
   * @returns Enriched hotel cards ready for API response
   */
  async enrich(
    results: HotelSearchResult[],
    locale: string = 'ru',
    currency: string = 'RUB',
  ): Promise<EnrichedHotelCard[]> {
    if (results.length === 0) return []

    const hids = results.map(r => r.hid)

    // Batch lookups in parallel
    const [staticMap, reviewMap, poiMap] = await Promise.all([
      this.fetchStaticData(hids, locale),
      this.fetchReviews(hids),
      this.fetchPois(hids),
    ])

    return results.map(r => ({
      hid: r.hid,
      hotel: staticMap.get(r.hid) ?? null,
      rate: {
        price: r.isPackage ? null : r.price, // package policy: hide standalone price
        // Use requested currency, not ETG response currency (may differ per supplier)
        currency: r.isPackage ? null : currency,
        matchHash: r.matchHash,
        bookHash: r.bookHash,
        isPackage: r.isPackage,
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
  private resolveImageUrls(
    imagesExt: unknown,
    size = '640x400',
    limit = 10,
  ): string[] {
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

  // --- Static hotel data ---

  private async fetchStaticData(
    hids: number[],
    locale: string,
  ): Promise<Map<number, EnrichedHotelStatic>> {
    const result = await this.payload.find({
      collection: 'etg-hotels',
      where: { hid: { in: hids } },
      limit: hids.length,
      locale: locale as 'ru' | 'en',
    })

    const map = new Map<number, EnrichedHotelStatic>()
    for (const doc of result.docs) {
      const hid = doc.hid as number
      map.set(hid, {
        hid,
        name: (doc.name as string) ?? null,
        starRating: (doc.starRating as number) ?? null,
        primaryPhoto: resolvePhotoUrl(doc.imagesExt),
        address: (doc.address as string) ?? null,
        kind: (doc.kind as string) ?? null,
        latitude: (doc.latitude as number) ?? null,
        longitude: (doc.longitude as number) ?? null,
        images: this.resolveImageUrls(doc.imagesExt, '640x400', 10),
        amenities: this.flattenAmenities(doc.amenityGroups),
      })
    }
    return map
  }

  // --- Reviews ---

  private async fetchReviews(
    hids: number[],
  ): Promise<Map<number, EnrichedReviewData>> {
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

  private async fetchPois(
    hids: number[],
  ): Promise<Map<number, EnrichedPoiItem[]>> {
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
