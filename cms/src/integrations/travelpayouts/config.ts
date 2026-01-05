// cms/src/integrations/travelpayouts/config.ts

import type { ProviderConfig } from './types';

function getEnv(name: string, required = true): string {
  const value = process.env[name];
  if (required && !value) {
    throw new Error(`Missing required env: ${name}`);
  }
  return value || '';
}

/**
 * Aviasales / Travelpayouts Data API
 */
export function getAviasalesConfig(): ProviderConfig {
  return {
    name: 'aviasales',
    baseUrl: getEnv('TRAVELPAYOUTS_BASE_URL', false) || 'https://api.travelpayouts.com',
    token: getEnv('TRAVELPAYOUTS_TOKEN'),
    marker: getEnv('TRAVELPAYOUTS_MARKER', false),
    timeout: 10000,
    retries: 3,
  };
}

export const aviasalesConfig = getAviasalesConfig();

/**
 * Tutu.ru Railways API
 */
export function getTutuConfig(): ProviderConfig {
  return {
    name: 'tutu',
    baseUrl: getEnv('TUTU_BASE_URL', false) || 'https://suggest.travelpayouts.com',
    token: getEnv('TRAVELPAYOUTS_TOKEN'), // Используем общий токен
    timeout: 10000,
    retries: 2,
  };
}

export const tutuConfig = getTutuConfig();

/**
 * Общие настройки кеша
 */
export const cacheConfig = {
  get enabled() {
    return getEnv('CACHE_ENABLED', false) !== 'false';
  },
  get redisUrl() {
    return getEnv('REDIS_URL', false);
  },
  get defaultTtl() {
    return parseInt(getEnv('CACHE_DEFAULT_TTL', false) || '3600', 10);
  },
  maxL1Size: 1000, // Максимум записей в memory cache
};

/**
 * Настройки геолокации
 */
export const geoConfig = {
  get enabled() {
    return getEnv('GEO_DETECTION_ENABLED', false) !== 'false';
  },
  defaultCity: 'MOW',    // Москва по умолчанию
  defaultCountry: 'RU',
};
