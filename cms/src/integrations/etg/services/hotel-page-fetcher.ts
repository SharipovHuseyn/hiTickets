/**
 * HotelPageFetcher
 *
 * Fetches all CMS data (hotel doc, reviews, POIs) needed to build
 * a full hotel detail page, and transforms it into CmsHotelStatic.
 *
 * Spec: .planning/phases/phase-09.5-backend-enrichment.md
 */

import { getPayload } from 'payload'
import config from '@payload-config'
import type { CmsLocale } from '@/lib/i18n/cms-locales'
import {
  extractHotelAmenityCodes,
  loadAmenityFallbackIcons,
  loadAmenityIcons,
  resolveAmenities,
} from './amenity-records'
import type {
  CmsHotelStatic,
  DescriptionSection,
  HotelReview,
  PoiItem,
  RoomGroupInfo,
} from './hotel-page-merger'

// ---------------------------------------------------------------------------
// Image helpers
// ---------------------------------------------------------------------------

/** Resolve gallery image URLs from imagesExt. */
function resolveImageUrls(
  imagesExt: unknown,
  size = '1024x768',
  limit = 10,
): string[] {
  if (!Array.isArray(imagesExt)) return []
  return imagesExt
    .slice(0, limit)
    .map((img: { url?: string }) => img?.url?.replace('{size}', size) ?? null)
    .filter((url): url is string => typeof url === 'string' && url.length > 0)
}

/** Resolve primary photo (first image, small size). */
function resolvePrimaryPhoto(imagesExt: unknown, size = '240x240'): string | null {
  if (!Array.isArray(imagesExt) || imagesExt.length === 0) return null
  const url = (imagesExt[0] as Record<string, unknown>)?.url
  if (typeof url !== 'string') return null
  return url.replace('{size}', size)
}

// ---------------------------------------------------------------------------
// Data transformers
// ---------------------------------------------------------------------------

/** Transform raw description struct to DescriptionSection[]. */
function transformDescription(descriptionStruct: unknown): DescriptionSection[] {
  if (!Array.isArray(descriptionStruct)) return []
  return descriptionStruct
    .filter(
      (s): s is { title: string; paragraphs: string[] } =>
        !!s && typeof s.title === 'string' && Array.isArray(s.paragraphs),
    )
    .map(s => ({ title: s.title, paragraphs: s.paragraphs }))
}

/**
 * Transform raw ETG reviews to HotelReview[].
 * IMPORTANT: Filter out TripAdvisor reviews (source === 'tripadvisor')
 * per ETG compliance requirements.
 */
function transformReviews(rawReviews: unknown): HotelReview[] {
  if (!Array.isArray(rawReviews)) return []
  return rawReviews
    .filter((r: Record<string, unknown>) => {
      if (!r || typeof r !== 'object') return false
      // Filter out TripAdvisor reviews per ETG compliance
      if (typeof r.source === 'string' && r.source.toLowerCase() === 'tripadvisor') return false
      // Must have at least some text
      const plus = typeof r.review_plus === 'string' ? r.review_plus : ''
      const minus = typeof r.review_minus === 'string' ? r.review_minus : ''
      return (plus + minus).length > 0
    })
    .map((r: Record<string, unknown>) => {
      const plus = typeof r.review_plus === 'string' ? r.review_plus : ''
      const minus = typeof r.review_minus === 'string' ? r.review_minus : ''
      const text = [plus, minus].filter(Boolean).join('\n\n')
      return {
        author: typeof r.author === 'string' ? r.author : null,
        date: typeof r.created === 'string' ? r.created : null,
        rating: typeof r.rating === 'number' ? r.rating : null,
        text,
      }
    })
}

/** Transform raw ETG POI items to PoiItem[]. */
function transformPois(rawPois: unknown): PoiItem[] {
  if (!Array.isArray(rawPois)) return []
  return rawPois
    .filter(
      (p: Record<string, unknown>) =>
        p &&
        typeof p === 'object' &&
        typeof p.poi_name === 'string' &&
        typeof p.poi_type === 'string' &&
        typeof p.distance === 'number',
    )
    .map((p: Record<string, unknown>) => ({
      name: p.poi_name as string,
      type: p.poi_type as string,
      subtype: typeof p.poi_subtype === 'string' ? p.poi_subtype : null,
      distance: p.distance as number,
    }))
}

