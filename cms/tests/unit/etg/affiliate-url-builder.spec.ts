// cms/tests/unit/etg/affiliate-url-builder.spec.ts
import { describe, it, expect } from 'vitest';
import {
  encodeGuests,
  formatDateForOstrovok,
  AffiliateUrlBuilder,
  type GuestRoom,
} from '@/integrations/etg/utils/affiliate-url-builder';

// ---------------------------------------------------------------------------
// encodeGuests()
// ---------------------------------------------------------------------------

describe('encodeGuests', () => {
  it('encodes single room with adults only', () => {
    const rooms: GuestRoom[] = [{ adults: 2, childAges: [] }];
    expect(encodeGuests(rooms)).toBe('2');
  });

  it('encodes single room with 1 child', () => {
    const rooms: GuestRoom[] = [{ adults: 2, childAges: [9] }];
    expect(encodeGuests(rooms)).toBe('2and9');
  });

  it('encodes single room with 2 children', () => {
    const rooms: GuestRoom[] = [{ adults: 2, childAges: [9, 12] }];
    expect(encodeGuests(rooms)).toBe('2and9.12');
  });

  it('encodes two rooms with adults only', () => {
    const rooms: GuestRoom[] = [
      { adults: 2, childAges: [] },
      { adults: 2, childAges: [] },
    ];
    expect(encodeGuests(rooms)).toBe('2-2');
  });

  it('encodes two rooms where one has children', () => {
    const rooms: GuestRoom[] = [
      { adults: 2, childAges: [9] },
      { adults: 3, childAges: [] },
    ];
    expect(encodeGuests(rooms)).toBe('2and9-3');
  });
});

// ---------------------------------------------------------------------------
// formatDateForOstrovok()
// ---------------------------------------------------------------------------

describe('formatDateForOstrovok', () => {
  it('converts 2026-06-01 to 01.06.2026', () => {
    expect(formatDateForOstrovok('2026-06-01')).toBe('01.06.2026');
  });

  it('converts 2026-12-25 to 25.12.2026', () => {
    expect(formatDateForOstrovok('2026-12-25')).toBe('25.12.2026');
  });
});

// ---------------------------------------------------------------------------
// AffiliateUrlBuilder
// ---------------------------------------------------------------------------

