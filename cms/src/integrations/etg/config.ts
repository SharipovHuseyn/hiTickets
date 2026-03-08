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
  marker: string;
  timeout: number;
}

export function getEtgConfig(): EtgConfig {
  return {
    keyId:   getEnv('ETG_KEY_ID'),
    apiKey:  getEnv('ETG_API_KEY'),
    baseUrl: getEnv('ETG_BASE_URL', false) || 'https://api-sandbox.worldota.net',
    // ETG_MARKER is NOT required for API requests (not sent in headers).
    // It is the affiliate partner_slug, needed only for Phase 8 affiliate link generation.
    // Validated at usage point (affiliate link builder), not at startup.
    marker:  getEnv('ETG_MARKER', false),
    timeout: 120_000,
  };
}

export const etgConfig = getEtgConfig();
