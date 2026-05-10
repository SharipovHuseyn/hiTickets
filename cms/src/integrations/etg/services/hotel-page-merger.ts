/**
 * HotelPageMerger
 *
 * Merges:
 *  - ETG Hotel Page result (live rates, book_hash)
 *  - Static hotel data from CMS MongoDB
 * And builds the affiliate URL for the booking CTA.
 *
 * Spec: .planning/phases/phase-09-hotel-page-api.md
 */

import { AffiliateUrlBuilder, type GuestRoom } from '../utils/affiliate-url-builder';
import type { HotelPageResult, NormalizedRate } from '../providers/hotel/types';
import type { ResolvedAmenity } from './amenity-records';

// ---------------------------------------------------------------------------
// Domain types
// ---------------------------------------------------------------------------

/** Structured hotel description block */
export interface DescriptionSection {
  title: string;
  paragraphs: string[];
}

/** Individual hotel review (render with data-noindex) */
export interface HotelReview {
  author: string | null;
  date: string | null;
  rating: number | null;
  text: string;
}

/** Point of interest near the hotel */
export interface PoiItem {
  name: string;
  type: string;
  subtype: string | null;
  distance: number;
}

/** Room group information */
export interface RoomGroupInfo {
  id: number;
  name: string;
  images: string[];
  amenities: string[];
}

// ---------------------------------------------------------------------------
// Input types
// ---------------------------------------------------------------------------

export interface CmsHotelStatic {
  hid: string;
  name: string | null;
  starRating: number | null;
  primaryPhoto: string | null;
  /** Optional: used as partner_extra attribution */
  cityCode?: string | null;
  images: string[];
  address: string;
  kind: string;
  description: DescriptionSection[];
  amenities: ResolvedAmenity[];
  checkInTime: string | null;
  checkOutTime: string | null;
  latitude: number;
  longitude: number;
  reviews: HotelReview[];
  pois: PoiItem[];
  roomGroups: RoomGroupInfo[];
}

export interface MergeContext {
  checkin: string;   // 'YYYY-MM-DD'
  checkout: string;  // 'YYYY-MM-DD'
  guests: GuestRoom[];
  currency: string;
  locale: string;
}

// ---------------------------------------------------------------------------
// Output types
// ---------------------------------------------------------------------------

export interface MergedRate extends NormalizedRate {
  /** Rate is package-only — price must not be shown separately from the package */
  isPackage: boolean;
}

export interface HotelPageMerged {
  hid: string;
  name: string | null;
  starRating: number | null;
  primaryPhoto: string | null;
  soldOut: boolean;
  rates: MergedRate[];
  /** Deep-link to Ostrovok hotel page with pre-filled search params */
  affiliateUrl: string;
  /**
   * book_hash from the cheapest non-package rate (null if sold-out or package-only).
   * Preserved for future prebook-from-search flow.
   */
  bookHash: string | null;
  images: string[];
  address: string;
  kind: string;
  description: DescriptionSection[];
  amenities: ResolvedAmenity[];
  checkInTime: string | null;
  checkOutTime: string | null;
  latitude: number;
  longitude: number;
  reviews: HotelReview[];
  pois: PoiItem[];
  roomGroups: RoomGroupInfo[];
}

// ---------------------------------------------------------------------------
// Merger
// ---------------------------------------------------------------------------

export class HotelPageMerger {
  constructor(private readonly urlBuilder: AffiliateUrlBuilder) {}

  merge(
    hp: HotelPageResult,
    cms: CmsHotelStatic,
    ctx: MergeContext,
  ): HotelPageMerged {
    // Enrich rates — HP response does not include is_package on rates level;
    // it exists only at the SERP level. We preserve it from SERP context when
    // available. For now all HP rates are non-package (they belong to the hid).
    const enrichedRates: MergedRate[] = hp.rates.map(rate => ({
      ...rate,
      isPackage: false, // ETG HP rates are not package-only by spec
    }));

    // Pick the cheapest visible (non-package) rate for primary bookHash
    const cheapestRate = enrichedRates
      .filter(r => !r.isPackage && r.bookHash)
      .sort((a, b) => a.price - b.price)[0] ?? null;

    const affiliateUrl = this.urlBuilder.buildHotelPageUrl({
      hotelId: hp.hid,
      checkin: ctx.checkin,
      checkout: ctx.checkout,
      guests: ctx.guests,
      currency: ctx.currency,
      lang: ctx.locale,
      partnerExtra: cms.cityCode ? `hp_${cms.cityCode}` : `hp_${hp.hid}`,
    });

    return {
      hid: hp.hid,
      name: cms.name,
      starRating: cms.starRating,
      primaryPhoto: cms.primaryPhoto,
      soldOut: hp.soldOut,
      rates: enrichedRates,
      affiliateUrl,
      bookHash: cheapestRate?.bookHash ?? null,
      // Rich hotel data pass-through
      images: cms.images,
      address: cms.address,
      kind: cms.kind,
      description: cms.description,
      amenities: cms.amenities,
      checkInTime: cms.checkInTime,
      checkOutTime: cms.checkOutTime,
      latitude: cms.latitude,
      longitude: cms.longitude,
      reviews: cms.reviews,
      pois: cms.pois,
      roomGroups: cms.roomGroups,
    };
  }
}