describe('AffiliateUrlBuilder', () => {
  const SLUG = 'ramis-test';

  describe('constructor', () => {
    it('throws when partnerSlug is empty string', () => {
      expect(() => new AffiliateUrlBuilder('')).toThrow(
        'AffiliateUrlBuilder: partnerSlug (ETG_MARKER) is required',
      );
    });

    it('creates instance with valid slug', () => {
      expect(() => new AffiliateUrlBuilder(SLUG)).not.toThrow();
    });
  });

  // Common test fixtures
  const baseParams = {
    checkin: '2026-06-01',
    checkout: '2026-06-07',
    guests: [{ adults: 2, childAges: [] }] as GuestRoom[],
  };

  // -----------------------------------------------------------------------
  // buildSerpUrl()
  // -----------------------------------------------------------------------

  describe('buildSerpUrl', () => {
    it('contains the SERP base URL', () => {
      const builder = new AffiliateUrlBuilder(SLUG);
      const url = builder.buildSerpUrl({ regionId: 123, ...baseParams });
      expect(url).toContain('https://www.ostrovok.ru/hotels/');
    });

    it('sets the region id as q param', () => {
      const builder = new AffiliateUrlBuilder(SLUG);
      const url = new URL(builder.buildSerpUrl({ regionId: 456, ...baseParams }));
      expect(url.searchParams.get('q')).toBe('456');
    });

    it('formats dates as DD.MM.YYYY-DD.MM.YYYY', () => {
      const builder = new AffiliateUrlBuilder(SLUG);
      const url = new URL(builder.buildSerpUrl({ regionId: 1, ...baseParams }));
      expect(url.searchParams.get('dates')).toBe('01.06.2026-07.06.2026');
    });

    it('encodes guests properly', () => {
      const builder = new AffiliateUrlBuilder(SLUG);
      const params = {
        regionId: 1,
        checkin: '2026-06-01',
        checkout: '2026-06-07',
        guests: [{ adults: 2, childAges: [5, 10] }] as GuestRoom[],
      };
      const url = new URL(builder.buildSerpUrl(params));
      expect(url.searchParams.get('guests')).toBe('2and5.10');
    });

    it('sets partner_slug and utm params', () => {
      const builder = new AffiliateUrlBuilder(SLUG);
      const url = new URL(builder.buildSerpUrl({ regionId: 1, ...baseParams }));
      expect(url.searchParams.get('partner_slug')).toBe(SLUG);
      expect(url.searchParams.get('utm_medium')).toBe('partners');
      expect(url.searchParams.get('utm_source')).toBe(SLUG);
    });

    it('sets currency param when provided', () => {
      const builder = new AffiliateUrlBuilder(SLUG);
      const url = new URL(
        builder.buildSerpUrl({ regionId: 1, ...baseParams, currency: 'USD' }),
      );
      expect(url.searchParams.get('cur')).toBe('USD');
    });

    it('omits currency param when not provided', () => {
      const builder = new AffiliateUrlBuilder(SLUG);
      const url = new URL(builder.buildSerpUrl({ regionId: 1, ...baseParams }));
      expect(url.searchParams.has('cur')).toBe(false);
    });

    it('sets partner_extra when provided', () => {
      const builder = new AffiliateUrlBuilder(SLUG);
      const url = new URL(
        builder.buildSerpUrl({
          regionId: 1,
          ...baseParams,
          partnerExtra: 'city-moscow',
        }),
      );
      expect(url.searchParams.get('partner_extra')).toBe('city-moscow');
    });

    it('falls back lang to ru for unsupported lang', () => {
      const builder = new AffiliateUrlBuilder(SLUG);
      const url = new URL(
        builder.buildSerpUrl({ regionId: 1, ...baseParams, lang: 'xx' }),
      );
      expect(url.searchParams.get('lang')).toBe('ru');
    });

    it('uses provided lang when it is in ETG_SUPPORTED_LANGS', () => {
      const builder = new AffiliateUrlBuilder(SLUG);
      const url = new URL(
        builder.buildSerpUrl({ regionId: 1, ...baseParams, lang: 'en' }),
      );
      expect(url.searchParams.get('lang')).toBe('en');
    });
  });

  // -----------------------------------------------------------------------
  // buildHotelPageUrl()
  // -----------------------------------------------------------------------

  describe('buildHotelPageUrl', () => {
    it('contains the HP base URL with hotel ID', () => {
      const builder = new AffiliateUrlBuilder(SLUG);
      const url = builder.buildHotelPageUrl({ hotelId: 'test_hotel_123', ...baseParams });
      expect(url).toContain('https://www.ostrovok.ru/rooms/test_hotel_123/');
    });

    it('sets the same query params as SERP', () => {
      const builder = new AffiliateUrlBuilder(SLUG);
      const url = new URL(
        builder.buildHotelPageUrl({ hotelId: 'hotel_abc', ...baseParams }),
      );
      expect(url.searchParams.get('dates')).toBe('01.06.2026-07.06.2026');
      expect(url.searchParams.get('guests')).toBe('2');
      expect(url.searchParams.get('lang')).toBe('ru');
      expect(url.searchParams.get('partner_slug')).toBe(SLUG);
      expect(url.searchParams.get('utm_medium')).toBe('partners');
      expect(url.searchParams.get('utm_source')).toBe(SLUG);
    });

    it('encodes hotel ID properly in URL path', () => {
      const builder = new AffiliateUrlBuilder(SLUG);
      const url = builder.buildHotelPageUrl({
        hotelId: 'hotel with spaces',
        ...baseParams,
      });
      expect(url).toContain('/rooms/hotel%20with%20spaces/');
    });

    it('sets partner_extra when provided', () => {
      const builder = new AffiliateUrlBuilder(SLUG);
      const url = new URL(
        builder.buildHotelPageUrl({
          hotelId: 'hotel_abc',
          ...baseParams,
          partnerExtra: 'page-detail',
        }),
      );
      expect(url.searchParams.get('partner_extra')).toBe('page-detail');
    });

    it('sets currency param when provided', () => {
      const builder = new AffiliateUrlBuilder(SLUG);
      const url = new URL(
        builder.buildHotelPageUrl({
          hotelId: 'hotel_abc',
          ...baseParams,
          currency: 'EUR',
        }),
      );
      expect(url.searchParams.get('cur')).toBe('EUR');
    });

    it('omits currency param when not provided', () => {
      const builder = new AffiliateUrlBuilder(SLUG);
      const url = new URL(
        builder.buildHotelPageUrl({ hotelId: 'hotel_abc', ...baseParams }),
      );
      expect(url.searchParams.has('cur')).toBe(false);
    });
  });
});
