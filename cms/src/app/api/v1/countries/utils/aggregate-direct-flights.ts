// cms/src/app/api/v1/countries/utils/aggregate-direct-flights.ts

import type { Payload } from 'payload';
import type { EnrichedFlight } from '@/integrations/travelpayouts/enrichment';
import type { DirectFlightCountry } from '../types';
import type { CmsLocale } from '../../locale-utils';

/**
 * Aggregate direct flights to country from different origin countries
 * Server-Side Enrichment: queries countries from CMS and returns full objects
 * 
 * @param payload - Payload instance for CMS queries
 * @param locale - Locale for country names
 * @param flights - Enriched flights array
 * @returns Array of countries with direct flights and minimum price (fully enriched)
 */
export async function aggregateDirectFlights(
	payload: Payload,
	locale: CmsLocale,
	flights: EnrichedFlight[],
): Promise<DirectFlightCountry[]> {
	// Filter only direct flights
	const directFlights = flights.filter(f => f.transfers === 0);
	
	if (directFlights.length === 0) {
		return [];
	}
	
	// Group by origin country (use origin_country_code from enriched flights)
	const countriesMap = new Map<string, number>();
	
	for (const flight of directFlights) {
		const countryCode = flight.origin_country_code;
		
		if (!countryCode) continue;
		
		const existing = countriesMap.get(countryCode);
		
		if (!existing || flight.price < existing) {
			countriesMap.set(countryCode, flight.price);
		}
	}
	
	// Extract unique country codes for bulk query
	const countryCodes = Array.from(countriesMap.keys());
	
	if (countryCodes.length === 0) {
		return [];
	}
	
	// Bulk query countries from CMS
	const countriesResult = await payload.find({
		collection: 'countries',
		where: { isoCode: { in: countryCodes } },
		limit: countryCodes.length,
		locale,
	});
	
	// Build enriched result
	const countriesDataMap = new Map(
		countriesResult.docs.map(country => [
			country.isoCode,
			{
				name: country.name,
				slug: country.slug,
			}
		])
	);
	
	const result: DirectFlightCountry[] = [];
	
	for (const [countryCode, minPrice] of countriesMap.entries()) {
		const countryData = countriesDataMap.get(countryCode);
		
		if (countryData) {
			result.push({
				isoCode: countryCode,
				name: countryData.name,
				slug: countryData.slug,
				minPrice,
			});
		}
	}
	
	// Sort by price
	return result.sort((a, b) => a.minPrice - b.minPrice);
}

