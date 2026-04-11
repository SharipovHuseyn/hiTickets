// cms/src/integrations/etg/config.ts

function getEnv(name: string, required = true): string {
  const value = process.env[name];
  if (required && !value) {
    throw new Error(`Missing required env: ${name}`);
  }
  return value || '';
}

export interface EtgConfig {
  keyId: string;
  apiKey: string;
  baseUrl: string;
  marker: string | null; // Optional: only required for affiliate URL generation
  timeout: number;
}

export function getEtgConfig(): EtgConfig {
  return {
    keyId:   getEnv('ETG_KEY_ID'),
    apiKey:  getEnv('ETG_API_KEY'),
    baseUrl: getEnv('ETG_BASE_URL', false) || 'https://api.worldota.net',
    marker:  getEnv('ETG_MARKER', false) || null, // Optional for dump imports
    timeout: 120_000,
  };
}

/**
 * Get affiliate marker. Throws if not configured.
 * Use this when building affiliate URLs (Phase 9+).
 */
export function getAffiliateMarker(): string {
  const marker = process.env.ETG_MARKER;
  if (!marker) {
    throw new Error('ETG_MARKER is required for affiliate URL generation. Contact ETG account manager to obtain your marker.');
  }
  return marker;
}

// Note: Do not export a constant here - it would be evaluated at import time
// before dotenv loads. Use getEtgConfig() function instead.
