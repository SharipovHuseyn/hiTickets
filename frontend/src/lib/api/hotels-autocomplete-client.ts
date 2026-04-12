// frontend/src/lib/api/hotels-autocomplete-client.ts
// ETG multicomplete API client for hotels/regions destination search

const TAG = '[hotels-autocomplete]';

export interface HotelAutocompleteSuggestion {
	id: string;
	hid: number;
	name: string;
	regionId: number;
	type: 'hotel';
}

export interface RegionAutocompleteSuggestion {
	id: string;
	name: string;
	type: string; // 'City', 'Country', 'Airport', etc.
	countryCode: string;
}

export type HotelsAutocompleteItem =
	| (HotelAutocompleteSuggestion & { kind: 'hotel' })
	| (RegionAutocompleteSuggestion & { kind: 'region' });

export interface HotelsAutocompleteResult {
	hotels: HotelAutocompleteSuggestion[];
	regions: RegionAutocompleteSuggestion[];
	items: HotelsAutocompleteItem[]; // merged, hotels first
}

interface RawHotel {
	id: string;
	hid: number;
	name: string;
	region_id: number;
}

interface RawRegion {
	id: string;
	name: string;
	type: string;
	country_code: string;
}

interface RawResponse {
	success: boolean;
	data?: {
		hotels: RawHotel[] | null;
		regions: RawRegion[] | null;
	};
	error?: { code: string; message: string };
}

/**
 * Fetch ETG multicomplete suggestions via the SvelteKit proxy.
 * @param query   Partial destination name (min 2 chars)
 * @param language ETG language code (default "ru")
 * @param signal  Optional AbortSignal for cancellation
 */
export async function fetchHotelsAutocomplete(
	query: string,
	language = 'ru',
	signal?: AbortSignal
): Promise<HotelsAutocompleteResult> {
	console.log(`${TAG} fetchHotelsAutocomplete called, query="${query}", language="${language}"`);

	if (query.trim().length < 2) {
		console.log(`${TAG} query too short (${query.length} chars), returning empty`);
		return { hotels: [], regions: [], items: [] };
	}

	const url = '/api/v1/hotels/autocomplete';
	console.log(`${TAG} POST ${url}`);

	let response: Response;
	try {
		response = await fetch(url, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ query: query.trim(), language }),
			signal
		});
	} catch (err) {
		if (err instanceof Error && err.name === 'AbortError') {
			console.log(`${TAG} request aborted`);
			throw err;
		}
		console.error(`${TAG} network error:`, err);
		throw err;
	}

	console.log(`${TAG} response status: ${response.status}`);

	if (!response.ok) {
		const text = await response.text().catch(() => '');
		console.error(`${TAG} HTTP error ${response.status}:`, text);
		throw new Error(`Hotels autocomplete error: ${response.status}`);
	}

	const raw: RawResponse = await response.json();
	console.log(`${TAG} raw response success=${raw.success}`);

	if (!raw.success) {
		console.error(`${TAG} API error:`, raw.error);
		throw new Error(raw.error?.message ?? 'Hotels autocomplete API error');
	}

	const hotels: HotelAutocompleteSuggestion[] = (raw.data?.hotels ?? []).map((h) => ({
		id: h.id,
		hid: h.hid,
		name: h.name,
		regionId: h.region_id,
		type: 'hotel' as const
	}));

	const regions: RegionAutocompleteSuggestion[] = (raw.data?.regions ?? []).map((r) => ({
		id: r.id,
		name: r.name,
		type: r.type,
		countryCode: r.country_code
	}));

	const items: HotelsAutocompleteItem[] = [
		...regions.map((r) => ({ ...r, kind: 'region' as const })),
		...hotels.map((h) => ({ ...h, kind: 'hotel' as const }))
	];

	console.log(`${TAG} parsed ${hotels.length} hotels, ${regions.length} regions (${items.length} total items)`);

	return { hotels, regions, items };
}
