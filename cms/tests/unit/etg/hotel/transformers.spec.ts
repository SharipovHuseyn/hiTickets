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
          hid: 12345,
          name: 'Test Hotel',
          star_rating: 4,
          rates: [{
            book_hash: 'test-book-hash-serp-basic',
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
    expect(result[0].hid).toBe(12345);
    expect(result[0].name).toBe('Test Hotel');
    expect(result[0].stars).toBe(4);
    expect(result[0].price).toBe(200);     // show_amount, not daily_prices[0]
    expect(result[0].currency).toBe('USD');
    expect(result[0].matchHash).toBe('abc123');
    // book_hash and is_package not in test data → defaults apply
    expect(result[0].bookHash).toBeNull();
    expect(result[0].isPackage).toBe(false);
  });

  it('preserves book_hash from first rate as bookHash (ETG-07)', () => {
    const raw: RawSerpResponse = {
      status: 'ok',
      data: {
        hotels: [{
          id: 'hotel_bh',
          hid: 10001,
          name: 'Book Hash Hotel',
          star_rating: 3,
          rates: [{
            daily_prices: [150],
            currency_code: 'USD',
            match_hash: 'mh_1',
            book_hash: 'bh_123',
            payment_options: {
              payment_types: [{ show_amount: 150, currency_code: 'USD' }],
            },
          }],
        }],
      },
    };
    const result = transformSerpResponse(raw);
    expect(result[0].bookHash).toBe('bh_123');
  });

  it('preserves is_package=true from first rate as isPackage (ETG-07)', () => {
    const raw: RawSerpResponse = {
      status: 'ok',
      data: {
        hotels: [{
          id: 'hotel_pkg',
          hid: 10002,
          name: 'Package Hotel',
          star_rating: 5,
          rates: [{
            daily_prices: [300],
            currency_code: 'EUR',
            match_hash: 'mh_2',
            book_hash: 'bh_pkg',
            is_package: true,
            payment_options: {
              payment_types: [{ show_amount: 300, currency_code: 'EUR' }],
            },
          }],
        }],
      },
    };
    const result = transformSerpResponse(raw);
    expect(result[0].isPackage).toBe(true);
  });

  it('defaults isPackage to false when is_package is absent', () => {
    const raw: RawSerpResponse = {
      status: 'ok',
      data: {
        hotels: [{
          id: 'hotel_no_pkg',
          hid: 10003,
          name: 'No Package Hotel',
          star_rating: 3,
          rates: [{
            daily_prices: [100],
            currency_code: 'USD',
            match_hash: 'mh_3',
            book_hash: 'bh_no_pkg',
            payment_options: {
              payment_types: [{ show_amount: 100, currency_code: 'USD' }],
            },
          }],
        }],
      },
    };
    const result = transformSerpResponse(raw);
    expect(result[0].isPackage).toBe(false);
  });

  it('defaults stars to 0 when star_rating is missing', () => {
    const raw: RawSerpResponse = {
      status: 'ok',
      data: {
        hotels: [{
          id: 'hotel_no_stars',
          hid: 10004,
          name: 'No Stars Hotel',
          rates: [{
            book_hash: 'test-book-hash-no-stars',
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
        hotels: [{ id: 'no_rates', hid: 10005, name: 'No Rates Hotel', rates: [] }],
      },
    };
    const result = transformSerpResponse(raw);
    expect(result[0].price).toBeNull();
    expect(result[0].currency).toBeNull();
  });

  it('bookHash is null and isPackage is false when hotel has no rates', () => {
    const raw: RawSerpResponse = {
      status: 'ok',
      data: {
        hotels: [{ id: 'no_rates_bh', hid: 10006, name: 'No Rates Hotel', rates: [] }],
      },
    };
    const result = transformSerpResponse(raw);
    expect(result[0].bookHash).toBeNull();
    expect(result[0].isPackage).toBe(false);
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
          book_hash: 'test-book-hash-tax',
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
          book_hash: 'test-book-hash-non-refundable',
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
          book_hash: 'test-book-hash-refundable',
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

  it('preserves book_hash from rate as bookHash (ETG-07)', () => {
    const raw: RawHotelPageResponse = {
      status: 'ok',
      data: {
        id: 'hotel_bh_hp',
        rates: [{
          room_name: 'Superior',
          meal: 'ro',
          book_hash: 'bh_hp_456',
          payment_options: {
            payment_types: [{ show_amount: 250, currency_code: 'USD' }],
          },
          cancellation_policy: { free_cancellation_before: null },
        }],
      },
    };
    const result = transformHotelPageResponse(raw);
    expect(result.rates[0].bookHash).toBe('bh_hp_456');
  });

  it('maps all meal codes to board type abbreviations', () => {
    const meals = ['ro', 'breakfast', 'half', 'full', 'all'];
    const expectedBoards = ['ro', 'bb', 'hb', 'fb', 'ai'];
    const raw: RawHotelPageResponse = {
      status: 'ok',
      data: {
        id: 'hotel_meals',
        rates: meals.map((meal, i) => ({
          room_name: `Room ${i}`,
          meal,
          book_hash: `bh_meal_${i}`,
          payment_options: {
            payment_types: [{ show_amount: 100 + i * 50, currency_code: 'USD' }],
          },
          cancellation_policy: { free_cancellation_before: null },
        })),
      },
    };
    const result = transformHotelPageResponse(raw);
    expect(result.rates).toHaveLength(5);
    result.rates.forEach((rate, i) => {
      expect(rate.boardType).toBe(expectedBoards[i]);
    });
  });

  it("defaults unknown meal to 'ro' board type", () => {
    const raw: RawHotelPageResponse = {
      status: 'ok',
      data: {
        id: 'hotel_unknown_meal',
        rates: [{
          room_name: 'Mystery Room',
          meal: 'some_unknown_meal',
          book_hash: 'bh_unknown',
          payment_options: {
            payment_types: [{ show_amount: 180, currency_code: 'USD' }],
          },
          cancellation_policy: { free_cancellation_before: null },
        }],
      },
    };
    const result = transformHotelPageResponse(raw);
    expect(result.rates[0].boardType).toBe('ro');
  });

  it('matchHash is empty string for HP rates (Phase 8 carry-forward)', () => {
    const raw: RawHotelPageResponse = {
      status: 'ok',
      data: {
        id: 'hotel_match_hash',
        rates: [{
          room_name: 'Standard',
          meal: 'breakfast',
          book_hash: 'bh_mh_1',
          payment_options: {
            payment_types: [{ show_amount: 200, currency_code: 'USD' }],
          },
          cancellation_policy: { free_cancellation_before: null },
        }, {
          room_name: 'Deluxe',
          meal: 'half',
          book_hash: 'bh_mh_2',
          payment_options: {
            payment_types: [{ show_amount: 350, currency_code: 'USD' }],
          },
          cancellation_policy: { free_cancellation_before: '2026-06-01T12:00:00' },
        }],
      },
    };
    const result = transformHotelPageResponse(raw);
    result.rates.forEach((rate) => {
      expect(rate.matchHash).toBe('');
    });
  });

  it('handles multiple rates in HP response', () => {
    const raw: RawHotelPageResponse = {
      status: 'ok',
      data: {
        id: 'hotel_multi',
        rates: [{
          room_name: 'Economy',
          meal: 'ro',
          book_hash: 'bh_multi_1',
          payment_options: {
            payment_types: [{ show_amount: 100, currency_code: 'USD' }],
          },
          cancellation_policy: { free_cancellation_before: null },
        }, {
          room_name: 'Standard',
          meal: 'breakfast',
          book_hash: 'bh_multi_2',
          payment_options: {
            payment_types: [{ show_amount: 200, currency_code: 'USD' }],
          },
          cancellation_policy: { free_cancellation_before: '2026-07-01T00:00:00' },
        }, {
          room_name: 'Suite',
          meal: 'all',
          book_hash: 'bh_multi_3',
          payment_options: {
            payment_types: [{ show_amount: 500, currency_code: 'EUR' }],
          },
          cancellation_policy: { free_cancellation_before: '2026-07-01T00:00:00' },
        }],
      },
    };
    const result = transformHotelPageResponse(raw);
    expect(result.rates).toHaveLength(3);
    expect(result.soldOut).toBe(false);
    expect(result.rates[0].roomName).toBe('Economy');
    expect(result.rates[1].roomName).toBe('Standard');
    expect(result.rates[2].roomName).toBe('Suite');
  });
});
