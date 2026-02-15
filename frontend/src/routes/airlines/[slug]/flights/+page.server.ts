import { error } from '@sveltejs/kit';
import { getAirlineBySlug } from '$lib/server/cms/airlines';
import { findGlobal } from '$lib/server/cms/api';
import { getFlightNavigationData } from '$lib/server/cms/flights';
import type {
	AirlineLexicalBlock,
	AirlinePageApiResponse,
	AirlinePageStaticData,
	LexicalEditorState,
} from '$lib/server/cms/airline-page-types';
import type { PageServerLoad } from './$types';

const PAYLOAD_API_URL = process.env.PAYLOAD_API_URL || 'http://localhost:3000/api';

type LexicalConverterModule = {
	lexicalConverter: {
		convert(input: { editorState: LexicalEditorState }): { html: string };
	};
};

let lexicalConverterCache: LexicalConverterModule['lexicalConverter'] | null = null;

async function getLexicalConverter(): Promise<LexicalConverterModule['lexicalConverter']> {
	if (lexicalConverterCache) {
		return lexicalConverterCache;
	}

	const moduleName = 'lexical-html-converter';
	const module = (await import(moduleName)) as LexicalConverterModule;
	lexicalConverterCache = module.lexicalConverter;

	return lexicalConverterCache;
}

async function lexicalBlockToHtml(block: AirlineLexicalBlock | null | undefined): Promise<string> {
	if (!block?.content) {
		return '';
	}

	try {
		const lexicalConverter = await getLexicalConverter();
		const result = lexicalConverter.convert({ editorState: block.content as LexicalEditorState });
		return result.html;
	} catch (conversionError) {
		console.error('[AIRLINE_PAGE] Failed to convert lexical content to HTML:', conversionError);
		return '';
	}
}

// ============================================
// Page Loader
// ============================================

export const load: PageServerLoad = async (event) => {
	const { params, locals, fetch } = event;
	const { currency, locale } = locals.userPrefs;
	const userGeo = locals.userGeo;
	const requestedLocale = locale === 'en' ? 'en' : 'ru';
	const requestedCurrency = currency || 'RUB';

	const airlineBySlug = await getAirlineBySlug(params.slug, requestedLocale);
	const airlineDoc = airlineBySlug.docs?.[0];

	if (!airlineDoc?.iataCode) {
		throw error(404, `Airline with slug "${params.slug}" not found`);
	}

	const endpointUrl = new URL(`${PAYLOAD_API_URL}/v1/airlines/${airlineDoc.iataCode}/page`);
	if (userGeo?.iataCode) {
		endpointUrl.searchParams.set('origin', userGeo.iataCode);
	}
	endpointUrl.searchParams.set('locale', requestedLocale);
	endpointUrl.searchParams.set('currency', requestedCurrency);

	const [pageResponse, siteGlobals, navigationResponse] = await Promise.all([
		fetch(endpointUrl.toString()),
		findGlobal('site-globals', { locale: requestedLocale }).catch(() => null),
		getFlightNavigationData({
			origin: userGeo?.iataCode,
			currency: requestedCurrency,
			locale: requestedLocale,
			limit: 30,
		}).catch(() => ({ success: false as const, data: null })),
	]);

	if (!pageResponse.ok) {
		if (pageResponse.status === 404) {
			throw error(404, `Airline ${airlineDoc.iataCode} not found`);
		}

		console.error('[AIRLINE_PAGE] API error:', pageResponse.status, pageResponse.statusText);
		throw error(500, 'Failed to load airline page data');
	}

	const endpointPayload = (await pageResponse.json()) as AirlinePageApiResponse;

	if (!endpointPayload.success) {
		if (endpointPayload.error?.statusCode === 404) {
			throw error(404, endpointPayload.error.message || 'Airline not found');
		}

		console.error('[AIRLINE_PAGE] Endpoint error:', endpointPayload.error);
		throw error(500, endpointPayload.error?.message || 'Failed to load airline page data');
	}

	const pageData = endpointPayload.data;
	const airlinePageData = pageData.airlinePageData;
	const [airlineLuggageRulesHtml, airlineDetailsHtml] = await Promise.all([
		lexicalBlockToHtml(airlinePageData?.airlineLuggageRules),
		lexicalBlockToHtml(airlinePageData?.airlineDetails),
	]);
	const airlineWithHtml: AirlinePageStaticData | null = airlinePageData
		? {
				...airlinePageData,
				airlineLuggageRulesHtml,
				airlineDetailsHtml,
		  }
		: null;
	const flights = pageData.flights || [];
	const stats = {
		totalFlightsCount: flights.length,
		directFlightsCount: flights.filter((flight) => flight.transfers === 0).length,
		transferFlightsCount: flights.filter((flight) => flight.transfers > 0).length,
		airportsCount: pageData.airports.length,
	};

	const flightNavigation = navigationResponse.success ? (navigationResponse.data ?? null) : null;

	return {
		slug: params.slug,
		airline: airlineWithHtml,
		pageData: pageData.pageGlobalData,
		flights,
		popularRoutes: pageData.popularRoutes,
		cities: pageData.cities,
		countries: pageData.countries,
		airports: pageData.airports,
		stats,
		meta: pageData.meta,
		flightNavigation,
		siteGlobals,
		userGeo,
		userPrefs: locals.userPrefs,
	};
};