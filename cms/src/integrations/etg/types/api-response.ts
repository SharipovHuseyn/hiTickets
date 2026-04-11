import type { EnrichedHotelCard } from '../services/hotel-enricher';
import type { HotelPageMerged } from '../services/hotel-page-merger';

// ──── Search API ────

export interface HotelSearchMeta {
  checkin: string;
  checkout: string;
  guests: number;
  cityCode: string;
  regionId: number;
  total: number;
}

export interface HotelSearchResponse {
  success: true;
  meta: HotelSearchMeta;
  data: {
    hotels: EnrichedHotelCard[];
    currency: string;
  };
}

// ──── Hotel Page API ────

export interface HotelPageMeta {
  hid: string;
  checkin: string;
  checkout: string;
  adults: number;
  currency: string;
  locale: string;
}

export interface HotelPageResponse {
  success: true;
  meta: HotelPageMeta;
  data: HotelPageMerged;
}

// ──── Error ────

export interface ApiErrorResponse {
  success: false;
  error: string;
}
