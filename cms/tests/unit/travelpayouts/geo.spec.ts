// cms/tests/unit/travelpayouts/geo.spec.ts

import { describe, it, expect } from 'vitest';
import { getCityFromGeo, getCountryFromGeo, parseGeoHeaders } from '@/integrations/travelpayouts/utils/geo';

describe('Geo utilities', () => {
  describe('getCityFromGeo', () => {
    it('should return city if provided', () => {
      const geo = { ip: '1.2.3.4', city: 'LON' };
      expect(getCityFromGeo(geo)).toBe('LON');
    });

    it('should return default city for country', () => {
      const geo = { ip: '1.2.3.4', country: 'RU' };
      expect(getCityFromGeo(geo)).toBe('MOW');
    });

    it('should return fallback city for unknown country', () => {
      const geo = { ip: '1.2.3.4', country: 'XX' };
      expect(getCityFromGeo(geo)).toBe('MOW'); // default
    });

    it('should return fallback city when no geo data', () => {
      const geo = { ip: 'unknown' };
      expect(getCityFromGeo(geo)).toBe('MOW');
    });
  });

  describe('getCountryFromGeo', () => {
    it('should return country code', () => {
      const geo = { ip: '1.2.3.4', country: 'us' };
      expect(getCountryFromGeo(geo)).toBe('US');
    });

    it('should return default country when not provided', () => {
      const geo = { ip: '1.2.3.4' };
      expect(getCountryFromGeo(geo)).toBe('RU');
    });
  });

  describe('parseGeoHeaders', () => {
    it('should parse Cloudflare headers', () => {
      const headers = new Headers({
        'cf-connecting-ip': '1.2.3.4',
        'cf-ipcountry': 'US',
        'cf-ipcity': 'New York',
        'cf-region': 'NY',
        'cf-timezone': 'America/New_York',
      });

      const geo = parseGeoHeaders(headers);

      expect(geo.ip).toBe('1.2.3.4');
      expect(geo.country).toBe('US');
      expect(geo.city).toBe('New York');
      expect(geo.region).toBe('NY');
      expect(geo.timezone).toBe('America/New_York');
    });

    it('should handle X-Forwarded-For header', () => {
      const headers = new Headers({
        'x-forwarded-for': '5.6.7.8',
      });

      const geo = parseGeoHeaders(headers);
      expect(geo.ip).toBe('5.6.7.8');
    });

    it('should handle missing headers', () => {
      const headers = new Headers();
      const geo = parseGeoHeaders(headers);

      expect(geo.ip).toBe('unknown');
      expect(geo.country).toBeUndefined();
    });
  });
});
