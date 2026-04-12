import type { PageServerLoad } from './$types';

/**
 * Server-side load function for the hotel search page.
 *
 * Validates and normalises URL search params so the client can
 * initialise the search form and, when all required fields are
 * present, trigger the API call immediately on mount.
 *
 * Hotel search itself runs client-side (ETG SERP latency ~3-8 s)
 * so we do NOT fetch results here.
 */
export const load: PageServerLoad = async ({ url, locals }) => {
	const city = url.searchParams.get('city')?.trim() || '';
	const cityCode = url.searchParams.get('cityCode')?.trim() || '';
	const kind = (url.searchParams.get('kind')?.trim() || 'region') as 'hotel' | 'region';
	const checkin = parseDate(url.searchParams.get('checkin'));
	const checkout = parseDate(url.searchParams.get('checkout'));
	const adults = clamp(parseInt(url.searchParams.get('adults') ?? '2', 10), 1, 10);
	const children = clamp(parseInt(url.searchParams.get('children') ?? '0', 10), 0, 6);

	// User preferences from hooks.server.ts
	const currency = locals.userPrefs?.currency || 'RUB';

	return {
		searchParams: {
			city,
			cityCode,
			kind,
			checkin,
			checkout,
			adults,
			children,
			currency
		}
	};
};

// ── Helpers ──────────────────────────────────────────────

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
