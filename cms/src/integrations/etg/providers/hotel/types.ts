// --- Raw ETG SERP shapes ---
export interface RawSerpHotelRate {
  daily_prices: number[];
  currency_code: string;
  match_hash: string;
  book_hash: string;           // required for booking flow
  is_package?: boolean;        // if true, price cannot be shown separately
  payment_options: {
    payment_types: Array<{
      show_amount: number;
      currency_code: string;
      type?: string;           // 'now' | 'at_property' (may be present in SERP)
    }>;
  };
  // These may be present in SERP (to be confirmed via logging)
  meal?: string;               // 'ro'|'breakfast'|'half'|'full'|'all'
  cancellation_policy?: {
    free_cancellation_before: string | null;
  };
}

export interface RawSerpHotel {
  id: string;           // ETG hotel ID (string, deprecated)
  hid: number;          // ETG hotel ID (numeric, preferred)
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

export interface RawSortHotelsResponse {
  status: 'ok' | 'hotels_not_found' | string;
  data?: {
    hotels: string[];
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
  book_hash: string;           // required for booking flow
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
  hotels_limit?: number;
  filter?: {
    star_rating?: number[];
    kind?: string[];
    meal_type?: string[];
  };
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
  id: string | null;
  hid: number;
  name: string;
  stars: number;
  price: number | null;       // show_amount (total stay), null if no rates
  currency: string | null;    // null if no rates
  matchHash: string | null;   // from rates[0].match_hash, for Phase 8 rate selection
  bookHash: string | null;     // from rates[0].book_hash
  isPackage: boolean;          // from rates[0].is_package, default false
  // Rate features (may be null if not available in SERP)
  meal: string | null;         // 'ro'|'breakfast'|'half'|'full'|'all'
  freeCancellation: boolean | null;  // true if free_cancellation_before is set
  paymentType: string | null;  // 'now' | 'at_property'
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
  bookHash: string;                         // required for booking
}

export interface HotelPageResult {
  hid: string;
  rates: NormalizedRate[];
  soldOut: boolean;            // true when rates is empty
}

export interface SearchByHotelIdsBaseParams {
  checkin: string;         // 'YYYY-MM-DD'
  checkout: string;        // 'YYYY-MM-DD'
  residency: string;       // ISO 3166-1 alpha-2
  language: string;
  guests: Array<{ adults: number; children: number[] }>;
  currency: string;
  filter?: {
    star_rating?: number[];
    kind?: string[];
    meal_type?: string[];
  };
}

export type SearchByHotelIdsParams =
  | (SearchByHotelIdsBaseParams & {
      hids: number[]; // ETG hotel IDs (numeric), max 200
      ids?: never;
    })
  | (SearchByHotelIdsBaseParams & {
      ids: string[]; // Deprecated ETG hotel IDs (string)
      hids?: never;
    });

export interface SortHotelsParams {
  region_id: number;
  sort_type?: 'b2b' | 'b2c';
  hotels_limit?: number;
}
