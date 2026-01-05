// cms/src/integrations/travelpayouts/utils/geo.ts

import { geoConfig } from '../config';
import type { VisitorGeo } from '../types';

/**
 * Маппинг страна → главный город (IATA)
 */
const COUNTRY_TO_CITY: Record<string, string> = {
  RU: 'MOW', // Москва
  KZ: 'ALA', // Алматы
  BY: 'MSQ', // Минск
  UA: 'IEV', // Киев
  UZ: 'TAS', // Ташкент
  AM: 'EVN', // Ереван
  AZ: 'BAK', // Баку
  GE: 'TBS', // Тбилиси
  MD: 'KIV', // Кишинёв
  KG: 'FRU', // Бишкек
  TJ: 'DYU', // Душанбе
  TM: 'ASB', // Ашхабад
  US: 'NYC', // Нью-Йорк
  GB: 'LON', // Лондон
  DE: 'BER', // Берлин
  FR: 'PAR', // Париж
  TR: 'IST', // Стамбул
  AE: 'DXB', // Дубай
  TH: 'BKK', // Бангкок
  CN: 'PEK', // Пекин
};

/**
 * Получить IATA код города по геолокации
 */
export function getCityFromGeo(geo: VisitorGeo): string {
  // Если город известен — возвращаем его
  if (geo.city) {
    return geo.city.toUpperCase();
  }

  // Если известна страна — берём главный город
  if (geo.country) {
    const countryCode = geo.country.toUpperCase();
    const cityCode = COUNTRY_TO_CITY[countryCode];
    if (cityCode) {
      return cityCode;
    }
  }

  // Fallback на дефолтный город
  return geoConfig.defaultCity;
}

/**
 * Получить код страны из геолокации
 */
export function getCountryFromGeo(geo: VisitorGeo): string {
  return geo.country?.toUpperCase() || geoConfig.defaultCountry;
}

/**
 * Извлечь геоданные из HTTP заголовков (Cloudflare, nginx)
 */
export function parseGeoHeaders(headers: Headers): VisitorGeo {
  return {
    ip: headers.get('cf-connecting-ip') || 
        headers.get('x-forwarded-for') || 
        headers.get('x-real-ip') || 
        'unknown',
    country: headers.get('cf-ipcountry') || undefined,
    city: headers.get('cf-ipcity') || undefined,
    region: headers.get('cf-region') || undefined,
    timezone: headers.get('cf-timezone') || undefined,
  };
}
