// cms/src/app/api/v1/countries/utils/build-refs.ts

import type { Payload } from 'payload'
import type { CountryPageRefs } from '../types'

/**
 * Build reference data (_refs) for Hybrid Enrichment Strategy
 * Fetches all unique countries, airports, airlines and returns their localized names
 * 
 * @param payload - Payload instance
 * @param locale - Locale for names (ru, en, az)
 * @param data - Object containing arrays of IATAs to fetch
 * @returns Reference object with localized names for all entities (single locale)
 */
export async function buildRefs(
	payload: Payload,
	locale: string,
	data: {
		countryCodes: string[]
		airportCodes: string[]
		airlineCodes: string[]
	}
): Promise<CountryPageRefs> {
	const refs: CountryPageRefs = {
		countries: {},
		airports: {},
		airlines: {},
	}

	// Fetch countries
	if (data.countryCodes.length > 0) {
		const countriesResult = await payload.find({
			collection: 'countries',
			where: { isoCode: { in: data.countryCodes } },
			limit: 100,
			locale: locale as 'ru' | 'en',
		})

		// Build countries map
		for (const country of countriesResult.docs) {
			refs.countries[country.isoCode] = country.name
		}
	}

	// Fetch airports
	if (data.airportCodes.length > 0) {
		const airportsResult = await payload.find({
			collection: 'airports',
			where: { iataCode: { in: data.airportCodes } },
			limit: 100,
			locale: locale as 'ru' | 'en',
		})

		// Build airports map
		for (const airport of airportsResult.docs) {
			refs.airports[airport.iataCode] = airport.name
		}
	}

	// Fetch airlines
	if (data.airlineCodes.length > 0) {
		const airlinesResult = await payload.find({
			collection: 'airlines',
			where: { iataCode: { in: data.airlineCodes } },
			limit: 100,
			locale: locale as 'ru' | 'en',
		})

		// Build airlines map
		for (const airline of airlinesResult.docs) {
			refs.airlines[airline.iataCode] = airline.name
		}
	}

	return refs
}
