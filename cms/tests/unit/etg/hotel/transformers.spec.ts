import { describe, it, expect } from 'vitest';
import { transformSerpResponse, transformHotelPageResponse } from '@/integrations/etg/providers/hotel/transformers';
import type { RawSerpResponse, RawHotelPageResponse } from '@/integrations/etg/providers/hotel/types';

describe('transformSerpResponse (ETG-05, TEST-01)', () => {
  it('returns empty array when status is hotels_not_found', () => {
    const raw: RawSerpResponse = { status: 'hotels_not_found' };
    expect(transformSerpResponse(raw)).toEqual([]);
  });

  it('returns empty array when data.hotels is missing', () => {
    const raw: RawSerpResponse = { status: 'ok', data: undefined };
    expect(transformSerpResponse(raw)).toEqual([]);
  });

  it('normalizes hotel fields: hid, name, stars, price=show_amount, currency, matchHash', () => {
    const raw: RawSerpResponse = {
      status: 'ok',
      data: {
        hotels: [{
          id: 'test_hotel',
          name: 'Test Hotel',
          star_rating: 4,
          rates: [{
            daily_prices: [100, 100],
            currency_code: 'USD',
            match_hash: 'abc123',
            payment_options: {
              payment_types: [{ show_amount: 200, currency_code: 'USD' }],
            },
          }],
        }],
      },
    };
    const result = transformSerpResponse(raw);
    expect(result).toHaveLength(1);
    expect(result[0].hid).toBe('test_hotel');
    expect(result[0].name).toBe('Test Hotel');
    expect(result[0].stars).toBe(4);
    expect(result[0].price).toBe(200);     // show_amount, not daily_prices[0]
    expect(result[0].currency).toBe('USD');
    expect(result[0].matchHash).toBe('abc123');
  });

  it('defaults stars to 0 when star_rating is missing', () => {
    const raw: RawSerpResponse = {
      status: 'ok',
      data: {
        hotels: [{
          id: 'hotel_no_stars',
          name: 'No Stars Hotel',
          rates: [{
            daily_prices: [50],
            currency_code: 'USD',
            match_hash: 'xyz',
            payment_options: { payment_types: [{ show_amount: 50, currency_code: 'USD' }] },
          }],
        }],
      },
    };
    const result = transformSerpResponse(raw);
    expect(result[0].stars).toBe(0);
  });

  it('returns price=null and currency=null when hotel has no rates', () => {
    const raw: RawSerpResponse = {
      status: 'ok',
      data: {
        hotels: [{ id: 'no_rates', name: 'No Rates Hotel', rates: [] }],
      },
    };
    const result = transformSerpResponse(raw);
    expect(result[0].price).toBeNull();
    expect(result[0].currency).toBeNull();
  });
});

describe('transformHotelPageResponse (ETG-06, TEST-02)', () => {
  it('returns soldOut=true and rates=[] when rates array is empty', () => {
    const raw: RawHotelPageResponse = {
      status: 'ok',
      data: { id: 'test_hotel', rates: [] },
    };
    const result = transformHotelPageResponse(raw);
    expect(result.soldOut).toBe(true);
    expect(result.rates).toHaveLength(0);
    expect(result.hid).toBe('test_hotel');
  });

  it('taxesIncluded=false when any tax has included_by_supplier=false', () => {
    const raw: RawHotelPageResponse = {
      status: 'ok',
      data: {
        id: 'test_hotel',
        rates: [{
          room_name: 'Standard',
          meal: 'breakfast',
          payment_options: {
            payment_types: [{
              show_amount: 300,
              currency_code: 'USD',
              tax_data: {
                taxes: [
                  { included_by_supplier: true, amount: 10 },
                  { included_by_supplier: false, amount: 30 }, // one false → taxesIncluded=false
                ],
              },
            }],
          },
          cancellation_policy: { free_cancellation_before: null },
        }],
      },
    };
    const result = transformHotelPageResponse(raw);
    expect(result.rates[0].taxesIncluded).toBe(false);
  });

  it('cancellationPolicy=non-refundable when free_cancellation_before is null', () => {
    const raw: RawHotelPageResponse = {
      status: 'ok',
      data: {
        id: 'test_hotel',
        rates: [{
          room_name: 'Standard',
          meal: 'ro',
          payment_options: {
            payment_types: [{ show_amount: 200, currency_code: 'USD' }],
          },
          cancellation_policy: { free_cancellation_before: null },
        }],
      },
    };
    const result = transformHotelPageResponse(raw);
    expect(result.rates[0].cancellationPolicy).toBe('non-refundable');
    expect(result.rates[0].freeCancellationBefore).toBeNull();
  });

  it('cancellationPolicy=refundable when free_cancellation_before is set', () => {
    const raw: RawHotelPageResponse = {
      status: 'ok',
      data: {
        id: 'test_hotel',
        rates: [{
          room_name: 'Deluxe',
          meal: 'bb',
          payment_options: {
            payment_types: [{ show_amount: 400, currency_code: 'USD' }],
          },
          cancellation_policy: { free_cancellation_before: '2026-05-28T23:59:00' },
        }],
      },
    };
    const result = transformHotelPageResponse(raw);
    expect(result.rates[0].cancellationPolicy).toBe('refundable');
    expect(result.rates[0].freeCancellationBefore).toBe('2026-05-28T23:59:00');
  });
});
