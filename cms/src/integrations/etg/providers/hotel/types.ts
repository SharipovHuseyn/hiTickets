// --- Raw ETG SERP shapes ---
export interface RawSerpHotelRate {
  daily_prices: number[];
  currency_code: string;
  match_hash: string;
  payment_options: {
    payment_types: Array<{
      show_amount: number;
      currency_code: string;
    }>;
  };
}

export interface RawSerpHotel {
  id: string;           // ETG hotel ID (hid)
  name: string;
  star_rating?: number;
  rates?: RawSerpHotelRate[];
}

export interface RawSerpResponse {
  status: 'ok' | 'hotels_not_found' | string;
  data?: {
    hotels: RawSerpHotel[];
  };
}

// --- Raw ETG Hotel Page shapes ---
export interface RawTax {
  included_by_supplier: boolean;
  amount: number;
}

export interface RawPaymentType {
  show_amount: number;
  currency_code: string;
  tax_data?: {
    taxes: RawTax[];
  };
}

export interface RawHotelPageRate {
  room_name: string;
  meal: string;  // 'ro'|'breakfast'|'half'|'full'|'all'
  payment_options: {
    payment_types: RawPaymentType[];
  };
  cancellation_policy?: {
    free_cancellation_before: string | null;
  };
}

export interface RawHotelPageResponse {
  status: 'ok' | string;
  data?: {
    id: string;
    rates: RawHotelPageRate[];
  };
}

// --- Request param types ---
export interface SerpRequestParams {
  checkin: string;        // 'YYYY-MM-DD'
  checkout: string;       // 'YYYY-MM-DD'
  residency: string;      // 'ru'
  language: string;       // 'ru'|'en' etc
  guests: Array<{ adults: number; children: number[] }>;
  region_id: number;
  currency: string;       // 'USD'|'RUB' etc
}

export interface HotelPageRequestParams {
  checkin: string;
  checkout: string;
  residency: string;
  language: string;
  guests: Array<{ adults: number; children: number[] }>;
  id: string;            // ETG hotel ID (hid)
  currency: string;
}

// --- Normalized output types ---
export interface HotelSearchResult {
  hid: string;
  name: string;
  stars: number;
  price: number | null;       // show_amount (total stay), null if no rates
  currency: string | null;    // null if no rates
  matchHash: string | null;   // from rates[0].match_hash, for Phase 8 rate selection
}

export interface NormalizedRate {
  roomName: string;
  boardType: string;                        // 'ro'|'bb'|'hb'|'fb'|'ai' (mapped from meal field)
  price: number;                            // show_amount (total)
  currency: string;
  taxesIncluded: boolean;                   // ALL taxes have included_by_supplier=true
  cancellationPolicy: 'refundable' | 'non-refundable';
  freeCancellationBefore: string | null;    // ISO datetime or null
  matchHash: string;                        // NOT in hotel page response — carry forward from SERP
}

export interface HotelPageResult {
  hid: string;
  rates: NormalizedRate[];
  soldOut: boolean;            // true when rates is empty
}
