// cms/src/integrations/travelpayouts/providers/aviasales/types.ts

// ============================================
// BADGE TYPES (для маркировки билетов)
// ============================================

export type TicketBadge = 'cheapest' | 'fastest' | 'long_layover';

// ============================================
// RAW API RESPONSES (согласно документации API v2)
// https://travelpayouts.github.io/slate/?shell#flight-data-access-api-v2
// ============================================

/**
 * Ответ /v2/prices/latest
 * Цены, найденные пользователями за последние 48 часов
 */
export interface LatestPricesResponse {
  success: boolean;
  data: RawLatestPrice[];
}

export interface RawLatestPrice {
  show_to_affiliates: boolean;
  trip_class: 0 | 1 | 2; // 0 - эконом, 1 - бизнес, 2 - первый
  origin: string; // IATA код города вылета
  destination: string; // IATA код города прилёта
  depart_date: string; // YYYY-MM-DD
  return_date: string | ''; // YYYY-MM-DD или пустая строка
  number_of_changes: number; // Количество пересадок
  value: number; // Цена в указанной валюте
  found_at: string; // ISO datetime когда найден
  distance: number; // Расстояние в км
  actual: boolean; // Актуальность предложения
}

/**
 * Ответ /v2/prices/month-matrix
 * Календарь цен на месяц, сгруппированный по пересадкам
 */
export interface MonthMatrixResponse {
  success: boolean;
  data: RawMonthMatrixPrice[];
}

export interface RawMonthMatrixPrice {
  show_to_affiliates: boolean;
  trip_class: 0 | 1 | 2;
  origin: string;
  destination: string;
  depart_date: string;
  return_date: string | '';
  number_of_changes: number;
  value: number;
  found_at: string;
  distance: number;
  actual: boolean;
}

/**
 * Ответ /v2/prices/nearest-places-matrix
 * Цены на ближайшие к целевым города
 */
export interface NearestPlacesMatrixResponse {
  prices: RawNearestPlace[];
  origins: string[];
  destinations: string[];
  errors?: Record<string, unknown>;
}

export interface RawNearestPlace {
  value: number;
  trip_class: 0 | 1 | 2;
  show_to_affiliates: boolean;
  return_date: string;
  origin: string;
  number_of_changes: number;
  gate: string; // Агент (AMADEUS и др.)
  found_at: string;
  duration: number | null; // Длительность полёта в минутах
  distance: number;
  destination: string;
  depart_date: string;
  actual: boolean;
}

/**
 * Ответ /v2/prices/week-matrix
 * Недельная матрица цен
 */
export interface WeekMatrixResponse {
  success: boolean;
  data: RawWeekMatrixPrice[];
}

export interface RawWeekMatrixPrice {
  show_to_affiliates: boolean;
  trip_class: 0 | 1 | 2;
  origin: string;
  destination: string;
  depart_date: string;
  return_date: string;
  number_of_changes: number;
  value: number;
  found_at: string;
  distance: number;
  actual: boolean;
}

// ============================================
// API v1 RESPONSES (для совместимости)
// ============================================

/**
 * Ответ /v1/prices/cheap
 */
export interface CheapPricesResponse {
  success: boolean;
  data: Record<string, Record<string, RawCheapPrice>>; // destination -> index -> price
  currency: string;
}

export interface RawCheapPrice {
  price: number;
  airline: string;
  flight_number: number;
  departure_at: string; // ISO datetime
  return_at: string | null;
  expires_at: string; // Когда цена устареет (UTC+0)
}

/**
 * Ответ /v1/prices/direct (только прямые рейсы)
 */
export interface DirectPricesResponse {
  success: boolean;
  data: Record<string, Record<string, RawDirectPrice>>;
  currency: string;
}

export interface RawDirectPrice {
  price: number;
  airline: string;
  flight_number: number;
  departure_at: string;
  return_at: string | null;
  expires_at: string;
}

/**
 * Ответ /v1/prices/calendar
 * Билеты на каждый день месяца
 */
