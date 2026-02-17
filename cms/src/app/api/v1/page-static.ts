import type { Payload } from 'payload';
import type { CmsLocale } from './locale-utils';

type PayloadClient = Payload;
type GlobalSlug = Parameters<PayloadClient['findGlobal']>[0]['slug'];

interface CountryAirportRelation {
	iataCode?: string | null;
}

interface CountryDocWithAirports {
	id: string;
	airports?: Array<string | CountryAirportRelation | null> | null;
}

export async function findAirlineByCode(
	payload: PayloadClient,
	airlineCode: string,
	locale: CmsLocale,
) {
	const airlineResult = await payload.find({
		collection: 'airlines',
		where: { iataCode: { equals: airlineCode } },
		limit: 1,
		locale,
	});

	return airlineResult.docs[0] ?? null;
}

export async function findCityByCode(
	payload: PayloadClient,
	cityCode: string,
	locale: CmsLocale,
) {
	const cityResult = await payload.find({
		collection: 'cities',
		where: { iataCode: { equals: cityCode } },
		limit: 1,
		locale,
	});

	return cityResult.docs[0] ?? null;
}

export async function findCountryByCode(
	payload: PayloadClient,
	countryCode: string,
	locale: CmsLocale,
	depth = 2,
) {
	const countryResult = await payload.find({
		collection: 'countries',
		where: {
			or: [{ slug: { equals: countryCode.toLowerCase() } }, { isoCode: { equals: countryCode } }],
		},
		limit: 1,
		locale,
		depth,
	});

	return countryResult.docs[0] ?? null;
}

export async function findPageGlobal(
	payload: PayloadClient,
	slug: GlobalSlug,
	locale: CmsLocale,
) {
	return payload.findGlobal({
		slug,
		locale,
	});
}

export async function getCountryAirportIataCodes(
	payload: PayloadClient,
	countryDoc: CountryDocWithAirports,
	locale: CmsLocale,
) {
	const airportsByCountry = await payload.find({
		collection: 'airports',
		where: {
			country: { equals: countryDoc.id },
		},
		limit: 1000,
		depth: 0,
		locale,
	});

	let airportIataCodes = Array.from(
		new Set(
			airportsByCountry.docs
				.map((airport) => airport.iataCode)
				.filter((code: string | null | undefined): code is string => Boolean(code)),
		),
	);

	if (airportIataCodes.length === 0) {
		const airportsArray = Array.isArray(countryDoc.airports) ? countryDoc.airports : [];
		const airportIataFromObjects = airportsArray
			.map((airport) =>
				typeof airport === 'object' && airport !== null
					? (airport as CountryAirportRelation).iataCode
					: null,
			)
			.filter((code: unknown): code is string => Boolean(code));
		const airportIds = airportsArray
			.filter((airport): airport is string => typeof airport === 'string');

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