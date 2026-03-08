// cms/tests/unit/etg/config.spec.ts
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const VALID_ENV = {
  ETG_KEY_ID: 'test-key-id',
  ETG_API_KEY: 'test-api-key',
  ETG_BASE_URL: 'https://api-sandbox.worldota.net',
  ETG_MARKER: 'test-marker',
};

describe('getEtgConfig()', () => {
  beforeEach(() => {
    // Reset module registry so getEtgConfig() is re-evaluated each test
    vi.resetModules();
    Object.entries(VALID_ENV).forEach(([k, v]) => { process.env[k] = v; });
  });
  afterEach(() => {
    Object.keys(VALID_ENV).forEach((k) => { delete process.env[k]; });
  });

  it('returns correct values when all vars are set', async () => {
    const { getEtgConfig } = await import('@/integrations/etg/config');
    const config = getEtgConfig();
    expect(config.keyId).toBe('test-key-id');
    expect(config.apiKey).toBe('test-api-key');
    expect(config.baseUrl).toBe('https://api-sandbox.worldota.net');
    expect(config.marker).toBe('test-marker');
    expect(config.timeout).toBe(120_000);
  });

  it('defaults baseUrl to sandbox URL when ETG_BASE_URL is not set', async () => {
    delete process.env.ETG_BASE_URL;
    const { getEtgConfig } = await import('@/integrations/etg/config');
    const config = getEtgConfig();
    expect(config.baseUrl).toBe('https://api-sandbox.worldota.net');
  });

  it('throws when ETG_KEY_ID is missing', async () => {
    delete process.env.ETG_KEY_ID;
    await expect(import('@/integrations/etg/config')).rejects.toThrow('ETG_KEY_ID');
  });

  it('throws when ETG_API_KEY is missing', async () => {
    delete process.env.ETG_API_KEY;
    await expect(import('@/integrations/etg/config')).rejects.toThrow('ETG_API_KEY');
  });

  it('returns empty string for marker when ETG_MARKER is not set', async () => {
    delete process.env.ETG_MARKER;
    const { getEtgConfig } = await import('@/integrations/etg/config');
    const config = getEtgConfig();
    // ETG_MARKER is optional at config level — not needed for API requests.
    // Validated in Phase 8 affiliate link builder when actually used.
    expect(config.marker).toBe('');
  });
});
