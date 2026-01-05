// cms/tests/unit/travelpayouts/rate-limiter.spec.ts

import { describe, it, expect, beforeEach } from 'vitest';
import { RateLimiter } from '@/integrations/travelpayouts/core/rate-limiter';

describe('RateLimiter', () => {
  let limiter: RateLimiter;

  beforeEach(() => {
    limiter = new RateLimiter();
  });

  it('should register a provider', () => {
    limiter.register('test-provider', {
      maxTokens: 10,
      windowMs: 1000,
    });

    const status = limiter.getStatus('test-provider');
    expect(status).toBeDefined();
    expect(status?.total).toBe(10);
    expect(status?.remaining).toBe(10);
  });

  it('should acquire tokens successfully', () => {
    limiter.register('test-provider', {
      maxTokens: 5,
      windowMs: 1000,
    });

    expect(limiter.acquire('test-provider')).toBe(true);
    expect(limiter.acquire('test-provider')).toBe(true);
    
    const status = limiter.getStatus('test-provider');
    expect(status?.remaining).toBe(3);
  });

  it('should reject when tokens are exhausted', () => {
    limiter.register('test-provider', {
      maxTokens: 2,
      windowMs: 1000,
    });

    expect(limiter.acquire('test-provider')).toBe(true);
    expect(limiter.acquire('test-provider')).toBe(true);
    expect(limiter.acquire('test-provider')).toBe(false);

    const status = limiter.getStatus('test-provider');
    expect(status?.isLimited).toBe(true);
  });

  it('should refill tokens after window expires', async () => {
    limiter.register('test-provider', {
      maxTokens: 2,
      windowMs: 100, // 100ms window
    });

    limiter.acquire('test-provider');
    limiter.acquire('test-provider');
    expect(limiter.acquire('test-provider')).toBe(false);

    // Wait for window to expire
    await new Promise(resolve => setTimeout(resolve, 150));

    expect(limiter.acquire('test-provider')).toBe(true);
  });

  it('should return wait time when limited', () => {
    limiter.register('test-provider', {
      maxTokens: 1,
      windowMs: 1000,
    });

    limiter.acquire('test-provider');
    const waitTime = limiter.getWaitTime('test-provider');
    
    expect(waitTime).toBeGreaterThan(0);
    expect(waitTime).toBeLessThanOrEqual(1000);
  });

  it('should allow unregistered providers', () => {
    expect(limiter.acquire('unknown-provider')).toBe(true);
  });
});
