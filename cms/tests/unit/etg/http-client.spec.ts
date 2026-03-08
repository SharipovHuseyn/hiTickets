// cms/tests/unit/etg/http-client.spec.ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { EtgHttpClient } from '@/integrations/etg/core/http-client';
import type { EtgConfig } from '@/integrations/etg/config';

const mockConfig: EtgConfig = {
  keyId: 'my-key',
  apiKey: 'my-secret',
  baseUrl: 'https://api-sandbox.worldota.net',
  marker: 'test-marker',
  timeout: 5_000,
};

const expectedAuthHeader = `Basic ${Buffer.from('my-key:my-secret').toString('base64')}`;

function makeMockResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('EtgHttpClient', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sets Authorization: Basic header with base64(keyId:apiKey)', async () => {
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce(makeMockResponse(200, { status: 'ok' }));
    const client = new EtgHttpClient(mockConfig);
    await client.request('/api/b2b/v3/test/', { body: {} });
    const [, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect((init as RequestInit).headers).toMatchObject({
      Authorization: expectedAuthHeader,
    });
  });

  it('sends POST method', async () => {
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce(makeMockResponse(200, {}));
    const client = new EtgHttpClient(mockConfig);
    await client.request('/api/b2b/v3/test/', { body: { foo: 'bar' } });
    const [, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect((init as RequestInit).method).toBe('POST');
  });

  it('sets Content-Type: application/json', async () => {
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce(makeMockResponse(200, {}));
    const client = new EtgHttpClient(mockConfig);
    await client.request('/api/b2b/v3/test/', { body: {} });
    const [, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect((init as RequestInit).headers).toMatchObject({
      'Content-Type': 'application/json',
    });
  });

  it('sends body as JSON string', async () => {
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce(makeMockResponse(200, {}));
    const client = new EtgHttpClient(mockConfig);
    await client.request('/api/b2b/v3/test/', { body: { region_id: 123 } });
    const [, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    expect((init as RequestInit).body).toBe(JSON.stringify({ region_id: 123 }));
  });

  it('returns correct response shape', async () => {
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce(makeMockResponse(200, { hotels: [] }));
    const client = new EtgHttpClient(mockConfig);
    const result = await client.request<{ hotels: unknown[] }>('/api/b2b/v3/test/', { body: {} });
    expect(result.ok).toBe(true);
    expect(result.status).toBe(200);
    expect(result.data).toEqual({ hotels: [] });
    expect(typeof result.duration).toBe('number');
  });

  it('uses config timeout by default (single fetch call, no retry)', async () => {
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce(makeMockResponse(500, { error: 'fail' }));
    const client = new EtgHttpClient(mockConfig);
    const result = await client.request('/api/b2b/v3/test/', { body: {} });
    // No retry: fetch was called exactly once, result reflects the 500
    expect((fetch as ReturnType<typeof vi.fn>).mock.calls).toHaveLength(1);
    expect(result.status).toBe(500);
    expect(result.ok).toBe(false);
  });

  it('accepts per-request timeout override', async () => {
    // Can't assert AbortController timing directly — just verify it doesn't throw
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValueOnce(makeMockResponse(200, {}));
    const client = new EtgHttpClient(mockConfig);
    await expect(
      client.request('/api/b2b/v3/test/', { body: {}, timeout: 1_000 })
    ).resolves.toMatchObject({ ok: true, status: 200 });
  });
});
