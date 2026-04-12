import type {
	HotelSearchRequest,
	HotelSearchResponse,
	HotelPageRequest,
	HotelPageResponse
} from '$lib/types/hotels';

/**
 * Custom error class for hotel API failures.
 * Carries HTTP status and optional error code from the server.
 */
export class HotelApiError extends Error {
	constructor(
		message: string,
		public readonly status: number,
		public readonly code?: string
	) {
		super(message);
		this.name = 'HotelApiError';
	}
}

/**
 * Client for the hotel search and detail API endpoints.
 * Uses native fetch with timeout support and automatic retry on server errors.
 */
export class HotelApiClient {
	private readonly baseUrl: string;
	private readonly timeout: number;
	private readonly maxRetries: number;

	constructor(
		baseUrl: string = '/api/v1/hotels',
		options?: { timeout?: number; maxRetries?: number }
	) {
		this.baseUrl = baseUrl;
		this.timeout = options?.timeout ?? 30_000;
		this.maxRetries = options?.maxRetries ?? 1;
	}

	/**
	 * Search for hotels matching the given criteria.
	 * Routes to different endpoints based on search type:
	 * - hid provided: search by specific hotel ID via /search/by-ids
	 * - regionId/cityCode: search by region via /search
	 * @param params - Search parameters (city, dates, guests, filters).
	 * @returns Typed search response with hotel cards.
	 */
	async search(params: HotelSearchRequest): Promise<HotelSearchResponse> {
		// If searching for a specific hotel by hid, use the by-ids endpoint
		if (params.hid) {
			console.debug('[HOTEL_API] search by hid', { hid: params.hid, checkin: params.checkin });
			const byIdsBody = {
				hids: [params.hid],
				checkin: params.checkin,
				checkout: params.checkout,
				guests: params.guests,
				residency: params.residency,
				currency: params.currency,
				language: params.locale
			};
			return this.fetchWithRetry<HotelSearchResponse>(`${this.baseUrl}/search/by-ids`, byIdsBody);
		}

		// Otherwise, search by region
		console.debug('[HOTEL_API] search by region', {
			regionId: params.regionId,
			cityCode: params.cityCode,
			checkin: params.checkin
		});
		return this.fetchWithRetry<HotelSearchResponse>(`${this.baseUrl}/search`, params);
	}

	/**
	 * Load a single hotel page with available rates.
	 * @param hid - Hotel identifier.
	 * @param params - Stay parameters (dates, guests).
	 * @returns Typed hotel page response with rates and details.
	 */
	async getPage(hid: string, params: HotelPageRequest): Promise<HotelPageResponse> {
		console.debug('[HOTEL_API] getPage', { hid, checkin: params.checkin });
		return this.fetchWithRetry<HotelPageResponse>(`${this.baseUrl}/${hid}`, params);
	}

	/**
	 * Perform a POST request with JSON body, timeout, and retry on 5xx errors.
	 */
	private async fetchWithRetry<T>(url: string, body: unknown): Promise<T> {
		let lastError: HotelApiError | undefined;

		for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
			try {
				const response = await fetch(url, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify(body),
					signal: AbortSignal.timeout(this.timeout)
				});

				if (!response.ok) {
					let message = `HTTP ${response.status}`;
					let code: string | undefined;

					try {
						const errorBody = await response.json();
						if (errorBody?.error?.message) message = errorBody.error.message;
						if (errorBody?.error?.code) code = errorBody.error.code;
					} catch {
						// ignore JSON parse failure on error body
					}

					const error = new HotelApiError(message, response.status, code);

					// Only retry on server errors (5xx)
					if (response.status >= 500) {
						lastError = error;
						continue;
					}

					console.error('[HOTEL_API] Client error:', message);
					throw error;
				}

				const data = await response.json();

				if (!data.success) {
					throw new HotelApiError(
						data?.error?.message || 'Unexpected response format',
						422,
						data?.error?.code
					);
				}

				return data as T;
			} catch (err) {
				if (err instanceof HotelApiError) {
					throw err;
				}

				// Handle timeout / abort
				if (
					err instanceof DOMException &&
					(err.name === 'AbortError' || err.name === 'TimeoutError')
				) {
					console.error('[HOTEL_API] Request timeout:', url);
					throw new HotelApiError('Request timeout', 0);
				}

				// Network or other unexpected error
				console.error('[HOTEL_API] Network error:', err);
				throw new HotelApiError(err instanceof Error ? err.message : 'Network error', 0);
			}
		}

		// All retries exhausted (5xx path)
		console.error('[HOTEL_API] All retries exhausted for:', url);
		throw lastError!;
	}
}

/** Default singleton instance for application-wide use. */
export const hotelApi = new HotelApiClient();
