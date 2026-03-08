// cms/src/integrations/etg/index.ts
// Phase 1: config + core HTTP client.

export type { EtgConfig } from './config';
export { getEtgConfig, etgConfig } from './config';

export type { EtgRequestOptions, EtgHttpResponse } from './core/http-client';
export { EtgHttpClient } from './core/http-client';
