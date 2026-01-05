// cms/src/integrations/travelpayouts/core/http-client.ts

import type { ProviderConfig } from '../types';

export interface RequestOptions {
  method?: 'GET' | 'POST';
  params?: Record<string, string | number | boolean | undefined>;
  headers?: Record<string, string>;
  body?: unknown;
  timeout?: number;
  retries?: number;
}

export interface HttpResponse<T> {
  ok: boolean;
  status: number;
  statusText: string;
  data: T;
  headers: Headers;
  duration: number;
  rateLimitInfo?: {
    limit: number;
    remaining: number;
    resetIn: number;
  };
}

export class HttpClient {
  private config: ProviderConfig;

  constructor(config: ProviderConfig) {
    this.config = config;
  }

  /**
   * Выполнить HTTP запрос с retry и timeout
   */
  async request<T>(endpoint: string, options: RequestOptions = {}): Promise<HttpResponse<T>> {
    const startTime = Date.now();
    const method = options.method || 'GET';
    const timeout = options.timeout || this.config.timeout || 10000;
    const retries = options.retries ?? this.config.retries ?? 3;

    const url = this.buildUrl(endpoint, options.params);
    const headers = new Headers({
      'Accept': 'application/json',
      'Accept-Encoding': 'gzip, deflate',
      'X-Access-Token': this.config.token,
      ...options.headers,
    });

    if (method === 'POST' && options.body) {
      headers.set('Content-Type', 'application/json');
    }

    const requestInit: RequestInit = {
      method,
      headers,
      body: method === 'POST' && options.body ? JSON.stringify(options.body) : undefined,
    };

    console.log(`[HttpClient] ${method} ${url}`);

    try {
      const response = await this.fetchWithRetry(url, requestInit, retries, timeout);
      const duration = Date.now() - startTime;
      
      let data: T;
      const contentType = response.headers.get('content-type');
      if (contentType?.includes('application/json')) {
        data = await response.json() as T;
      } else {
        data = await response.text() as T;
      }

      const rateLimitInfo = this.extractRateLimitInfo(response.headers);

      console.log(`[HttpClient] Response ${response.status} in ${duration}ms`);

      return {
        ok: response.ok,
        status: response.status,
        statusText: response.statusText,
        data,
        headers: response.headers,
        duration,
        rateLimitInfo,
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error(`[HttpClient] Error after ${duration}ms:`, error);
      throw error;
    }
  }

  /**
   * Извлечь информацию о rate limits из заголовков ответа
   */
  private extractRateLimitInfo(headers: Headers): HttpResponse<unknown>['rateLimitInfo'] {
    const limit = headers.get('X-Rate-Limit');
    const remaining = headers.get('X-Rate-Limit-Remaining');
    const reset = headers.get('X-Rate-Limit-Reset');

    if (limit && remaining && reset) {
      return {
        limit: parseInt(limit, 10),
        remaining: parseInt(remaining, 10),
        resetIn: parseInt(reset, 10) - Math.floor(Date.now() / 1000),
      };
    }

    return undefined;
  }

  private buildUrl(endpoint: string, params?: Record<string, string | number | boolean | undefined>): string {
    const url = new URL(endpoint, this.config.baseUrl);
    
    // Добавить токен и marker в query params (если требуется API)
    if (this.config.marker) {
      url.searchParams.set('marker', this.config.marker);
    }

    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          url.searchParams.set(key, String(value));
        }
      });
    }

    return url.toString();
  }

  private async fetchWithRetry(
    url: string,
    init: RequestInit,
    retries: number,
    timeout: number
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Если ошибка 5xx или 429 — retry
      if (retries > 0 && (response.status >= 500 || response.status === 429)) {
        const delay = Math.pow(2, 3 - retries) * 1000; // 1s, 2s, 4s
        console.warn(`[HttpClient] Retry after ${delay}ms (status ${response.status})`);
        await this.sleep(delay);
        return this.fetchWithRetry(url, init, retries - 1, timeout);
      }

      return response;
    } catch (error) {
      clearTimeout(timeoutId);

      if (retries > 0) {
        const delay = Math.pow(2, 3 - retries) * 1000;
        console.warn(`[HttpClient] Retry after ${delay}ms (error: ${error})`);
        await this.sleep(delay);
        return this.fetchWithRetry(url, init, retries - 1, timeout);
      }

      throw error;
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
