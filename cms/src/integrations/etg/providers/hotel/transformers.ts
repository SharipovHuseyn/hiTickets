import type {
  RawSerpResponse,
  RawSerpHotel,
  RawHotelPageResponse,
  RawHotelPageRate,
  HotelSearchResult,
  HotelPageResult,
  NormalizedRate,
} from './types';

// Meal code → board type abbreviation
const MEAL_TO_BOARD: Record<string, string> = {
  ro: 'ro',
  breakfast: 'bb',
  half: 'hb',
  full: 'fb',
  all: 'ai',
};

export function transformSerpResponse(raw: RawSerpResponse): HotelSearchResult[] {
  if (!raw?.data?.hotels || !Array.isArray(raw.data.hotels)) {
    return [];
  }
  return raw.data.hotels.map(transformSerpHotel);
}

function transformSerpHotel(raw: RawSerpHotel): HotelSearchResult {
  const firstRate = raw.rates?.[0] ?? null;
  const firstPayment = firstRate?.payment_options?.payment_types?.[0] ?? null;

  // Extract rate features if available in SERP response
  const meal = firstRate?.meal ?? null;
  const freeCancellationBefore = firstRate?.cancellation_policy?.free_cancellation_before ?? null;
  const freeCancellation = freeCancellationBefore !== null ? true : null;
  const paymentType = firstPayment?.type ?? null;

  return {
    id: raw.id ?? null,
    hid: raw.hid,
    name: raw.name ?? '',
    stars: raw.star_rating ?? 0,
    price: firstPayment?.show_amount ?? null,
    currency: firstPayment?.currency_code ?? null,
    matchHash: firstRate?.match_hash ?? null,
    bookHash: firstRate?.book_hash ?? null,
    isPackage: firstRate?.is_package ?? false,
    meal,
    freeCancellation,
    paymentType,
  };
}

export function transformHotelPageResponse(raw: RawHotelPageResponse): HotelPageResult {
  const rates = Array.isArray(raw?.data?.rates)
    ? raw.data!.rates.map(transformHotelPageRate)
    : [];

  return {
    hid: raw?.data?.id ?? '',
    rates,
    soldOut: rates.length === 0,
  };
}

function transformHotelPageRate(raw: RawHotelPageRate): NormalizedRate {
  const paymentType = raw.payment_options?.payment_types?.[0];
  const taxes = paymentType?.tax_data?.taxes ?? [];

  const taxesIncluded =
    taxes.length === 0
      ? true // no tax_data → no extra taxes → included
      : taxes.every((t) => t.included_by_supplier === true);

  const freeCancellationBefore = raw.cancellation_policy?.free_cancellation_before ?? null;

  return {
    roomName: raw.room_name ?? '',
    boardType: MEAL_TO_BOARD[raw.meal] ?? 'ro',
    price: paymentType?.show_amount ?? 0,
    currency: paymentType?.currency_code ?? '',
    taxesIncluded,
    cancellationPolicy: freeCancellationBefore ? 'refundable' : 'non-refundable',
    freeCancellationBefore,
    matchHash: '', // Not available in HP response — Phase 8 carries from SERP
    bookHash: raw.book_hash ?? '',
  };
}
