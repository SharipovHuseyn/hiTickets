/**
 * ETG Affiliate URL Builder
 *
 * Builds Ostrovok.ru affiliate links for SERP and Hotel Page.
 * Spec: .planning/etg-affiliate-spec.md
 */

import {
  ETG_AFFILIATE_SERP_BASE,
  ETG_AFFILIATE_HP_BASE,
  ETG_UTM_MEDIUM,
  ETG_SUPPORTED_LANGS,
  type EtgLang,
} from '../constants';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface GuestRoom {
  adults: number;
  childAges: number[];
}

export interface AffiliateSearchParams {
  /** ETG region_id */
  regionId: number;
  checkin: string;   // 'YYYY-MM-DD'
  checkout: string;  // 'YYYY-MM-DD'
  guests: GuestRoom[];
  currency?: string;
  lang?: string;
  /** Optional attribution string visible in ETG dashboard */
  partnerExtra?: string;
}

export interface AffiliateHotelPageParams {
  /** ETG hotel string ID */
  hotelId: string;
  checkin: string;   // 'YYYY-MM-DD'
  checkout: string;  // 'YYYY-MM-DD'
  guests: GuestRoom[];
  currency?: string;
  lang?: string;
  /** Optional attribution string visible in ETG dashboard */
  partnerExtra?: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Encode rooms/guests into Ostrovok URL format.
 *
 * Examples:
 *   [{ adults: 2, childAges: [] }]                → "2"
 *   [{ adults: 2, childAges: [9] }]               → "2and9"
 *   [{ adults: 2, childAges: [9, 12] }]           → "2and9.12"
 *   [{ adults: 2, childAges: [] }, { adults: 2, childAges: [] }] → "2-2"
 */
export function encodeGuests(rooms: GuestRoom[]): string {
  return rooms
    .map(room => {
      const base = String(room.adults);
      return room.childAges.length > 0
        ? `${base}and${room.childAges.join('.')}`
        : base;
    })
    .join('-');
}

/**
 * Convert ISO date 'YYYY-MM-DD' → Ostrovok format 'DD.MM.YYYY'
 */
export function formatDateForOstrovok(isoDate: string): string {
  const [year, month, day] = isoDate.split('-');
  return `${day}.${month}.${year}`;
}

/**
 * Validate and normalize lang code. Falls back to 'ru' if unsupported.
 */
function normalizeLang(lang?: string): EtgLang {
  if (lang && (ETG_SUPPORTED_LANGS as readonly string[]).includes(lang)) {
    return lang as EtgLang;
  }
  return 'ru';
}

// ---------------------------------------------------------------------------
// URL Builder
// ---------------------------------------------------------------------------

export class AffiliateUrlBuilder {
  constructor(private readonly partnerSlug: string) {
    if (!partnerSlug) {
      throw new Error('AffiliateUrlBuilder: partnerSlug (ETG_MARKER) is required');
    }
  }

  /**
   * Build a SERP affiliate link (hotel search results on Ostrovok).
   */
  buildSerpUrl(params: AffiliateSearchParams): string {
    const url = new URL(ETG_AFFILIATE_SERP_BASE);
    url.searchParams.set('q', String(params.regionId));
    url.searchParams.set('dates', this.formatDates(params.checkin, params.checkout));
    url.searchParams.set('guests', encodeGuests(params.guests));
    if (params.currency) url.searchParams.set('cur', params.currency);
    url.searchParams.set('lang', normalizeLang(params.lang));
    url.searchParams.set('partner_slug', this.partnerSlug);
    url.searchParams.set('utm_medium', ETG_UTM_MEDIUM);
    url.searchParams.set('utm_source', this.partnerSlug);
    if (params.partnerExtra) url.searchParams.set('partner_extra', params.partnerExtra);
    return url.toString();
  }

  /**
   * Build a Hotel Page (HP) affiliate link (specific hotel on Ostrovok).
   */
  buildHotelPageUrl(params: AffiliateHotelPageParams): string {
    // HP URL: https://www.ostrovok.ru/rooms/{hotel_id}/
    const base = `${ETG_AFFILIATE_HP_BASE}${encodeURIComponent(params.hotelId)}/`;
    const url = new URL(base);
    url.searchParams.set('dates', this.formatDates(params.checkin, params.checkout));
    url.searchParams.set('guests', encodeGuests(params.guests));
    if (params.currency) url.searchParams.set('cur', params.currency);
    url.searchParams.set('lang', normalizeLang(params.lang));
    url.searchParams.set('partner_slug', this.partnerSlug);
    url.searchParams.set('utm_medium', ETG_UTM_MEDIUM);
    url.searchParams.set('utm_source', this.partnerSlug);
    if (params.partnerExtra) url.searchParams.set('partner_extra', params.partnerExtra);
    return url.toString();
  }

  private formatDates(checkin: string, checkout: string): string {
    return `${formatDateForOstrovok(checkin)}-${formatDateForOstrovok(checkout)}`;
  }
}
