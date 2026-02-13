/**
 * Flight Data Analysis Module
 *
 * Performs single-pass aggregation of flight data to extract:
 * - Direct routes grouped by origin airport
 * - Unique airlines
 * - Airport prices by destination
 * - Top airlines by flight count (using min-heap for O(n log k))
 * - Shortest route by duration
 *
 * Optimized from 5 separate O(n) iterations to a single O(n) pass.
 */

import type { NormalizedDirection } from './flights-types';
import type { AirlineInfo, AirportPrice, DirectRoute, TopAirline, ShortestRoute } from '$lib/types';

// ============================================
// Types
// ============================================

export interface FlightAnalysisResult {
	directRoutes: DirectRoute[];
	airlines: AirlineInfo[];
	airportPrices: AirportPrice[];
	topAirlines: TopAirline[];
	shortestRoute: ShortestRoute | null;
}

interface AirlineTracker {
	name: string | null;
	count: number;
}

// ============================================
// Min-Heap Implementation for Top-K
// ============================================

/**
 * Generic min-heap with fixed capacity for efficient top-K extraction.
 * Maintains the K largest elements by evicting the smallest when full.
 *
 * Time complexity:
 * - push: O(log k) where k is capacity
 * - Building top-K from n elements: O(n log k) vs O(n log n) for full sort
 */
class MinHeap<T> {
	private heap: T[] = [];
	private readonly capacity: number;
	private readonly compareFn: (a: T, b: T) => number;

	/**
	 * @param capacity Maximum number of elements to keep (top-K)
	 * @param compareFn Compare function returning negative if a < b
	 */
	constructor(capacity: number, compareFn: (a: T, b: T) => number) {
		this.capacity = capacity;
		this.compareFn = compareFn;
	}

	/**
	 * Add element to heap. If at capacity and element is larger than min,
	 * replaces the min element.
	 */
	push(item: T): void {
		if (this.heap.length < this.capacity) {
			this.heap.push(item);
			this.bubbleUp(this.heap.length - 1);
		} else if (this.compareFn(item, this.heap[0]) > 0) {
			// Item is larger than current minimum, replace min
			this.heap[0] = item;
			this.bubbleDown(0);
		}
	}

	/**
	 * Returns all elements sorted in descending order (largest first).
	 */
	toSortedArray(): T[] {
		// Sort descending by negating compare result
		return [...this.heap].sort((a, b) => -this.compareFn(a, b));
	}

	private bubbleUp(index: number): void {
		while (index > 0) {
			const parentIndex = Math.floor((index - 1) / 2);
			if (this.compareFn(this.heap[index], this.heap[parentIndex]) >= 0) {
				break;
			}
			this.swap(index, parentIndex);
			index = parentIndex;
		}
	}

	private bubbleDown(index: number): void {
		const length = this.heap.length;
		while (true) {
			const leftChild = 2 * index + 1;
			const rightChild = 2 * index + 2;
			let smallest = index;

			if (leftChild < length && this.compareFn(this.heap[leftChild], this.heap[smallest]) < 0) {
				smallest = leftChild;
			}
			if (rightChild < length && this.compareFn(this.heap[rightChild], this.heap[smallest]) < 0) {
				smallest = rightChild;
			}

			if (smallest === index) break;

			this.swap(index, smallest);
			index = smallest;
		}
	}

	private swap(i: number, j: number): void {
		[this.heap[i], this.heap[j]] = [this.heap[j], this.heap[i]];
	}
}

// ============================================
// Main Analysis Function
// ============================================

/**
 * Analyzes flight data in a single pass, extracting multiple aggregated views.
 *
 * Performance: O(n) iteration + O(m log m) for sorting results
 * where n = number of flights, m = number of unique airports/airlines
 *
 * @param flights Array of normalized flight directions
 * @param topAirlinesCount Number of top airlines to return (default: 3)
 * @returns Aggregated flight analysis result
 */
