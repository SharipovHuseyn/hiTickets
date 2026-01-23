// cms/src/integrations/travelpayouts/index.ts

// Types
export * from './types';
export * from './config';

// Core
export { HttpClient } from './core/http-client';
export { cacheManager, CacheManager } from './core/cache-manager';
export { rateLimiter, RateLimiter } from './core/rate-limiter';
export { providerRegistry } from './core/provider-registry';

// Base
export { BaseProvider } from './providers/base-provider';

// Providers
export { aviasalesProvider, AviasalesProvider } from './providers/aviasales';

// Utils
export { getCityFromGeo, getCountryFromGeo, parseGeoHeaders } from './utils/geo';

// Регистрация провайдеров
import { aviasalesProvider } from './providers/aviasales';
import { providerRegistry } from './core/provider-registry';

providerRegistry.register('aviasales', aviasalesProvider);