export interface CalendarPricesResponse {
  success: boolean;
  data: Record<string, RawCalendarPrice>; // date -> price
  currency: string;
}

export interface RawCalendarPrice {
  origin: string;
  destination: string;
  price: number;
  transfers: number;
  airline: string;
  flight_number: number;
  departure_at: string;
  return_at: string | null;
  expires_at: string;
}

/**
 * Ответ /v1/city-directions
 * Популярные направления из города
 */
export interface CityDirectionsResponse {
  success: boolean;
  data: Record<string, RawCityDirection>; // destination -> direction
  currency: string;
  error: null | string;
}

export interface RawCityDirection {
  origin: string;
  destination: string;
  price: number;
  transfers: number;
  airline: string;
  flight_number: number;
  departure_at: string;
  return_at: string | null;
  expires_at: string;
}

/**
 * Ответ /v1/prices/monthly
 * Самые дешёвые билеты по месяцам
 */
export interface MonthlyPricesResponse {
  success: boolean;
  data: Record<string, RawMonthlyPrice>; // YYYY-MM -> price
  currency: string;
  error: null | string;
}

export interface RawMonthlyPrice {
  origin: string;
  destination: string;
  price: number;
  transfers: number;
  airline: string;
  flight_number: number;
  departure_at: string;
  return_at: string | null;
  expires_at: string;
}

// ============================================
// API v3 RESPONSES (ПРЕДПОЧТИТЕЛЬНЫЕ)
// ============================================

/**
 * Ответ /aviasales/v3/prices_for_dates
 * Самые дешёвые билеты на определённые даты
 */
export interface PricesForDatesResponse {
  success: boolean;
  data: RawPriceForDate[];
  currency: string;
}

export interface RawPriceForDate {
  origin: string;
  destination: string;
  origin_airport: string;
  destination_airport: string;
  price: number;
  airline: string;
  flight_number: string;
  departure_at: string; // ISO datetime с timezone
  return_at: string | null;
  transfers: number;
  return_transfers: number;
  duration: number; // Общая длительность в минутах
  duration_to: number; // Длительность туда
  duration_back: number; // Длительность обратно
  link: string; // Ссылка для бронирования
}

/**
 * Ответ /aviasales/v3/grouped_prices
 * Сгруппированные цены по датам или месяцам
 */
export interface GroupedPricesResponse {
  success: boolean;
  data: Record<string, RawGroupedPrice>; // date/month -> price
  currency: string;
}

export interface RawGroupedPrice {
  origin: string;
  destination: string;
  origin_airport: string;
  destination_airport: string;
  price: number;
  airline: string;
  flight_number: string;
  departure_at: string;
  return_at: string | null;
  transfers: number;
  return_transfers: number;
  duration: number;
  link: string;
}

/**
 * Ответ /aviasales/v3/get_latest_prices
 * Цены за период
 */
export interface GetLatestPricesResponse {
  success: boolean;
  data: RawLatestPriceV3[];
}

export interface RawLatestPriceV3 {
  show_to_affiliates: boolean;
  origin: string;
  destination: string;
  depart_date: string;
  return_date: string;
  number_of_changes: number;
  value: number;
  found_at: string;
  distance: number;
  actual: boolean;
  trip_class?: 0 | 1 | 2;
  duration?: number;
}

/**
 * Ответ /aviasales/v3/get_special_offers
 * Спецпредложения
 */
export interface SpecialOffersResponse {
  success: boolean;
  currency: string;
  data: RawSpecialOffer[];
}

export interface RawSpecialOffer {
  airline: string;
  airline_title: string;
  color: string; // RGB цвет бренда
  departure_at: string;
  destination: string;
  destination_airport: string;
  destination_name: string;
  duration: number;
  flight_number: string;
  link: string;
  mini_title: string;
  origin: string;
  origin_airport: string;
  origin_name: string;
  price: number;
  title: string;
  return_at?: string;
}

/**
 * Ответ /aviasales/v3/get_popular_directions
 * Популярные направления В город
 */
