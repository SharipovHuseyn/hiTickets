// cms/src/integrations/etg/core/http-client.ts

import type { EtgConfig } from '../config';

export interface EtgRequestOptions {
  body: unknown;    // Required — POST-only client; there is no GET
  timeout?: number; // Overrides config.timeout for this single call
}

export interface EtgHttpResponse<T> {
  ok: boolean;
  status: number;
  statusText: string;
  data: T;
  duration: number;
}

export class EtgHttpClient {
  private config: EtgConfig;
  private authHeader: string;

  constructor(config: EtgConfig) {
    this.config = config;
    // Compute once — credentials don't change between requests
    // Note: endpoints must start with '/' since baseUrl has no trailing slash
    const credentials = `${config.keyId}:${config.apiKey}`;
    this.authHeader = `Basic ${Buffer.from(credentials).toString('base64')}`;
  }

  async request<T>(endpoint: string, options: EtgRequestOptions): Promise<EtgHttpResponse<T>> {
    const startTime = Date.now();
    const timeout = options.timeout ?? this.config.timeout;
    const url = `${this.config.baseUrl}${endpoint}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    console.log(`[EtgHttpClient] POST ${url}`);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': this.authHeader,
        },
        body: JSON.stringify(options.body),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const duration = Date.now() - startTime;

      // ETG API is JSON-only (we always send Accept: application/json).
      // Parse body as JSON regardless of content-type header —
      // test mocks return text/plain by default, real API returns application/json.
      let data: T;
      const text = await response.text();
      try {
        data = JSON.parse(text) as T;
      } catch {
        data = text as unknown as T;
      }

      console.log(`[EtgHttpClient] Response ${response.status} in ${duration}ms`);

      return {
        ok: response.ok,
        status: response.status,
        statusText: response.statusText,
        data,
        duration,
      };
    } catch (error) {
      clearTimeout(timeoutId);
      const duration = Date.now() - startTime;
      console.error(`[EtgHttpClient] Error after ${duration}ms:`, error);
      throw error;
    }
  }
}
