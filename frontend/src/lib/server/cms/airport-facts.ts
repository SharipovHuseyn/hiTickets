/**
 * Airport Statistics Computation & Persistence
 * 
 * Computes aggregated facts about airports from flight data and persists them
 * to the CMS with a 30-day TTL.
 */

import type { NormalizedDirection } from './flights-types';
import type { Airport } from './payload-types';

const PAYLOAD_API_URL = process.env.PAYLOAD_API_URL || 'http://localhost:3000/api';

/**
 * Aggregated facts about an airport
 */
export interface AirportFacts {
	directionsFromAirport: number;
	airlinesToAirport: number;
	directFlightsFromAirport: number;
	directFlightsToAirport: number;
	citiesToAirport: number;
}

/**
 * Compute airport statistics from flight data
 * 
 * @param directFlightsFrom - Direct flights FROM airport (200, unique, direct)
 * @param directFlightsTo - Direct flights TO airport (200, unique, direct)
 * @returns Aggregated facts
 */
export function computeAirportFacts(
	directFlightsFrom: NormalizedDirection[],
	directFlightsTo: NormalizedDirection[]
): AirportFacts {
	// Количество направлений ИЗ аэропорта (unique destinations)
	const uniqueDestinations = new Set<string>();
	directFlightsFrom.forEach((flight) => {
		if (flight.destination?.iataCode) {
			uniqueDestinations.add(flight.destination.iataCode);
		}
	});

	// Количество авиакомпаний летающих В аэропорт (unique airlines)
	const uniqueAirlines = new Set<string>();
	directFlightsTo.forEach((flight) => {
		if (flight.airline?.iataCode) {
			uniqueAirlines.add(flight.airline.iataCode);
		}
	});

	// Количество городов летающих В аэропорт (unique origin cities)
	const uniqueCities = new Set<string>();
	directFlightsTo.forEach((flight) => {
		if (flight.origin?.iataCode) {
			uniqueCities.add(flight.origin.iataCode);
		}
	});

	return {
		directionsFromAirport: uniqueDestinations.size,
		airlinesToAirport: uniqueAirlines.size,
		directFlightsFromAirport: directFlightsFrom.length,
		directFlightsToAirport: directFlightsTo.length,
		citiesToAirport: uniqueCities.size
	};
}

/**
 * Check if airport statistics are fresh (within TTL)
 * 
 * @param airport - Airport entity from CMS
 * @param maxAgeDays - Maximum age in days (default: 30)
 * @returns true if statistics are fresh, false otherwise
 */
export function isStatisticsFresh(airport: Airport | null, maxAgeDays: number = 30): boolean {
	if (!airport?.statistics?.statisticsUpdatedAt) {
		return false;
	}

	const updatedAt = new Date(airport.statistics.statisticsUpdatedAt);
	const now = new Date();
	const ageInMs = now.getTime() - updatedAt.getTime();
	const ageInDays = ageInMs / (1000 * 60 * 60 * 24);

	return ageInDays < maxAgeDays;
}

/**
 * Persist airport statistics to CMS (non-blocking fire-and-forget)
 * 
 * Uses Payload REST API to update the airport's statistics group.
 * 
 * @param airportId - Airport document ID
 * @param facts - Computed facts
 */
export async function persistAirportStatistics(
	airportId: string,
	facts: AirportFacts
): Promise<void> {
	try {
		const url = `${PAYLOAD_API_URL}/airports/${airportId}`;
		const payload = {
			statistics: {
				directionsFromAirport: facts.directionsFromAirport,
				airlinesCount: facts.airlinesToAirport,
				directFlightsFrom: facts.directFlightsFromAirport,
				directFlightsTo: facts.directFlightsToAirport,
				citiesCount: facts.citiesToAirport,
				statisticsUpdatedAt: new Date().toISOString()
			}
		};

		console.log('[AIRPORT_FACTS] Persisting statistics:', {
			airportId,
			facts,
			url
		});

		const response = await fetch(url, {
			method: 'PATCH',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify(payload)
		});

		if (!response.ok) {
			const error = await response.text();
			console.error('[AIRPORT_FACTS] Failed to persist statistics:', {
				status: response.status,
				error
			});
		} else {
			console.log('[AIRPORT_FACTS] Statistics persisted successfully');
		}
	} catch (error) {
		console.error('[AIRPORT_FACTS] Error persisting statistics:', error);
	}
}

/**
 * Get facts from airport or compute from live data
 * 
 * Returns cached facts if fresh, otherwise computes from flight data
 * and persists in background.
 * 
 * @param airport - Airport entity
 * @param directFlightsFrom - Direct flights FROM airport
 * @param directFlightsTo - Direct flights TO airport
 * @returns Airport facts
 */
export async function getOrComputeFacts(
	airport: Airport,
	directFlightsFrom: NormalizedDirection[],
	directFlightsTo: NormalizedDirection[]
): Promise<AirportFacts> {
	// Check if cached statistics are fresh
	if (isStatisticsFresh(airport)) {
		console.log('[AIRPORT_FACTS] Using cached statistics (fresh)');
		return {
			directionsFromAirport: airport.statistics?.directionsFromAirport || 0,
			airlinesToAirport: airport.statistics?.airlinesCount || 0,
			directFlightsFromAirport: airport.statistics?.directFlightsFrom || 0,
			directFlightsToAirport: airport.statistics?.directFlightsTo || 0,
			citiesToAirport: airport.statistics?.citiesCount || 0
		};
	}

	// Compute fresh facts
	console.log('[AIRPORT_FACTS] Computing fresh statistics');
	const facts = computeAirportFacts(directFlightsFrom, directFlightsTo);

	// Persist in background (fire-and-forget)
	persistAirportStatistics(airport.id, facts).catch((error) => {
		console.error('[AIRPORT_FACTS] Background persistence failed:', error);
	});

	return facts;
}