/** Transform CMS room group blocks to RoomGroupInfo[]. */
function transformRoomGroups(roomGroups: unknown): RoomGroupInfo[] {
  if (!Array.isArray(roomGroups)) return []
  return roomGroups
    .filter(
      (rg: Record<string, unknown>) =>
        rg && typeof rg === 'object' && typeof rg.roomGroupId === 'number',
    )
    .map((rg: Record<string, unknown>) => ({
      id: rg.roomGroupId as number,
      name: typeof rg.name === 'string' ? rg.name : '',
      images: resolveImageUrls(rg.imagesExt, '640x400', 5),
      amenities: Array.isArray(rg.amenities) ? (rg.amenities as string[]) : [],
    }))
}

// ---------------------------------------------------------------------------
// City code resolver (from region → city)
// ---------------------------------------------------------------------------

async function resolveCityCode(etgRegionId: number | null | undefined): Promise<string | null> {
  if (!etgRegionId) return null
  const payload = await getPayload({ config })
  const cityResult = await payload.find({
    collection: 'cities',
    where: { etgRegionId: { equals: etgRegionId } },
    limit: 1,
    select: { iataCode: true } as Record<string, unknown>,
  })
  return (cityResult.docs[0] as unknown as Record<string, unknown>)?.iataCode as string ?? null
}

// ---------------------------------------------------------------------------
// Main fetcher
// ---------------------------------------------------------------------------

export class HotelPageFetcher {
  /**
   * Fetch all CMS data for a hotel and transform it into CmsHotelStatic.
   * Returns null if the hotel is not found.
   */
  async fetch(hid: string, locale: CmsLocale): Promise<CmsHotelStatic | null> {
    const payload = await getPayload({ config })
    const numericHid = parseInt(hid, 10)
    if (isNaN(numericHid)) return null

    // Fetch hotel doc, reviews, and POIs in parallel
    const [hotelResult, reviewResult, poiResult, hotelAmenityIcons, fallbackIcons] = await Promise.all([
      payload.find({
        collection: 'etg-hotels',
        where: { hid: { equals: numericHid } },
        limit: 1,
        locale,
      }),
      payload.find({
        collection: 'etg-reviews',
        where: { hid: { equals: numericHid } },
        limit: 1,
      }),
      payload.find({
        collection: 'etg-poi',
        where: { hid: { equals: numericHid } },
        limit: 1,
      }),
      loadAmenityIcons(payload, 'hotel-amenity-icons', locale),
      loadAmenityFallbackIcons(payload, locale),
    ])

    const hotel = hotelResult.docs[0]
    if (!hotel) return null

    // Type-safe field extraction (Payload stores JSON fields as unknown)
    const doc = hotel as unknown as Record<string, unknown>
    const reviewDoc = (reviewResult.docs[0] as unknown as Record<string, unknown>) ?? {}
    const poiDoc = (poiResult.docs[0] as unknown as Record<string, unknown>) ?? {}

    // Resolve city code from ETG region ID
    const cityCode = await resolveCityCode(doc.etgRegionId as number | null)

    return {
      hid,
      name: typeof doc.name === 'string' ? doc.name : null,
      starRating: typeof doc.starRating === 'number' ? doc.starRating : null,
      primaryPhoto: resolvePrimaryPhoto(doc.imagesExt),
      cityCode,
      images: resolveImageUrls(doc.imagesExt, '1024x768', 10),
      address: typeof doc.address === 'string' ? doc.address : '',
      kind: typeof doc.kind === 'string' ? doc.kind : '',
      description: transformDescription(doc.descriptionStruct),
      amenities: resolveAmenities(
        extractHotelAmenityCodes(doc.amenityGroups),
        hotelAmenityIcons,
        fallbackIcons.hotel,
      ),
      checkInTime: typeof doc.checkInTime === 'string' ? doc.checkInTime : null,
      checkOutTime: typeof doc.checkOutTime === 'string' ? doc.checkOutTime : null,
      latitude: typeof doc.latitude === 'number' ? doc.latitude : 0,
      longitude: typeof doc.longitude === 'number' ? doc.longitude : 0,
      reviews: transformReviews(reviewDoc.reviews),
      pois: transformPois(poiDoc.pois),
      roomGroups: transformRoomGroups(doc.roomGroups),
    }
  }
}
