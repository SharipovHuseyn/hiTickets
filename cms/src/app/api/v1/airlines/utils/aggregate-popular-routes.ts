// cms/src/app/api/v1/airlines/utils/aggregate-popular-routes.ts

import type { Payload } from 'payload';
import type { NormalizedFlight } from '@/integrations/travelpayouts/providers/aviasales/types';
import type { PopularRoute } from '../types';
import type { CmsLocale } from '../../locale-utils';

/**
 * Aggregates popular routes from flights grouped by destination cities
 * Returns FULLY ENRICHED routes with city names from CMS
 * Sorted by flight count descending, then by minimum price ascending
 * 
 * @param payload - Payload instance for CMS queries
 * @param flights - Flights filtered by specific airline code
 * @param locale - Locale for CMS queries
 * @returns Array of fully enriched popular routes
 */
export async function aggregatePopularRoutes(
	payload: Payload,
	flights: NormalizedFlight[],
	locale: CmsLocale,
): Promise<PopularRoute[]> {
	// Group flights by origin-destination pair
	const routesMap = new Map<
		string,
		{
			origin: string;
			destination: string;
			minPrice: number;
			flightsCount: number;
			currency: string;
		}
	>();

	for (const flight of flights) {
		const routeKey = `${flight.origin}:${flight.destination}`;
		const existing = routesMap.get(routeKey);

		if (!existing) {
			routesMap.set(routeKey, {
				origin: flight.origin,
				destination: flight.destination,
				minPrice: flight.price,
				flightsCount: 1,
				currency: flight.currency || 'RUB',
			});
		} else {
			existing.flightsCount++;
			if (flight.price < existing.minPrice) {
				existing.minPrice = flight.price;
			}
		}
	}

	// Extract unique city codes
	const cityCodes = new Set<string>();
	for (const route of routesMap.values()) {
		cityCodes.add(route.origin);
		cityCodes.add(route.destination);
	}

	// Fetch cities from CMS
	const cityCodesArray = Array.from(cityCodes);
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

	// Build city lookup map
	const cityNamesMap = new Map<string, string>();
	for (const cityDoc of citiesResult.docs) {
		cityNamesMap.set(cityDoc.iataCode, cityDoc.name);
	}

	// Convert to array and enrich with city names
	const routes = Array.from(routesMap.values())
		.sort((a, b) => {
			if (b.flightsCount !== a.flightsCount) {
				return b.flightsCount - a.flightsCount;
			}
			return a.minPrice - b.minPrice;
		})
		.map((route) => ({
			origin: {
				iataCode: route.origin,
				name: cityNamesMap.get(route.origin) || route.origin,
			},
			destination: {
				iataCode: route.destination,
				name: cityNamesMap.get(route.destination) || route.destination,
			},
			minPrice: route.minPrice,
			currency: route.currency,
			flightsCount: route.flightsCount,
		}));

	return routes;
}
