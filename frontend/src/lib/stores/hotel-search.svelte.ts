import type { HotelSearchRequest, HotelSearchCard, StoreStatus } from '$lib/types/hotels';
import { HotelApiClient } from '$lib/services/hotel-api';

/**
 * Creates a reactive hotel search store using Svelte 5 runes.
 * Manages search state, client-side filtering by amenities, and sorting.
 *
 * @param client - HotelApiClient instance (injectable for testing)
 * @returns Reactive store object with getters and actions
 */
export function createHotelSearchStore(client: HotelApiClient = new HotelApiClient()) {
	// Core search state
	let status = $state<StoreStatus>('idle');
	let params = $state<HotelSearchRequest | null>(null);
	let results = $state<HotelSearchCard[]>([]);
	let total = $state(0);
	let currency = $state('RUB');
	let error = $state<string | null>(null);

	// Client-side filters/sort state
	let amenityFilter = $state<string[]>([]);
	let sortField = $state<'price' | 'rating' | 'stars'>('price');
	let sortOrder = $state<'asc' | 'desc'>('asc');

	/**
	 * Search for hotels with the given parameters.
	 * Resets filters/sort and fetches fresh results from the API.
	 */
	async function search(searchParams: HotelSearchRequest): Promise<void> {
		status = 'loading';
		params = searchParams;
		error = null;

		// Reset client-side filters on new search
		amenityFilter = [];
		sortField = 'price';
		sortOrder = 'asc';

		try {
			const response = await client.search(searchParams);
			results = response.data.hotels;
			total = response.meta.total;
			currency = response.data.currency;
			status = 'success';
		} catch (err) {
			error = err instanceof Error ? err.message : 'Unknown error';
			status = 'error';
			results = [];
			total = 0;
		}
	}

	/** Reset all state to initial values. */
	function reset(): void {
		status = 'idle';
		params = null;
		results = [];
		total = 0;
		currency = 'RUB';
		error = null;
		amenityFilter = [];
		sortField = 'price';
		sortOrder = 'asc';
	}

	/** Set amenity filter (client-side, applied via visibleResults). */
	function filterByAmenities(amenities: string[]): void {
		amenityFilter = amenities;
	}

	/** Set sort field and order (client-side, applied via visibleResults). */
	function sortBy(field: 'price' | 'rating' | 'stars', order: 'asc' | 'desc'): void {
		sortField = field;
		sortOrder = order;
	}

	/** Apply amenity filter and sorting to produce the visible list. */
	function computeVisibleResults(): HotelSearchCard[] {
		let filtered = results;

		// Filter by amenities — hotel must have ALL selected amenities
		if (amenityFilter.length > 0) {
			filtered = filtered.filter((card) => {
				const hotelAmenities = card.hotel?.amenities ?? [];
				return amenityFilter.every((a) => hotelAmenities.includes(a));
			});
		}

		// Sort with null values always last
		const sorted = [...filtered].sort((a, b) => {
			const aVal = getSortValue(a, sortField);
			const bVal = getSortValue(b, sortField);

			if (aVal === null && bVal === null) return 0;
			if (aVal === null) return 1;
			if (bVal === null) return -1;

			const diff = aVal - bVal;
			return sortOrder === 'asc' ? diff : -diff;
		});

		return sorted;
	}

	/** Extract the numeric sort value for a given field. */
	function getSortValue(card: HotelSearchCard, field: 'price' | 'rating' | 'stars'): number | null {
		switch (field) {
			case 'price':
				return card.rate.price;
			case 'rating':
				return card.reviews.averageRating;
			case 'stars':
				return card.hotel?.starRating ?? null;
		}
	}

	return {
		get status() {
			return status;
		},
		get params() {
			return params;
		},
		get results() {
			return results;
		},
		get total() {
			return total;
		},
		get currency() {
			return currency;
		},
		get error() {
			return error;
		},
		get visibleResults() {
			return computeVisibleResults();
		},
		get isLoading() {
			return status === 'loading';
		},
		get hasError() {
			return status === 'error';
		},
		get isEmpty() {
			return status === 'success' && results.length === 0;
		},
		search,
		reset,
		filterByAmenities,
		sortBy
	};
}
