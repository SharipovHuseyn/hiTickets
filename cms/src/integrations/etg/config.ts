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
    marker:  getEnv('ETG_MARKER'),
    timeout: 120_000,
  };
}

// Note: Do not export a constant here - it would be evaluated at import time
// before dotenv loads. Use getEtgConfig() function instead.
