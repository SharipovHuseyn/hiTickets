// cms/src/integrations/etg/index.ts
// Phase 1: config + core HTTP client + constants.

export type { EtgConfig } from './config';
export { getEtgConfig } from './config';

export type { EtgRequestOptions, EtgHttpResponse } from './core/http-client';
export { EtgHttpClient } from './core/http-client';
export type { EtgRegionDump, RegionDumpResponse } from './types/region';
export { DumpDownloader } from './utils/dump-downloader';

export type { EtgLang } from './constants';
export {
  ETG_TEST_HOTEL_ID,
  ETG_TEST_HOTEL_DO_NOT_BOOK,
  ETG_AFFILIATE_SERP_BASE,
  ETG_AFFILIATE_HP_BASE,
  ETG_UTM_MEDIUM,
  ETG_SUPPORTED_LANGS,
} from './constants';

// Phase 2+7: HotelProvider + types
export type {
  HotelSearchResult,
  HotelPageResult,
  NormalizedRate,
  SerpRequestParams,
  HotelPageRequestParams,
  SearchByHotelIdsParams,
  SortHotelsParams,
} from './providers/hotel/types';
export type {
  MultiCompleteRequest,
  MultiCompleteHotel,
  MultiCompleteRegion,
  MultiCompleteResult,
} from './providers/hotel/index';
export { HotelProvider, hotelProvider } from './providers/hotel/index';
export { transformSerpResponse, transformHotelPageResponse } from './providers/hotel/transformers';

// Phase 8: validators
export type {
  SearchRequestBody,
  SearchByIdsRequestBody,
  ValidatedSearchParams,
  ValidatedSearchByIdsParams,
  ValidationResult,
  ValidationError,
} from './validators/search-validator';
export { validateSearchRequest, validateSearchByIdsRequest } from './validators/search-validator';

// Phase 8: hotel enricher service
export type { ResolvedAmenity } from './services/amenity-records';
export type {
  EnrichedHotelCard,
  EnrichedHotelStatic,
  EnrichedHotelRate,
  EnrichedReviewData,
  EnrichedPoiItem,
} from './services/hotel-enricher';
export { HotelEnricher } from './services/hotel-enricher';

// Phase 9: shared API response types
export type {
  HotelSearchMeta,
  HotelSearchResponse,
  HotelPageMeta,
  HotelPageResponse,
  ApiErrorResponse,
} from './types/api-response';

// Phase 9.5: hotel page merger + domain types
export type {
  CmsHotelStatic,
  DescriptionSection,
  HotelReview,
  PoiItem,
  RoomGroupInfo,
  HotelPageMerged,
  MergedRate,
  MergeContext,
} from './services/hotel-page-merger';
export { HotelPageMerger } from './services/hotel-page-merger';

// Phase 9.5: hotel page fetcher service
export { HotelPageFetcher } from './services/hotel-page-fetcher';
