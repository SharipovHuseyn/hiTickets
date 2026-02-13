// cms/src/app/api/v1/airlines/utils/aggregate-destinations.ts

import type { Payload } from 'payload';
import type { NormalizedFlight } from '@/integrations/travelpayouts/providers/aviasales/types';
import type { CityWithPrice, CountryWithPrice, AirportWithPrice } from '../types';

/**
 * Aggregates destinations from flights filtered by airline
 * Returns FULLY ENRICHED cities, countries, and airports with CMS data
 * 
 * @param payload - Payload instance for CMS queries
 * @param flights - Flights filtered by specific airline code
 * @param locale - Locale for CMS queries
 * @returns Object with fully enriched cities, countries, and airports arrays
 */
export async function aggregateDestinations(
	payload: Payload,
	flights: NormalizedFlight[],
	locale: string,
): Promise<{
	cities: CityWithPrice[];
	countries: CountryWithPrice[];
	airports: AirportWithPrice[];
}> {
	const citiesMap = new Map<string, number>();
	const airportsMap = new Map<string, number>();

	// Aggregate prices by destination city and airport
	for (const flight of flights) {
		const destCity = flight.destination;
		const destAirport = flight.destinationAirport;
		const price = flight.price;

		if (destCity) {
			const existingCity = citiesMap.get(destCity);
			if (!existingCity || price < existingCity) {
				citiesMap.set(destCity, price);
			}
		}

		if (destAirport) {
			const existingAirport = airportsMap.get(destAirport);
			if (!existingAirport || price < existingAirport) {
				airportsMap.set(destAirport, price);
			}
		}
	}

	// Fetch cities from CMS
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
				locale: locale as 'ru' | 'en',
		  })
		: { docs: [] };

	// Build enriched cities array
	const cities: CityWithPrice[] = [];
	for (const cityDoc of citiesResult.docs) {
		const minPrice = citiesMap.get(cityDoc.iataCode);
		if (minPrice) {
			cities.push({
				iataCode: cityDoc.iataCode,
				slug: cityDoc.slug,
				name: cityDoc.name,
				minPrice,
			});
		}
	}
	cities.sort((a, b) => a.minPrice - b.minPrice);

	// Aggregate countries from cities
	const countriesMap = new Map<string, { prices: number[] }>();
	for (const cityDoc of citiesResult.docs) {
		const countryCode = cityDoc.countryCode;
		if (!countryCode) continue;

		const cityData = cities.find((c) => c.iataCode === cityDoc.iataCode);
		if (!cityData) continue;

		if (!countriesMap.has(countryCode)) {
			countriesMap.set(countryCode, { prices: [] });
		}
		countriesMap.get(countryCode)!.prices.push(cityData.minPrice);
	}

	// Fetch countries from CMS
	const countryCodesArray = Array.from(countriesMap.keys());
	const countriesResult = countryCodesArray.length > 0
		? await payload.find({
				collection: 'countries',
				where: {
					isoCode: {
						in: countryCodesArray,
					},
				},
				limit: countryCodesArray.length,
				locale: locale as 'ru' | 'en',
		  })
		: { docs: [] };

	// Build enriched countries array
	const countries: CountryWithPrice[] = [];
	for (const countryDoc of countriesResult.docs) {
		const countryData = countriesMap.get(countryDoc.isoCode);
		if (countryData && countryData.prices.length > 0) {
			countries.push({
				iataCode: countryDoc.isoCode,
				slug: countryDoc.slug,
				name: countryDoc.name,
				minPrice: Math.min(...countryData.prices),
			});
		}
	}
	countries.sort((a, b) => a.minPrice - b.minPrice);

	// Fetch airports from CMS
	const airportCodesArray = Array.from(airportsMap.keys());
	const airportsResult = airportCodesArray.length > 0
		? await payload.find({
				collection: 'airports',
				where: {
					iataCode: {
						in: airportCodesArray,
					},
				},
				limit: airportCodesArray.length,
				locale: locale as 'ru' | 'en',
		  })
		: { docs: [] };

	// Build enriched airports array
	const airports: AirportWithPrice[] = [];
	for (const airportDoc of airportsResult.docs) {
		const minPrice = airportsMap.get(airportDoc.iataCode);
		if (minPrice) {
			airports.push({
				iataCode: airportDoc.iataCode,
				slug: airportDoc.slug,
				name: airportDoc.name,
				minPrice,
			});
		}
	}
	airports.sort((a, b) => a.minPrice - b.minPrice);

	return {
		cities,
		countries,
		airports,
	};
}
