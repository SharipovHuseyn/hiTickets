type PayloadClient = any;

interface StaticLayerOptions<T> {
	cacheManager: any;
	cacheKey: string;
	ttl: number;
	logLabel: string;
	build: () => Promise<T | null>;
}

export async function getOrBuildStaticData<T>(
	options: StaticLayerOptions<T>,
): Promise<T | null> {
	const cached = await options.cacheManager.get<T>({
		key: options.cacheKey,
		ttl: options.ttl,
	});
	const cachedData = cached?.data || null;

	if (cachedData) {
		return cachedData;
	}

	console.log(`[${options.logLabel}] Fetching static data from CMS`);

	const builtData = await options.build();
	if (!builtData) {
		return null;
	}

	await options.cacheManager.set(
		{ key: options.cacheKey, ttl: options.ttl },
		builtData,
	);

	return builtData;
}

export function buildAirlinePageData(airlineDoc: any) {
	return {
		name: airlineDoc.name,
		iataCode: airlineDoc.iataCode,
		slug: airlineDoc.slug,
		isLowcost: airlineDoc.isLowcost,
		icaoCode: airlineDoc.icaoCode,
		facts: airlineDoc.facts,
		airlineLuggageRules: airlineDoc.airlineLuggageRules,
		airlineDetails: airlineDoc.airlineDetails,
	};
}

export function buildCityPageData(cityDoc: any) {
	return {
		name: cityDoc.name,
		iataCode: cityDoc.iataCode,
		slug: cityDoc.slug,
		countryCode: cityDoc.countryCode,
		coordinates: cityDoc.coordinates,
	};
}

export function buildCountryPageData(countryDoc: any, airportIataCodes: string[]) {
	const capitalCity = countryDoc.geography?.capital;
	const capitalIataCode =
		typeof capitalCity === 'object' && capitalCity !== null ? (capitalCity as any).iataCode : null;

	return {
		name: countryDoc.name,
		isoCode: countryDoc.isoCode,
		slug: countryDoc.slug,
		capital: capitalIataCode,
		airports: airportIataCodes,
		airportsCount: airportIataCodes.length,
	};
}

export function getDefaultCountryPageData(countryCode: string) {
	return {
		name: '',
		isoCode: countryCode,
		slug: countryCode.toLowerCase(),
		capital: null,
		airports: [],
		airportsCount: 0,
	};
}

export async function findAirlineByCode(
	payload: PayloadClient,
	airlineCode: string,
	locale: string,
) {
	const airlineResult = await payload.find({
		collection: 'airlines',
		where: { iataCode: { equals: airlineCode } },
		limit: 1,
		locale: locale as 'ru' | 'en',
	});

	return airlineResult.docs[0] ?? null;
}

export async function findCityByCode(
	payload: PayloadClient,
	cityCode: string,
	locale: string,
) {
	const cityResult = await payload.find({
		collection: 'cities',
		where: { iataCode: { equals: cityCode } },
		limit: 1,
		locale: locale as 'ru' | 'en',
	});

	return cityResult.docs[0] ?? null;
}

export async function findCountryByCode(
	payload: PayloadClient,
	countryCode: string,
	locale: string,
	depth = 2,
) {
	const countryResult = await payload.find({
		collection: 'countries',
		where: {
			or: [{ slug: { equals: countryCode.toLowerCase() } }, { isoCode: { equals: countryCode } }],
		},
		limit: 1,
		locale: locale as 'ru' | 'en',
		depth,
	});

	return countryResult.docs[0] ?? null;
}

export async function findPageGlobal(
	payload: PayloadClient,
	slug: string,
	locale: string,
) {
	return payload.findGlobal({
		slug,
		locale: locale as 'ru' | 'en',
	});
}

export async function getCountryAirportIataCodes(
	payload: PayloadClient,
	countryDoc: any,
	locale: string,
) {
	const airportsByCountry = await payload.find({
		collection: 'airports',
		where: {
			country: { equals: countryDoc.id },
		},
		limit: 1000,
		depth: 0,
		locale: locale as 'ru' | 'en',
	});

	let airportIataCodes = Array.from(
		new Set(
			airportsByCountry.docs
				.map((airport: any) => airport.iataCode)
				.filter((code: string | null | undefined): code is string => Boolean(code)),
		),
	);

	if (airportIataCodes.length === 0) {
		const airportsArray = Array.isArray(countryDoc.airports) ? countryDoc.airports : [];
		const airportIataFromObjects = airportsArray
			.map((airport) =>
				typeof airport === 'object' && airport !== null ? (airport as any).iataCode : null,
			)
			.filter((code): code is string => Boolean(code));
		const airportIds = airportsArray
			.filter((airport) => typeof airport === 'string')
			.map((airport) => airport as string);

		let airportsById: Array<{ iataCode?: string }> = [];
		if (airportIds.length > 0) {
			const airportsResult = await payload.find({
				collection: 'airports',
				where: {
					id: { in: airportIds as string[] },
				},
				limit: airportIds.length,
				depth: 0,
			});
			airportsById = airportsResult.docs as Array<{ iataCode?: string }>;
		}

		airportIataCodes = Array.from(
			new Set(
				[...airportIataFromObjects, ...airportsById.map((airport) => airport.iataCode)].filter(
					(code): code is string => Boolean(code),
				),
			),
		);
	}

	return airportIataCodes;
}