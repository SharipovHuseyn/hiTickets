// cms/src/integrations/travelpayouts/providers/aviasales/index.ts

import { BaseProvider } from '../base-provider';
import { aviasalesConfig } from '../../config';
import { AVIASALES_ENDPOINTS, DEFAULTS } from './endpoints';
import {
  // v3 transformers (ПРЕДПОЧТИТЕЛЬНЫЕ)
  transformPricesForDates,
  transformGroupedPrices,
  transformLatestPricesV3,
  transformSpecialOffers,
  transformPopularDirections,
  transformSearchByPriceRange,
  // v2 transformers
  transformMonthMatrix,
  transformNearestPlaces,
  transformWeekMatrix,
} from './transformers';
import type {
  // v3 Params (ПРЕДПОЧТИТЕЛЬНЫЕ)
  PricesForDatesParams,
  GroupedPricesParams,
  GetLatestPricesParams,
  SpecialOffersParams,
  PopularDirectionsParams,
  SearchByPriceRangeParams,
  // v2 Params
  MonthMatrixParams,
  NearestPlacesMatrixParams,
  WeekMatrixParams,
  // v1 Params
  CityDirectionsParams,
  // v3 Responses (ПРЕДПОЧТИТЕЛЬНЫЕ)
  PricesForDatesResponse,
  GroupedPricesResponse,
  GetLatestPricesResponse,
  SpecialOffersResponse,
  PopularDirectionsResponse,
  SearchByPriceRangeResponse,
  // v2 Responses
  MonthMatrixResponse,
  NearestPlacesMatrixResponse,
  WeekMatrixResponse,
  // v1 Responses
  CityDirectionsResponse,
  RawCityDirection,
  // Normalized
  NormalizedFlight,
  NormalizedDirection,
  NormalizedCalendarPrice,
} from './types';
import type { ApiResponse } from '../../types';

export class AviasalesProvider extends BaseProvider {
  constructor() {
    super(aviasalesConfig);
  }

  protected getRateLimiterName(): string {
    return 'aviasales';
  }

  // ============================================
  // API v3 МЕТОДЫ (ПРЕДПОЧТИТЕЛЬНЫЕ — используйте их!)
  // ============================================

  /**
   * 🌟 ОСНОВНОЙ МЕТОД: Цены для конкретных дат
   * Endpoint: /aviasales/v3/prices_for_dates
   * Заменяет: v1/cheap, v1/direct, v1/city-directions, v2/latest
   */
  async getPricesForDates(
    params: Omit<PricesForDatesParams, 'token'>,
  ): Promise<ApiResponse<NormalizedFlight[]>> {
    const cleanParams: Record<string, string | number | boolean | undefined> = {
      origin: params.origin,
      destination: params.destination,
      departure_at: params.departure_at,
      return_at: params.return_at,
      one_way: params.one_way,
      direct: params.direct,
      market: params.market,
      currency: params.currency || DEFAULTS.CURRENCY,
      sorting: params.sorting || DEFAULTS.SORTING,
      unique: params.unique,
      limit: params.limit || DEFAULTS.LIMIT,
      page: params.page || DEFAULTS.PAGE,
    };

    const response = await this.cachedRequest<PricesForDatesResponse>(
      AVIASALES_ENDPOINTS.PRICES_FOR_DATES,
      'flights.prices.v3.dates',
      cleanParams,
    );

    if (!response.success || !response.data) {
      return {
        ...response,
        data: undefined,
      } as ApiResponse<NormalizedFlight[]>;
    }

    // Валидация структуры ответа
    if (!response.data.data || !Array.isArray(response.data.data)) {
      console.error(
        '[AviasalesProvider] Invalid response structure:',
        typeof response.data.data,
        'expected array'
      );
      return {
        success: false,
        error: {
          code: 'INVALID_RESPONSE',
          message: 'API returned invalid data structure',
          details: { dataType: typeof response.data.data },
        },
        meta: response.meta,
      };
    }

    const transformed = transformPricesForDates(
      response.data.data,
      response.data.currency,
      this.config.marker,
    );

    return {
      ...response,
      data: transformed,
    };
  }

  /**
   * 🌟 Сгруппированные цены (для календаря/виджетов)
   * Endpoint: /aviasales/v3/grouped_prices
   * Заменяет: v1/calendar, v1/monthly
   */
  async getGroupedPrices(
    params: Omit<GroupedPricesParams, 'token'>,
  ): Promise<ApiResponse<NormalizedCalendarPrice[]>> {
    const cleanParams: Record<string, string | number | boolean | undefined> = {
      origin: params.origin,
      destination: params.destination,
      departure_at: params.departure_at,
      return_at: params.return_at,
      group_by: params.group_by || 'departure_at',
      market: params.market,
      currency: params.currency || DEFAULTS.CURRENCY,
      direct: params.direct,
      min_trip_duration: params.min_trip_duration,
      max_trip_duration: params.max_trip_duration,
    };

    const response = await this.cachedRequest<GroupedPricesResponse>(
      AVIASALES_ENDPOINTS.GROUPED_PRICES,
      'flights.prices.v3.grouped',
      cleanParams,
    );

    if (!response.success || !response.data) {
      return response as unknown as ApiResponse<NormalizedCalendarPrice[]>;
    }

    const transformed = transformGroupedPrices(response.data.data, response.data.currency);

    return {
      ...response,
      data: transformed,
    };
  }

