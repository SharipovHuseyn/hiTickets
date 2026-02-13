// cms/src/app/api/v1/countries/utils/build-refs.ts

import type { Payload } from 'payload'
import type { CountryPageRefs } from '../types'
import type { NormalizedFlight } from '@/integrations/travelpayouts/providers/aviasales/types'

/**
 * Build reference data (_refs) for Hybrid Enrichment Strategy
 * Extracts unique codes from flights and fetches localized names
 * Optimized: countryIds from cities.docs[].country (prevents double lookup)
 * 
 * @param payload - Payload instance
 * @param locale - Locale for names (ru, en, az)
 * @param flights - RAW flights array (extracts city/airport/airline codes from it)
 * @param countryIsoCode - Current page country ISO code
 * @returns Reference object with localized names + citiesCountryMap for aggregations
 */
export async function buildRefs(
	payload: Payload,
	locale: string,
	flights: NormalizedFlight[],
	countryIsoCode: string
): Promise<{
	refs: CountryPageRefs
	citiesCountryMap: Map<string, string> // cityCode -> countryCode
}> {
	const refs: CountryPageRefs = {
		countries: {},
		cities: {},
		airports: {},
		airlines: {},
	}
	
	const citiesCountryMap = new Map<string, string>()

	// Extract unique codes from flights
	const cityCodes = new Set<string>()
	const airportCodes = new Set<string>()
	const airlineCodes = new Set<string>()

	for (const flight of flights) {
		if (flight.origin) cityCodes.add(flight.origin)
		if (flight.destination) cityCodes.add(flight.destination)
		if (flight.originAirport) airportCodes.add(flight.originAirport)
		if (flight.destinationAirport) airportCodes.add(flight.destinationAirport)
		if (flight.airline) airlineCodes.add(flight.airline)
	}

	// 1. Fetch cities (bulk fetch, prevents N+1)
	if (cityCodes.size > 0) {
		const citiesResult = await payload.find({
			collection: 'cities',
			where: { iataCode: { in: Array.from(cityCodes) } },
			limit: 1000,
			locale: locale as 'ru' | 'en',
			depth: 1, // Get country relationship
		})

		// Build cities map
		for (const city of citiesResult.docs) {
			refs.cities[city.iataCode] = city.name
			
			// Build citiesCountryMap for aggregations
			const country = city.country
			if (country && typeof country === 'object' && 'isoCode' in country) {
				citiesCountryMap.set(city.iataCode, (country as any).isoCode)
			}
		}

		// 2. Extract countryIds from cities.docs[].country (optimization from spec)
		const countryIds = new Set<string>([countryIsoCode]) // Include current page country
		for (const city of citiesResult.docs) {
			const country = city.country
			if (country && typeof country === 'object' && 'isoCode' in country) {
				countryIds.add((country as any).isoCode)
			}
		}

		// 3. Fetch countries (bulk fetch from extracted IDs)
		if (countryIds.size > 0) {
			const countriesResult = await payload.find({
				collection: 'countries',
				where: { isoCode: { in: Array.from(countryIds) } },
				limit: 100,
				locale: locale as 'ru' | 'en',
			})

			// Build countries map
			for (const country of countriesResult.docs) {
				refs.countries[country.isoCode] = country.name
			}
		}
	} else {
		// No flights, just add current country
		const countryResult = await payload.find({
			collection: 'countries',
			where: { isoCode: { equals: countryIsoCode } },
			limit: 1,
			locale: locale as 'ru' | 'en',
		})
		if (countryResult.docs.length > 0) {
			refs.countries[countryIsoCode] = countryResult.docs[0].name
		}
	}

	// 4. Fetch airports
	if (airportCodes.size > 0) {
		const airportsResult = await payload.find({
			collection: 'airports',
			where: { iataCode: { in: Array.from(airportCodes) } },
			limit: 1000,
			locale: locale as 'ru' | 'en',
		})

		// Build airports map
		for (const airport of airportsResult.docs) {
			refs.airports[airport.iataCode] = airport.name
		}
	}

	// 5. Fetch airlines
	if (airlineCodes.size > 0) {
		const airlinesResult = await payload.find({
			collection: 'airlines',
			where: { iataCode: { in: Array.from(airlineCodes) } },
			limit: 100,
			locale: locale as 'ru' | 'en',
		})

		// Build airlines map
		for (const airline of airlinesResult.docs) {
			refs.airlines[airline.iataCode] = airline.name
		}
	}

	return { refs, citiesCountryMap }
}
