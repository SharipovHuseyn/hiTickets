import type { PageServerLoad } from './$types';
import { findGlobal, type LocaleOption } from '$lib/server/cms/api';
import type { HotelsSearchPage } from '$lib/server/cms/payload-types';
import type { HotelSearchCard, HotelSearchRequest, HotelSearchResponse } from '$lib/types/hotels';

const SEO_RESULTS_LIMIT = 10;

/**
 * Server-side load function for the hotel search page.
 *
 * Validates and normalises URL search params so the client can
 * initialise the search form and, when all required fields are
 * present, trigger the API call immediately on mount.
 *
 * Hotel search itself runs client-side (ETG SERP latency ~3-8 s),
 * but we fetch a small SSR subset for SEO JSON-LD when the query is valid.
 */
export const load: PageServerLoad = async ({ url, locals, fetch }) => {
	const locale = (locals.userPrefs?.locale as LocaleOption) || 'ru';
	const city = url.searchParams.get('city')?.trim() || '';
	const kind = parseKind(url.searchParams.get('kind'));
	const regionId = parsePositiveInt(url.searchParams.get('regionId'));
	const hid = parsePositiveInt(url.searchParams.get('hid'));
	const checkin = parseDate(url.searchParams.get('checkin'));
	const checkout = parseDate(url.searchParams.get('checkout'));
	const adults = clamp(parseInt(url.searchParams.get('adults') ?? '2', 10), 1, 10);
	const children = clamp(parseInt(url.searchParams.get('children') ?? '0', 10), 0, 6);

	// User preferences from hooks.server.ts
	const currency = locals.userPrefs?.currency || 'RUB';
	let pageData: HotelsSearchPage | null = null;

	try {
		pageData = await findGlobal('hotels-search-page', { locale });
	} catch (error) {
		console.error('Failed to load hotels search page global', error);
	}

	const seoResults = await loadSeoResults({
		fetch,
		locale,
		currency,
		kind,
		regionId,
		hid,
		checkin,
		checkout,
		adults,
		children
	});

	return {
		locale,
		searchParams: {
			city,
			kind,
			regionId: kind === 'region' ? regionId : null,
			hid: kind === 'hotel' ? hid : null,
			checkin,
			checkout,
			adults,
			children,
			currency
		},
		pageData,
		seoResults
	};
};

async function loadSeoResults(params: {
	fetch: PageServerLoadEvent['fetch'];
	locale: LocaleOption;
	currency: string;
	kind: 'hotel' | 'region';
	regionId: number | null;
	hid: number | null;
	checkin: string;
	checkout: string;
	adults: number;
	children: number;
}): Promise<{ hotels: HotelSearchCard[]; total: number } | null> {
	const request = buildSeoSearchRequest(params);

	if (!request) {
		return null;
	}

	try {
		const response = await params.fetch(request.endpoint, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(request.body)
		});

		if (!response.ok) {
			console.error('[hotels/search] Failed to load SEO results', response.status);
			return null;
		}

		const payload = (await response.json()) as HotelSearchResponse | {
			success?: false;
			error?: { message?: string };
		};

		if (!payload.success) {
			console.error('[hotels/search] SEO results payload error', payload.error?.message);
			return null;
		}

		return {
			hotels: payload.data.hotels.slice(0, SEO_RESULTS_LIMIT),
			total: payload.meta.total
		};
	} catch (error) {
		console.error('[hotels/search] Failed to fetch SEO results', error);
		return null;
	}
}

type PageServerLoadEvent = Parameters<PageServerLoad>[0];

function buildSeoSearchRequest(params: {
	locale: LocaleOption;
	currency: string;
	kind: 'hotel' | 'region';
	regionId: number | null;
	hid: number | null;
	checkin: string;
	checkout: string;
	adults: number;
	children: number;
}): { endpoint: '/api/v1/hotels/search' | '/api/v1/hotels/search/by-ids'; body: unknown } | null {
	if (!params.checkin || !params.checkout) {
		return null;
	}

	const guests: HotelSearchRequest['guests'] = [
		{
			adults: params.adults,
			children: params.children > 0 ? Array(params.children).fill(7) : undefined
		}
	];

	if (params.kind === 'hotel' && params.hid) {
		return {
			endpoint: '/api/v1/hotels/search/by-ids',
			body: {
				hids: [params.hid],
				checkin: params.checkin,
				checkout: params.checkout,
				guests,
				currency: params.currency,
				language: params.locale
			}
		};
	}

	if (params.regionId) {
		return {
			endpoint: '/api/v1/hotels/search',
			body: {
				regionId: params.regionId,
				checkin: params.checkin,
				checkout: params.checkout,
				guests,
				currency: params.currency,
				locale: params.locale
			}
		};
	}

	return null;
}

// ── Helpers ──────────────────────────────────────────────

function parseKind(raw: string | null): 'hotel' | 'region' {
	return raw?.trim() === 'hotel' ? 'hotel' : 'region';
}

function parsePositiveInt(raw: string | null): number | null {
	if (!raw) return null;
	const value = parseInt(raw.trim(), 10);
	return Number.isFinite(value) && value > 0 ? value : null;
}

/** Parse a YYYY-MM-DD string; return '' on invalid input. */
function parseDate(raw: string | null): string {
	if (!raw) return '';
	const match = /^\d{4}-\d{2}-\d{2}$/.exec(raw.trim());
	if (!match) return '';
	const d = new Date(match[0]);
	if (isNaN(d.getTime())) return '';
	return match[0];
}

/** Clamp a number to [min, max]; default to min on NaN. */
function clamp(value: number, min: number, max: number): number {
	if (isNaN(value)) return min;
	return Math.max(min, Math.min(max, value));
}
