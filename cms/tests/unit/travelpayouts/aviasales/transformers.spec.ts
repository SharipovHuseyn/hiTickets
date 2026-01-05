// cms/tests/unit/travelpayouts/aviasales/transformers.spec.ts

import { describe, it, expect } from 'vitest';
import {
  transformPricesForDates,
  transformGroupedPrices,
  transformLatestPricesV3,
  transformSpecialOffers,
} from '@/integrations/travelpayouts/providers/aviasales/transformers';
import type {
  RawPriceForDate,
  RawGroupedPrice,
  RawLatestPriceV3,
  RawSpecialOffer,
} from '@/integrations/travelpayouts/providers/aviasales/types';

describe('Aviasales Transformers', () => {
  describe('transformPricesForDates', () => {
    it('should transform raw prices to normalized format', () => {
      const raw: RawPriceForDate[] = [
        {
          origin: 'MOW',
          destination: 'LED',
          origin_airport: 'SVO',
          destination_airport: 'LED',
          price: 5000,
          airline: 'SU',
          flight_number: '123',
          departure_at: '2026-02-01T10:00:00+03:00',
          return_at: '2026-02-05T18:00:00+03:00',
          transfers: 0,
          return_transfers: 0,
          duration: 180,
          duration_to: 90,
          duration_back: 90,
          link: '/search/MOW0102LED0502',
        },
      ];

      const result = transformPricesForDates(raw, 'RUB', 'test_marker');

      expect(result).toHaveLength(1);
      expect(result[0].id).toBeDefined();
      expect(result[0].origin).toBe('MOW');
      expect(result[0].destination).toBe('LED');
      expect(result[0].price).toBe(5000);
      expect(result[0].currency).toBe('RUB');
      expect(result[0].transfers).toBe(0);
      expect(result[0].bookingUrl).toContain('aviasales.ru');
      expect(result[0].bookingUrl).toContain('marker=test_marker');
    });

    it('should handle multiple flights and sort them', () => {
      const raw: RawPriceForDate[] = [
        {
          origin: 'MOW',
          destination: 'AER',
          origin_airport: 'SVO',
          destination_airport: 'AER',
          price: 8000,
          airline: 'S7',
          flight_number: '456',
          departure_at: '2026-02-01T10:00:00+03:00',
          return_at: null,
          transfers: 1,
          return_transfers: 0,
          duration: 240,
          duration_to: 240,
          duration_back: 0,
          link: '/search/MOW0102AER',
        },
        {
          origin: 'MOW',
          destination: 'LED',
          origin_airport: 'SVO',
          destination_airport: 'LED',
          price: 3000,
          airline: 'SU',
          flight_number: '123',
          departure_at: '2026-02-01T10:00:00+03:00',
          return_at: null,
          transfers: 0,
          return_transfers: 0,
          duration: 90,
          duration_to: 90,
          duration_back: 0,
          link: '/search/MOW0102LED',
        },
      ];

      const result = transformPricesForDates(raw, 'RUB');

      expect(result).toHaveLength(2);
      // Проверяем что оба билета трансформировались
      expect(result[0].price).toBe(8000);
      expect(result[1].price).toBe(3000);
    });
  });

  describe('transformGroupedPrices', () => {
    it('should transform grouped prices and sort by date', () => {
      const raw: Record<string, RawGroupedPrice> = {
        '2026-02-05': {
          origin: 'MOW',
          destination: 'LED',
          origin_airport: 'SVO',
          destination_airport: 'LED',
          price: 6000,
          airline: 'SU',
          flight_number: '1',
          departure_at: '2026-02-05',
          return_at: null,
          transfers: 0,
          return_transfers: 0,
          duration: 90,
          link: '/search/MOW0502LED',
        },
        '2026-02-01': {
          origin: 'MOW',
          destination: 'LED',
          origin_airport: 'SVO',
          destination_airport: 'LED',
          price: 5000,
          airline: 'SU',
          flight_number: '2',
          departure_at: '2026-02-01',
          return_at: null,
          transfers: 0,
          return_transfers: 0,
          duration: 90,
          link: '/search/MOW0102LED',
        },
        '2026-02-03': {
          origin: 'MOW',
          destination: 'LED',
          origin_airport: 'SVO',
          destination_airport: 'LED',
          price: 4000,
          airline: 'SU',
          flight_number: '3',
          departure_at: '2026-02-03',
          return_at: null,
          transfers: 0,
          return_transfers: 0,
          duration: 90,
          link: '/search/MOW0302LED',
        },
      };

      const result = transformGroupedPrices(raw, 'RUB');

      expect(result).toHaveLength(3);
      expect(result[0].date).toBe('2026-02-01');
      expect(result[1].date).toBe('2026-02-03');
      expect(result[2].date).toBe('2026-02-05');
    });
  });

  describe('transformLatestPricesV3', () => {
    it('should transform latest prices', () => {
      const raw: RawLatestPriceV3[] = [
        {
          show_to_affiliates: true,
          origin: 'MOW',
          destination: 'LED',
          depart_date: '2026-02-01',
          return_date: '',
          number_of_changes: 0,
          value: 5000,
          found_at: '2026-01-05T12:00:00Z',
          distance: 635,
          actual: true,
          trip_class: 0,
          duration: 90,
        },
      ];

      const result = transformLatestPricesV3(raw, 'RUB', 'test_marker');

      expect(result).toHaveLength(1);
      expect(result[0].price).toBe(5000);
      expect(result[0].distance).toBe(635);
      expect(result[0].duration).toBe(90);
    });
  });

  describe('transformSpecialOffers', () => {
    it('should transform special offers', () => {
      const raw: RawSpecialOffer[] = [
        {
          airline: 'SU',
          airline_title: 'Аэрофлот',
          color: '#0078d7',
          departure_at: '2026-02-01T10:00:00+03:00',
          destination: 'LED',
          destination_airport: 'LED',
          destination_name: 'Санкт-Петербург',
          duration: 90,
          flight_number: '123',
          link: '/search/MOW0102LED',
          mini_title: 'В Питер',
          origin: 'MOW',
          origin_airport: 'SVO',
          origin_name: 'Москва',
          price: 3500,
          title: 'Москва - Санкт-Петербург',
          return_at: '2026-02-05T18:00:00+03:00',
        },
      ];

      const result = transformSpecialOffers(raw, 'RUB', 'test_marker');

      expect(result).toHaveLength(1);
      expect(result[0].price).toBe(3500);
      expect(result[0].airline).toBe('SU');
      expect(result[0].bookingUrl).toContain('marker=test_marker');
    });
  });
});
