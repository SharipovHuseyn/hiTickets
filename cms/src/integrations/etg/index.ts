// cms/src/integrations/etg/index.ts
// Phase 1: config + core HTTP client + constants.

export type { EtgConfig } from './config';
export { getEtgConfig } from './config';

export type { EtgRequestOptions, EtgHttpResponse } from './core/http-client';
export { EtgHttpClient } from './core/http-client';

export type { EtgLang } from './constants';
export {
  ETG_TEST_HOTEL_ID,
  ETG_TEST_HOTEL_DO_NOT_BOOK,
  ETG_AFFILIATE_SERP_BASE,
  ETG_AFFILIATE_HP_BASE,
  ETG_UTM_MEDIUM,
  ETG_SUPPORTED_LANGS,
} from './constants';

// Phase 2: HotelProvider + types
export type {
  HotelSearchResult,
  HotelPageResult,
  NormalizedRate,
  SerpRequestParams,
  HotelPageRequestParams,
} from './providers/hotel/types';
export { HotelProvider, hotelProvider } from './providers/hotel/index';
export { transformSerpResponse, transformHotelPageResponse } from './providers/hotel/transformers';

// Phase 7: Additional search methods and types
export type {
  SearchByHotelIdsParams,
  SortResultsParams,
  SortType,
  SortOrder,
} from './providers/hotel/types';
export { searchByHotelIds, sortResults } from './providers/hotel/search-methods';