export interface PopularDirectionsResponse {
  success: boolean;
  currency: string;
  data: {
    destination: {
      city_name: string;
      country_name: string;
      declension: string;
    };
    origin: RawPopularOrigin[];
  };
}

export interface RawPopularOrigin {
  city_name: string;
  city_iata: string;
  departure_at: string;
  return_at: string;
  price: number;
  declensions: Record<string, string>;
}

/**
 * Ответ /aviasales/v3/search_by_price_range
 * Поиск по диапазону цен
 */
export interface SearchByPriceRangeResponse {
  success: boolean;
  currency: string;
  data: RawPriceRangeResult[];
}

export interface RawPriceRangeResult {
  departure_at: string;
  destination_airport: string;
  destination_code: string;
  destination_name: string;
  duration: number;
  link: string;
  origin_airport: string;
  origin_code: string;
  origin_name: string;
  price: number;
  transfers: number;
}

// ============================================
// ПАРАМЕТРЫ ЗАПРОСОВ API v3 (ПРЕДПОЧТИТЕЛЬНЫЕ)
// ============================================

/**
 * Параметры /aviasales/v3/prices_for_dates
 * Самые дешёвые билеты на определённые даты
 */
export interface PricesForDatesParams {
  origin?: string; // IATA код вылета (обязателен если нет destination)
  destination?: string; // IATA код прилёта (обязателен если нет origin)
  departure_at?: string; // Дата вылета YYYY-MM или YYYY-MM-DD
  return_at?: string; // Дата возвращения (пусто = в один конец)
  one_way?: boolean; // true = 1 билет, false = больше вариантов (default: true)
  direct?: boolean; // Только прямые рейсы (default: false)
  currency?: string; // Валюта (default: rub)
  market?: string; // Маркет данных (default: ru)
  limit?: number; // Количество записей (default: 30, max: 1000)
  page?: number; // Номер страницы
  sorting?: 'price' | 'route' | 'distance_unit_price'; // Сортировка (default: price)
  unique?: boolean; // Только уникальные направления (default: false)
}

/**
 * Параметры /aviasales/v3/grouped_prices
 * Сгруппированные цены
 */
export interface GroupedPricesParams {
  origin: string; // IATA код вылета (ОБЯЗАТЕЛЬНЫЙ)
  destination: string; // IATA код прилёта (ОБЯЗАТЕЛЬНЫЙ)
  departure_at?: string; // Дата вылета YYYY-MM или YYYY-MM-DD
  return_at?: string; // Дата возвращения
  group_by?: 'departure_at' | 'month'; // Группировка (default: departure_at)
  direct?: boolean; // Только прямые (default: false)
  currency?: string; // Валюта (default: rub)
  market?: string; // Маркет (default: ru)
  min_trip_duration?: number; // Минимальная длительность поездки (дней)
  max_trip_duration?: number; // Максимальная длительность поездки (дней)
}

/**
 * Параметры /aviasales/v3/get_latest_prices
 * Цены за период
 */
export interface GetLatestPricesParams {
  origin?: string; // IATA код (default: MOW)
  destination?: string; // IATA код прилёта
  beginning_of_period?: string; // Начало периода
  period_type?: 'year' | 'month' | 'day'; // Формат периода
  group_by?: 'dates' | 'directions'; // Группировка
  one_way?: boolean; // В одну сторону (default: true)
  page?: number; // Страница (default: 1)
  limit?: number; // Кол-во результатов
  sorting?: 'price' | 'route' | 'distance_unit_price';
  trip_duration?: number; // Длительность путешествия
  trip_class?: 0 | 1 | 2; // Класс: 0-эконом, 1-бизнес, 2-первый
  currency?: string;
  market?: string;
}

/**
 * Параметры /aviasales/v3/get_special_offers
 * Спецпредложения
 */
export interface SpecialOffersParams {
  origin?: string; // IATA вылета (auto по IP если не указан)
  destination?: string; // IATA прилёта
  airline?: string; // IATA авиакомпании
  locale?: string; // Язык результата
  currency?: string; // Валюта (default: rub)
  market?: string; // Маркет (default: ru)
}