export function analyzeFlightData(
	flights: NormalizedDirection[],
	topAirlinesCount: number = 3
): FlightAnalysisResult {
	// Early return for empty input
	if (!flights || flights.length === 0) {
		return {
			directRoutes: [],
			airlines: [],
			airportPrices: [],
			topAirlines: [],
			shortestRoute: null
		};
	}

	// Maps for aggregation (single allocation)
	const originAirportMap = new Map<string, DirectRoute>();
	const destinationAirportMap = new Map<string, AirportPrice>();
	const airlineMap = new Map<string, AirlineTracker>();

	// Shortest route tracker
	let shortest: NormalizedDirection | null = null;

	// Single pass through flights
	for (const flight of flights) {
		// 1. Origin airport grouping (for directRoutes)
		const originCode = flight.origin.iataCode;
		const existingOrigin = originAirportMap.get(originCode);
		if (!existingOrigin || flight.price < existingOrigin.minPrice) {
			originAirportMap.set(originCode, {
				airportCode: originCode,
				airportName: flight.origin.name,
				cityName: flight.origin.name,
				cityCode: flight.origin.iataCode,
				minPrice: flight.price
			});
		}

		// 2. Destination airport prices
		const destCode = flight.destination.iataCode;
		const existingDest = destinationAirportMap.get(destCode);
		if (!existingDest || flight.price < existingDest.minPrice) {
			destinationAirportMap.set(destCode, {
				airportCode: destCode,
				airportName: flight.destination.name,
				minPrice: flight.price
			});
		}

		// 3. Airline tracking (unique + counts combined)
		if (flight.airline) {
			const airlineCode = flight.airline.iataCode;
			const existing = airlineMap.get(airlineCode);
			if (!existing) {
				airlineMap.set(airlineCode, { name: flight.airline.name, count: 1 });
			} else {
				existing.count += 1;
			}

			// 4. Shortest route tracking (by duration) - requires airline
			if (flight.duration !== undefined && flight.duration > 0) {
				if (!shortest || flight.duration < (shortest.duration ?? Infinity)) {
					shortest = flight;
				}
			}
		}
	}

	// Build sorted results

	// Direct routes sorted by price (ascending)
	const directRoutes = Array.from(originAirportMap.values()).sort(
		(a, b) => a.minPrice - b.minPrice
	);

	// Airport prices sorted by price (ascending)
	const airportPrices = Array.from(destinationAirportMap.values()).sort(
		(a, b) => a.minPrice - b.minPrice
	);

	// Airlines sorted by code (ascending)
	const airlineEntries = Array.from(airlineMap.entries());
	const airlines: AirlineInfo[] = airlineEntries
		.map(([iataCode, data]) => ({ iataCode, name: data.name }))
		.sort((a, b) => a.iataCode.localeCompare(b.iataCode));

	// Top airlines using min-heap for O(n log k) instead of O(n log n)
	const topAirlinesHeap = new MinHeap<TopAirline>(
		topAirlinesCount,
		(a, b) => a.flightCount - b.flightCount
	);

	for (const [iataCode, data] of airlineEntries) {
		topAirlinesHeap.push({
			iataCode,
			name: data.name,
			flightCount: data.count
		});
	}

	const topAirlines = topAirlinesHeap.toSortedArray();

	// Shortest route
	const shortestRoute: ShortestRoute | null =
		shortest?.duration !== undefined && shortest?.airline
			? {
					duration: shortest.duration,
					airline: {
						iataCode: shortest.airline.iataCode,
						name: shortest.airline.name
					},
					origin: {
						iataCode: shortest.origin.iataCode,
						name: shortest.origin.name
					},
					destination: {
						iataCode: shortest.destination.iataCode,
						name: shortest.destination.name
					}
				}
			: null;

	return {
		directRoutes,
		airlines,
		airportPrices,
		topAirlines,
		shortestRoute
	};
}
