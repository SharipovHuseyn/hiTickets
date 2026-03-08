/**
 * ETG (Ostrovok / worldota) integration constants.
 *
 * Affiliate link spec: .planning/etg-affiliate-spec.md
 * Integration model: affiliate links only — no booking flow.
 */

// ---------------------------------------------------------------------------
// Sandbox test hotels
// Use these IDs for ALL development and integration testing. Never use real
// hotel IDs in sandbox — they don't behave predictably.
// ---------------------------------------------------------------------------

/** Full-featured test hotel: includes all tax types, board types, and both
 *  refundable and non-refundable cancellation policies. Use for most tests. */
export const ETG_TEST_HOTEL_ID = 'test_hotel';

/** Same as ETG_TEST_HOTEL_ID but named to avoid accidental booking confirmation. */
export const ETG_TEST_HOTEL_DO_NOT_BOOK = 'test_hotel_do_not_book';

// ---------------------------------------------------------------------------
// Affiliate link base URLs (Ostrovok brand)
// Full spec: .planning/etg-affiliate-spec.md
// Phase 8 builds the full URL builder on top of these constants.
// ---------------------------------------------------------------------------

/** Base URL for SERP (Search Results Page) affiliate links.
 *  Append `?q={region_id}&...` for a dateful link.
 *  Append `?q={region_id}` only for a dateless brand link. */
export const ETG_AFFILIATE_SERP_BASE = 'https://www.ostrovok.ru/hotels/';

/** Base URL for Hotel Page (HP) affiliate links.
 *  Full path: `${ETG_AFFILIATE_HP_BASE}{hotel_id}/`
 *  Append query params for a dateful link; omit for a dateless brand link. */
export const ETG_AFFILIATE_HP_BASE = 'https://www.ostrovok.ru/rooms/';

/** utm_medium value — always 'partners', never change. */
export const ETG_UTM_MEDIUM = 'partners';

// ---------------------------------------------------------------------------
// Supported search languages
// ---------------------------------------------------------------------------

/** Languages accepted by the Ostrovok affiliate link `lang` parameter. */
export const ETG_SUPPORTED_LANGS = [
  'ar', 'bg', 'cs', 'de', 'el', 'en', 'es', 'fr',
  'hu', 'it', 'pl', 'pt', 'pt_PT', 'ro', 'ru',
  'sq', 'sr', 'tr', 'zh_CN',
] as const;

export type EtgLang = (typeof ETG_SUPPORTED_LANGS)[number];