/**
 * Параметры /aviasales/v3/get_popular_directions
 * Популярные направления В город
 */
export interface PopularDirectionsParams {
  destination: string; // IATA код города назначения (ОБЯЗАТЕЛЬНЫЙ)
  locale?: string; // Язык результата
  currency?: string; // Валюта (default: rub)
  limit?: number; // Количество (1-30, default: 30)
  page?: number; // Страница
}

/**
 * Параметры /aviasales/v3/search_by_price_range
 * Поиск по диапазону цен
 */
export interface SearchByPriceRangeParams {
  origin: string; // IATA аэропорта вылета (ОБЯЗАТЕЛЬНЫЙ)
  destination: string; // IATA аэропорта прилёта (ОБЯЗАТЕЛЬНЫЙ)
  value_min: number; // Минимальная стоимость (ОБЯЗАТЕЛЬНЫЙ)
  value_max: number; // Максимальная стоимость (ОБЯЗАТЕЛЬНЫЙ)
  one_way?: boolean; // В одну сторону (default: true)
  direct?: boolean; // Только прямые (default: false)
  locale?: string; // Язык (default: ru)
  currency?: string; // Валюта (default: rub)
  market?: string; // Маркет (default: ru)
  limit?: number; // Количество записей
  page?: number; // Страница
}

// ============================================
// ПАРАМЕТРЫ ЗАПРОСОВ API v2 (совместимость)
// ============================================

/**
 * Параметры /v2/prices/month-matrix
 * Календарь цен на месяц
 */
export interface MonthMatrixParams {
  origin?: string; // IATA код (default: LED)
  destination?: string; // IATA код (default: HKT)
  month?: string; // YYYY-MM-DD (default: следующий месяц)
  show_to_affiliates?: boolean; // Только партнёрские (default: true)
  trip_duration?: number; // Длительность пребывания (недели)
  one_way?: boolean; // В одну сторону (default: true)
  limit?: number; // Дней (default: 30, для 31 дня: limit=31)
  currency?: string;
  market?: string;
}

/**
 * Параметры /v2/prices/nearest-places-matrix
 * Цены на ближайшие города
 */
export interface NearestPlacesMatrixParams {
  origin: string; // IATA код города/страны (ОБЯЗАТЕЛЬНЫЙ)
  destination: string; // IATA код города/страны (ОБЯЗАТЕЛЬНЫЙ)
  depart_date?: string; // YYYY-MM-DD
  return_date?: string; // YYYY-MM-DD
  distance?: number; // Радиус поиска соседних городов (км)
  limit?: number; // Количество вариантов (1-20). ОБЯЗАТЕЛЕН для альтернатив
  flexibility?: number; // Расширение диапазона дат (0-7 дней)
  show_to_affiliates?: boolean;
  currency?: string;
  market?: string;
}

/**
 * Параметры /v2/prices/week-matrix
 * Недельная матрица цен (±3-4 дня от указанных дат)
 */
export interface WeekMatrixParams {
  origin?: string; // IATA код (default: LED)
  destination?: string; // IATA код (default: HKT)
  depart_date: string; // YYYY-MM-DD (ОБЯЗАТЕЛЬНЫЙ)
  return_date: string; // YYYY-MM-DD (ОБЯЗАТЕЛЬНЫЙ)
  show_to_affiliates?: boolean;
  currency?: string;
  market?: string;
}

// ============================================
// ПАРАМЕТРЫ ЗАПРОСОВ API v1 (устаревшие — использовать v3)
// ============================================

/**
 * @deprecated Используйте PricesForDatesParams с direct=false
 */
export interface CheapPricesParams {
  origin: string;
  destination?: string;
  depart_date?: string;
  return_date?: string;
  currency?: string;
  market?: string;
  page?: number;
}

/**
 * @deprecated Используйте PricesForDatesParams с direct=true
 */
export interface DirectPricesParams {
  origin: string;
  destination?: string;
  depart_date?: string;
  return_date?: string;
  currency?: string;
  market?: string;
}

/**
 * @deprecated Используйте GroupedPricesParams с group_by=departure_at
 * Лимит: 10 запросов в секунду
 */
