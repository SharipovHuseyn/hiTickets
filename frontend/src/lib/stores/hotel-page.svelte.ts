import type {
	HotelPageRequest,
	HotelPageData,
	RoomRate,
	StoreStatus
} from '$lib/types/hotels';
import { HotelApiClient } from '$lib/services/hotel-api';

/**
 * Creates a reactive hotel page store using Svelte 5 runes.
 * Manages loading, caching, and computed views for a single hotel's detail page.
 *
 * @param client - HotelApiClient instance (injectable for testing)
 */
export function createHotelPageStore(client: HotelApiClient = new HotelApiClient()) {
	let status = $state<StoreStatus>('idle');
	let hid = $state<string | null>(null);
	let data = $state<HotelPageData | null>(null);
	let error = $state<string | null>(null);

	async function load(hotelId: string, params: HotelPageRequest): Promise<void> {
		status = 'loading';
		hid = hotelId;
		error = null;
		data = null;

		try {
			const response = await client.getPage(hotelId, params);
			data = response.data;
			status = 'success';
		} catch (err) {
			error = err instanceof Error ? err.message : 'Unknown error';
			status = 'error';
		}
	}

	function reset(): void {
		status = 'idle';
		hid = null;
		data = null;
		error = null;
	}

	return {
		get status() {
			return status;
		},
		get hid() {
			return hid;
		},
		get data() {
			return data;
		},
		get error() {
			return error;
		},
		get isLoading() {
			return status === 'loading';
		},
		get hasError() {
			return status === 'error';
		},
		get isSoldOut() {
			return data?.soldOut ?? false;
		},
		get cheapestRate(): RoomRate | null {
			const nonPackage = data?.rates.filter((r) => !r.isPackage) ?? [];
			if (nonPackage.length === 0) return null;
			return nonPackage.reduce((min, r) => (r.price < min.price ? r : min));
		},
		get visibleRates(): RoomRate[] {
			return data?.rates.filter((r) => !r.isPackage) ?? [];
		},
		load,
		reset
	};
}
