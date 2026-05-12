import type { PageServerLoad } from './$types';
import { findGlobal, type LocaleOption } from '$lib/server/cms/api';
import type { HotelsSearchPage } from '$lib/server/cms/payload-types';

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
		pageData
	};
};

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
