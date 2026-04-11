// cms/tests/unit/etg/config.spec.ts
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const VALID_ENV = {
  ETG_KEY_ID: 'test-key-id',
  ETG_API_KEY: 'test-api-key',
  ETG_BASE_URL: 'https://api.worldota.net',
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
    expect(config.baseUrl).toBe('https://api.worldota.net');
    expect(config.marker).toBe('test-marker');
    expect(config.timeout).toBe(120_000);
  });

  it('defaults baseUrl to production URL when ETG_BASE_URL is not set', async () => {
    delete process.env.ETG_BASE_URL;
    const { getEtgConfig } = await import('@/integrations/etg/config');
    const config = getEtgConfig();
    expect(config.baseUrl).toBe('https://api.worldota.net');
  });

  it('throws when ETG_KEY_ID is missing', async () => {
    delete process.env.ETG_KEY_ID;
    const { getEtgConfig } = await import('@/integrations/etg/config');
    expect(() => getEtgConfig()).toThrow('ETG_KEY_ID');
  });

  it('throws when ETG_API_KEY is missing', async () => {
    delete process.env.ETG_API_KEY;
    const { getEtgConfig } = await import('@/integrations/etg/config');
    expect(() => getEtgConfig()).toThrow('ETG_API_KEY');
  });

  it('returns null marker when ETG_MARKER is not set', async () => {
    delete process.env.ETG_MARKER;
    const { getEtgConfig } = await import('@/integrations/etg/config');
    const config = getEtgConfig();
    expect(config.marker).toBeNull();
  });
});

describe('getAffiliateMarker()', () => {
  beforeEach(() => {
    vi.resetModules();
  });
  afterEach(() => {
    delete process.env.ETG_MARKER;
  });

  it('returns marker when ETG_MARKER is set', async () => {
    process.env.ETG_MARKER = 'my-affiliate-marker';
    const { getAffiliateMarker } = await import('@/integrations/etg/config');
    expect(getAffiliateMarker()).toBe('my-affiliate-marker');
  });

  it('throws when ETG_MARKER is not set', async () => {
    delete process.env.ETG_MARKER;
    const { getAffiliateMarker } = await import('@/integrations/etg/config');
    expect(() => getAffiliateMarker()).toThrow('ETG_MARKER is required for affiliate URL generation');
  });
});