  /**
   * Последние цены v3
   * Endpoint: /aviasales/v3/get_latest_prices
   */
  async getLatestPricesV3(
    params: Omit<GetLatestPricesParams, 'token'>,
  ): Promise<ApiResponse<NormalizedFlight[]>> {
    const cleanParams: Record<string, string | number | boolean | undefined> = {
      origin: params.origin,
      destination: params.destination,
      beginning_of_period: params.beginning_of_period,
      one_way: params.one_way,
      period_type: params.period_type,
      currency: params.currency || DEFAULTS.CURRENCY,
      limit: params.limit || DEFAULTS.LIMIT,
      page: params.page || DEFAULTS.PAGE,
      sorting: params.sorting || DEFAULTS.SORTING,
      trip_duration: params.trip_duration,
      trip_class: params.trip_class,
      group_by: params.group_by,
      market: params.market,
    };

    const response = await this.cachedRequest<GetLatestPricesResponse>(
      AVIASALES_ENDPOINTS.GET_LATEST_PRICES,
      'flights.prices.v3.latest',
      cleanParams,
    );

    if (!response.success || !response.data) {
      return response as unknown as ApiResponse<NormalizedFlight[]>;
    }

    const transformed = transformLatestPricesV3(
      response.data.data,
      cleanParams.currency as string,
      this.config.marker,
    );

    return {
      ...response,
      data: transformed,
    };
  }

  /**
   * 🌟 Спецпредложения
   * Endpoint: /aviasales/v3/get_special_offers
   * Заменяет: v2/special-offers (deprecated 01.11.2021)
   */
  async getSpecialOffers(
    params: Omit<SpecialOffersParams, 'token'>,
  ): Promise<ApiResponse<NormalizedFlight[]>> {
    const cleanParams: Record<string, string | number | boolean | undefined> = {
      origin: params.origin,
      destination: params.destination,
      airline: params.airline,
      locale: params.locale || 'ru',
      currency: params.currency || DEFAULTS.CURRENCY,
      market: params.market,
    };

    const response = await this.cachedRequest<SpecialOffersResponse>(
      AVIASALES_ENDPOINTS.GET_SPECIAL_OFFERS,
      'flights.prices.v3.special',
      cleanParams,
    );

    if (!response.success || !response.data) {
      return response as unknown as ApiResponse<NormalizedFlight[]>;
    }

    const transformed = transformSpecialOffers(
      response.data.data,
      response.data.currency,
      this.config.marker,
    );

    return {
      ...response,
      data: transformed,
    };
  }

  /**
   * Популярные направления В город (откуда летят)
   * Endpoint: /aviasales/v3/get_popular_directions
   * Полезно для страниц городов: "Откуда летят в Сочи"
   */
  async getPopularDirectionsTo(
    params: Omit<PopularDirectionsParams, 'token'>,
  ): Promise<ApiResponse<NormalizedDirection[]>> {
    const cleanParams: Record<string, string | number | boolean | undefined> = {
      destination: params.destination,
      locale: params.locale,
      currency: params.currency || DEFAULTS.CURRENCY,
      limit: params.limit,
      page: params.page,
    };

    const response = await this.cachedRequest<PopularDirectionsResponse>(
      AVIASALES_ENDPOINTS.GET_POPULAR_DIRECTIONS,
      'flights.directions.v3.popular',
      cleanParams,
    );

    if (!response.success || !response.data) {
      return response as unknown as ApiResponse<NormalizedDirection[]>;
    }

    const transformed = transformPopularDirections(
      response.data.data.origin,
      response.data.currency,
      this.config.marker,
    );

    return {
      ...response,
      data: transformed,
    };
  }

  /**
   * Поиск по диапазону цен
   * Endpoint: /aviasales/v3/search_by_price_range
   */
  async searchByPriceRange(
    params: Omit<SearchByPriceRangeParams, 'token'>,
  ): Promise<ApiResponse<NormalizedFlight[]>> {
    const cleanParams: Record<string, string | number | boolean | undefined> = {
      origin: params.origin,
      destination: params.destination,
      value_min: params.value_min,
      value_max: params.value_max,
      one_way: params.one_way,
      direct: params.direct,
      locale: params.locale,
      currency: params.currency || DEFAULTS.CURRENCY,
      market: params.market,
      limit: params.limit,
      page: params.page,
    };

    const response = await this.cachedRequest<SearchByPriceRangeResponse>(
      AVIASALES_ENDPOINTS.SEARCH_BY_PRICE_RANGE,
      'flights.prices.v3.range',
      cleanParams,
    );

    if (!response.success || !response.data) {
      return response as unknown as ApiResponse<NormalizedFlight[]>;
    }

    const transformed = transformSearchByPriceRange(
      response.data.data,
      response.data.currency,
      this.config.marker,
    );

    return {
      ...response,
      data: transformed,
    };
  }

