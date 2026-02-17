// cms/src/app/api/v1/cities/utils/aggregate-secondary.ts

import type { Payload } from 'payload';
import type { NormalizedFlight } from '@/integrations/travelpayouts/providers/aviasales/types';
import type { SecondaryData, DirectFlightCity, AirportWithPrice } from '../types';
import type { CmsLocale } from '../../locale-utils';

/**
 * Aggregate secondary data with CMS enrichment (server-side)
 * Returns FULLY ENRICHED cities and airports with names and slugs
 * 
 * @param payload - Payload instance for CMS queries
 * @param flights - Raw flights with IATA codes
 * @param destinationCityCode - IATA code of destination city
 * @param locale - Locale for CMS queries
 * @returns Secondary data with enriched cities and airports
 */
export async function aggregateSecondary(
	payload: Payload,
	flights: NormalizedFlight[],
	destinationCityCode: string,
	locale: CmsLocale,
): Promise<SecondaryData> {
	// Filter direct flights only
	const directFlights = flights.filter((f) => f.transfers === 0);

	// Map: cityCode -> minPrice
	const citiesMap = new Map<string, number>();

	// Map: airportCode -> minPrice
	const airportsMap = new Map<string, number>();

	for (const flight of directFlights) {
		const originCode = flight.origin;
		const price = flight.price;

		// Aggregate cities
		const existing = citiesMap.get(originCode);
		if (!existing || price < existing) {
			citiesMap.set(originCode, price);
		}

		// Aggregate destination airports (if available)
		if (flight.destinationAirport) {
			const airportCode = flight.destinationAirport;
			const existingAirport = airportsMap.get(airportCode);
			if (!existingAirport || price < existingAirport) {
				airportsMap.set(airportCode, price);
			}
		}
	}

	// Fetch cities from CMS for enrichment
	const cityCodesArray = Array.from(citiesMap.keys());
	const citiesResult = cityCodesArray.length > 0
		? await payload.find({
				collection: 'cities',
				where: {
					iataCode: {
						in: cityCodesArray,
					},
				},
				limit: cityCodesArray.length,
				locale,
		  })
		: { docs: [] };

	// Build enriched cities array
	const directFlightsToCity: DirectFlightCity[] = [];
	for (const cityDoc of citiesResult.docs) {
		const minPrice = citiesMap.get(cityDoc.iataCode);
		if (minPrice !== undefined) {
			directFlightsToCity.push({
				iataCode: cityDoc.iataCode,
				name: cityDoc.name,
				slug: cityDoc.slug,
				minPrice,
			});
		}
	}
	directFlightsToCity.sort((a, b) => a.minPrice - b.minPrice);

	// Fetch all airports of the destination city from CMS
	const cityAirportsResult = await payload.find({
		collection: 'airports',
		where: { cityCode: { equals: destinationCityCode } },
		limit: 100,
		locale,
	});

	// Build enriched airports array (include all city airports, even without flights)
	const airportsList: AirportWithPrice[] = cityAirportsResult.docs.map((airport) => {
		const minPrice = airportsMap.get(airport.iataCode) || null;
		return {
			iataCode: airport.iataCode,
			name: airport.name,
			slug: airport.slug,
			minPrice,
		};
	}).sort((a, b) => {
		// Sort by price ascending (nulls last)
		if (a.minPrice === null) return 1;
		if (b.minPrice === null) return -1;
		return a.minPrice - b.minPrice;
	});

	return {
		directFlightsToCity,
		airports: airportsList,
	};
}

