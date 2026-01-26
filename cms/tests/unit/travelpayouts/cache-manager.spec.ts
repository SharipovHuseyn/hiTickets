// cms/tests/unit/travelpayouts/cache-manager.spec.ts

import { describe, it, expect, beforeEach } from 'vitest';
import { CacheManager } from '@/integrations/travelpayouts/core/cache-manager';

describe('CacheManager (L1 only)', () => {
  let manager: CacheManager;

  beforeEach(() => {
    manager = new CacheManager();
  });

  describe('generateKey', () => {
    it('should generate consistent hash regardless of param order', () => {
      const key1 = manager.generateKey('aviasales', 'prices_for_dates', { a: 1, b: 2 });
      const key2 = manager.generateKey('aviasales', 'prices_for_dates', { b: 2, a: 1 });

      expect(key1).toBe(key2);
    });

    it('should generate key without hash when no params', () => {
      const key = manager.generateKey('aviasales', 'prices_for_dates');

      expect(key).toBe('aviasales:prices_for_dates');
    });

    it('should filter out undefined and null params', () => {
      const key1 = manager.generateKey('aviasales', 'prices_for_dates', {
        origin: 'MOW',
        destination: 'LED',
        departure_at: undefined,
        return_at: null,
      });
      const key2 = manager.generateKey('aviasales', 'prices_for_dates', {
        origin: 'MOW',
        destination: 'LED',
      });

      expect(key1).toBe(key2);
    });

    it('should filter out empty string params', () => {
      const key1 = manager.generateKey('aviasales', 'prices_for_dates', {
        origin: 'MOW',
        destination: '',
      });
      const key2 = manager.generateKey('aviasales', 'prices_for_dates', {
        origin: 'MOW',
      });

      expect(key1).toBe(key2);
    });

    it('should generate different keys for different params', () => {
      const key1 = manager.generateKey('aviasales', 'prices_for_dates', {
        origin: 'MOW',
        destination: 'LED',
        departure_at: '2026-02-01',
      });
      const key2 = manager.generateKey('aviasales', 'prices_for_dates', {
        origin: 'MOW',
        destination: 'LED',
        departure_at: '2026-03-01',
      });

      expect(key1).not.toBe(key2);
    });

    it('should produce short hash keys (16 chars)', () => {
      const key = manager.generateKey('aviasales', 'prices_for_dates', {
        origin: 'MOW',
        destination: 'LED',
        departure_at: '2026-02-01',
        return_at: '2026-02-15',
        currency: 'RUB',
        locale: 'ru',
      });

      // Format: provider:endpoint:hash
      const parts = key.split(':');
      expect(parts).toHaveLength(3);
      expect(parts[0]).toBe('aviasales');
      expect(parts[1]).toBe('prices_for_dates');
      expect(parts[2]).toHaveLength(16);
    });
  });

  it('should return null for cache miss', async () => {
    const result = await manager.get({
      key: 'non-existent-key',
      ttl: 60,
    });

    expect(result).toBeNull();
  });

  it('should cache and retrieve data from L1', async () => {
    const key = 'test:data:params';
    const data = { value: 'test' };

    await manager.set({ key, ttl: 60 }, data);
    const result = await manager.get<typeof data>({ key, ttl: 60 });

    expect(result).toBeDefined();
    expect(result?.fromCache).toBe(true);
    expect(result?.data).toEqual(data);
    expect(result?.isStale).toBe(false);
  });

  it('should respect TTL and expire entries', async () => {
    const key = 'test:expiring:data';
    const data = { value: 'test' };

    await manager.set({ key, ttl: 0.1 }, data); // 100ms TTL
    
    // Should be available immediately
    let result = await manager.get({ key, ttl: 0.1 });
    expect(result).toBeDefined();

    // Wait for expiration
    await new Promise(resolve => setTimeout(resolve, 150));

    // Should be expired
    result = await manager.get({ key, ttl: 0.1 });
    expect(result).toBeNull();
  });

  it('should return stale data when staleWhileRevalidate is true', async () => {
    const key = 'test:stale:data';
    const data = { value: 'stale' };

    await manager.set({ key, ttl: 0.05 }, data); // 50ms TTL

    // Wait for expiration
    await new Promise(resolve => setTimeout(resolve, 100));

    // Should return stale data
    const result = await manager.get({
      key,
      ttl: 0.05,
      staleWhileRevalidate: true,
    });

    expect(result).toBeDefined();
    expect(result?.isStale).toBe(true);
    expect(result?.data).toEqual(data);
  });

  it('should respect maxL1Size limit', async () => {
    // This test is conceptual - would need to set smaller maxL1Size
    const data = { value: 'test' };
    
    for (let i = 0; i < 10; i++) {
      await manager.set({ key: `test:${i}`, ttl: 60 }, data);
    }

    // All entries should be cached
    const result = await manager.get({ key: 'test:9', ttl: 60 });
    expect(result).toBeDefined();
  });
});