  // ============================================
  // API v2 МЕТОДЫ (совместимость — не deprecated)
  // ============================================

  /**
   * Получить календарь цен на месяц
   * Endpoint: /v2/prices/month-matrix
   */
  async getMonthMatrix(
    params: Omit<MonthMatrixParams, 'token'>,
  ): Promise<ApiResponse<NormalizedCalendarPrice[]>> {
    const cleanParams: Record<string, string | number | boolean | undefined> = {
      origin: params.origin,
      destination: params.destination,
      month: params.month,
      currency: params.currency || DEFAULTS.CURRENCY,
      show_to_affiliates: params.show_to_affiliates ?? DEFAULTS.SHOW_TO_AFFILIATES,
      trip_duration: params.trip_duration,
      one_way: params.one_way,
      limit: params.limit,
      market: params.market,
    };

    const response = await this.cachedRequest<MonthMatrixResponse>(
      AVIASALES_ENDPOINTS.MONTH_MATRIX,
      'flights.prices.calendar',
      cleanParams,
    );

    if (!response.success || !response.data) {
      return response as unknown as ApiResponse<NormalizedCalendarPrice[]>;
    }

    const transformed = transformMonthMatrix(
      response.data.data,
      (params.currency || DEFAULTS.CURRENCY) as string,
    );

    return {
      ...response,
      data: transformed,
    };
  }

  /**
   * Получить цены на ближайшие города
   * Endpoint: /v2/prices/nearest-places-matrix
   */
  async getNearestPlacesMatrix(
    params: Omit<NearestPlacesMatrixParams, 'token'>,
  ): Promise<ApiResponse<NormalizedFlight[]>> {
    const cleanParams: Record<string, string | number | boolean | undefined> = {
      origin: params.origin,
      destination: params.destination,
      depart_date: params.depart_date,
      return_date: params.return_date,
      flexibility: params.flexibility ?? DEFAULTS.FLEXIBILITY,
      distance: params.distance,
      limit: params.limit,
      currency: params.currency || DEFAULTS.CURRENCY,
      show_to_affiliates: params.show_to_affiliates ?? DEFAULTS.SHOW_TO_AFFILIATES,
      market: params.market,
    };

    const response = await this.cachedRequest<NearestPlacesMatrixResponse>(
      AVIASALES_ENDPOINTS.NEAREST_PLACES_MATRIX,
      'flights.prices.nearest',
      cleanParams,
    );

    if (!response.success || !response.data) {
      return response as unknown as ApiResponse<NormalizedFlight[]>;
    }

    const transformed = transformNearestPlaces(
      response.data.prices,
      (params.currency || DEFAULTS.CURRENCY) as string,
      this.config.marker,
    );

    return {
      ...response,
      data: transformed,
    };
  }

  /**
   * Получить недельную матрицу цен
   * Endpoint: /v2/prices/week-matrix
   */
  async getWeekMatrix(
    params: Omit<WeekMatrixParams, 'token'>,
  ): Promise<ApiResponse<NormalizedCalendarPrice[]>> {
    const cleanParams: Record<string, string | number | boolean | undefined> = {
      origin: params.origin,
      destination: params.destination,
      depart_date: params.depart_date,
      return_date: params.return_date,
      currency: params.currency || DEFAULTS.CURRENCY,
      show_to_affiliates: params.show_to_affiliates ?? DEFAULTS.SHOW_TO_AFFILIATES,
      market: params.market,
    };

    const response = await this.cachedRequest<WeekMatrixResponse>(
      AVIASALES_ENDPOINTS.WEEK_MATRIX,
      'flights.prices.calendar',
      cleanParams,
    );

    if (!response.success || !response.data) {
      return response as unknown as ApiResponse<NormalizedCalendarPrice[]>;
    }

    const transformed = transformWeekMatrix(
      response.data.data,
      (params.currency || DEFAULTS.CURRENCY) as string,
    );

    return {
      ...response,
      data: transformed,
    };
  }

  /**
   * Популярные направления из города (v1/city-directions)
   * Endpoint: /v1/city-directions
   * Возвращает объект с ключами по destination IATA кодам
   */
  async getCityDirections(
    params: Omit<CityDirectionsParams, 'token'>,
  ): Promise<ApiResponse<Record<string, RawCityDirection>>> {
    const cleanParams: Record<string, string | number | boolean | undefined> = {
      origin: params.origin,
      currency: params.currency || DEFAULTS.CURRENCY,
      market: params.market,
    };

    const response = await this.cachedRequest<CityDirectionsResponse>(
      AVIASALES_ENDPOINTS.CITY_DIRECTIONS,
      'flights.directions.city',
      cleanParams,
    );

    if (!response.success || !response.data) {
      return response as unknown as ApiResponse<Record<string, RawCityDirection>>;
    }

    // v1/city-directions уже возвращает нужный формат объекта
    return {
      ...response,
      data: response.data.data, // { "AER": {...}, "CDG": {...} }
    };
  }

  // ============================================
  // УТИЛИТЫ
  // ============================================

}

// Singleton instance
export const aviasalesProvider = new AviasalesProvider();

// Re-export types
export * from './types';
export * from './endpoints';