export interface CalendarPricesParams {
  origin: string;
  destination: string;
  departure_date?: string; // YYYY-MM (пусто = год вперёд)
  return_date?: string;
  calendar_type?: 'departure_date' | 'return_date';
  trip_duration?: number;
  currency?: string;
  market?: string;
}

/**
 * @deprecated Используйте PricesForDatesParams с sorting=route&unique=true
 */
export interface CityDirectionsParams {
  origin: string;
  currency?: string;
  market?: string;
}

/**
 * @deprecated Используйте GroupedPricesParams с group_by=month без дат
 */
export interface MonthlyPricesParams {
  origin: string;
  destination: string;
  currency?: string;
}

/**
 * Контекст геолокации для персонализации
 * (получается через /whereami)
 */
export interface GeoContext {
  iata: string; // IATA код ближайшего аэропорта
  name: string; // Название города
  country_code: string; // ISO код страны
  country_name: string; // Название страны
  coordinates: {
    lat: number;
    lon: number;
  };
}

// ============================================
// НОРМАЛИЗОВАННЫЕ ТИПЫ (для Frontend)
// Преобразование из Raw в удобный формат
// ============================================

/**
 * Нормализованный авиабилет
 * Унифицированный формат для всех источников данных
 */
export interface NormalizedFlight {
  id: string; // Уникальный ID (hash от маршрута+даты+цены)

  // Маршрут
  origin: string; // IATA код города
  originAirport?: string; // IATA код аэропорта (если доступен)
  destination: string; // IATA код города
  destinationAirport?: string; // IATA код аэропорта (если доступен)
  distance?: number; // Расстояние в км

  // Даты
  departDate: string; // YYYY-MM-DD
  returnDate: string | null; // YYYY-MM-DD или null для one-way
  arrivalDate?: string; // ISO datetime расчётное время прибытия (departDate + duration)

  // Цена
  price: number; // Цена в указанной валюте
  currency: string; // Код валюты (RUB, USD, EUR)
  tripClass: 0 | 1 | 2; // 0-эконом, 1-бизнес, 2-первый

  // Рейс
  airline?: string; // IATA код авиакомпании
  flightNumber?: string; // Номер рейса
  transfers: number; // Количество пересадок
  duration?: number; // Общая длительность в минутах
  gate?: string; // Агент/GDS (AMADEUS и др.)

  // Метаданные
  actual: boolean; // Актуальность предложения
  foundAt: Date; // Когда найден билет
  fetchedAt: Date; // Когда получены данные

  // Ссылки
  bookingUrl?: string; // Ссылка на бронирование (если доступна)

  // Бейджи (маркеры)
  badges: TicketBadge[]; // Массив бейджей (cheapest, fastest, long_layover)
}

/**
 * Нормализованное направление
 * Популярное направление из города
 */
export interface NormalizedDirection {
  id: string;
  origin: string;
  destination: string;
  price: number;
  currency: string;
  airline?: string;
  transfers: number;
  departDate: string;
  returnDate: string | null;
  duration?: number; // Длительность полета в минутах
  arrivalDate?: string; // Рассчитанное время прибытия (departDate + duration)
  expiresAt: Date;
  fetchedAt: Date;
  badges: TicketBadge[]; // Массив бейджей (cheapest, fastest, long_layover)
}

/**
 * Нормализованная цена в календаре
 */
export interface NormalizedCalendarPrice {
  date: string; // YYYY-MM-DD
  price: number;
  currency: string;
  origin: string;
  destination: string;
  airline?: string;
  transfers: number;
  duration?: number; // Duration in minutes
  tripClass: 0 | 1 | 2;
  distance?: number;
  returnDate: string | null;
  actual: boolean;
  fetchedAt: Date;
}

/**
 * Сгруппированные цены для виджета
 */
export interface PricesByMonth {
  month: string; // YYYY-MM
  minPrice: number;
  avgPrice: number;
  currency: string;
  pricesCount: number;
  prices: NormalizedCalendarPrice[];
}
