// cms/src/app/api/v1/countries/utils/aggregate-airports.ts

import type { Payload } from 'payload';
import type { EnrichedFlight } from '@/integrations/travelpayouts/enrichment';
import type { CountryAirportInfo } from '../types';
import type { CmsLocale } from '../../locale-utils';

/**
 * Aggregate airports in the country with minimum price
 * Server-Side Enrichment: queries airports from CMS and returns full objects
 * 
 * @param payload - Payload instance for CMS queries
 * @param locale - Locale for airport names
 * @param flights - Enriched flights array
 * @param countryAirportCodes - List of all airport IATA codes in the country from CMS
 * @returns Array of airports with prices (fully enriched with names and slugs)
 */
export async function aggregateAirports(
	payload: Payload,
	locale: CmsLocale,
	flights: EnrichedFlight[],
	countryAirportCodes: string[],
): Promise<CountryAirportInfo[]> {
	// Group flights by destination airport
	const airportsMap = new Map<string, number>();
	
	for (const flight of flights) {
		const airportCode = flight.destinationAirport?.iataCode;
		
		if (!airportCode) continue;
		
		const existing = airportsMap.get(airportCode);
		
		if (!existing || flight.price < existing) {
			airportsMap.set(airportCode, flight.price);
		}
	}
	
	// If no airport codes provided, return only airports with flights
	if (!countryAirportCodes || countryAirportCodes.length === 0) {
		const airportCodes = Array.from(airportsMap.keys());
		
		if (airportCodes.length === 0) {
			return [];
		}
		
		// Query airports from CMS
		const airportsResult = await payload.find({
			collection: 'airports',
			where: { iataCode: { in: airportCodes } },
			limit: airportCodes.length,
			locale,
		});
		
		// Build result
		const airportsDataMap = new Map(
			airportsResult.docs.map(airport => [
				airport.iataCode,
				{
					name: airport.name,
					slug: airport.slug,
				},
			])
		);
		
		const result: CountryAirportInfo[] = [];
		
		for (const [iataCode, minPrice] of airportsMap.entries()) {
			const airportData = airportsDataMap.get(iataCode);
			
			if (airportData) {
				result.push({
					iataCode,
					name: airportData.name,
					slug: airportData.slug,
					minPrice,
				});
			}
		}
		
		return result.sort((a, b) => (a.minPrice || 0) - (b.minPrice || 0));
	}
	
	// Include all country airports (even without flights)
	// Bulk query all airports
	const airportsResult = await payload.find({
		collection: 'airports',
		where: { iataCode: { in: countryAirportCodes } },
		limit: countryAirportCodes.length,
		locale,
	});
	
	// Build result with all airports
	const result: CountryAirportInfo[] = airportsResult.docs.map(airport => {
		const flightPrice = airport.iataCode ? airportsMap.get(airport.iataCode) : undefined;
		
		return {
			iataCode: airport.iataCode || '',
			name: airport.name,
			slug: airport.slug,
			minPrice: flightPrice !== undefined ? flightPrice : null,
		};
	});
	
	// Sort by price (null at the end)
	return result.sort((a, b) => {
		if (a.minPrice === null) return 1;
		if (b.minPrice === null) return -1;
		return a.minPrice - b.minPrice;
	});
}

