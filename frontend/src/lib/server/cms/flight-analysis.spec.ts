/**
 * Tests for flight-analysis module
 *
 * Covers:
 * - Empty input handling
 * - Single flight processing
 * - Multiple flights aggregation
 * - Min-heap top-K extraction
 * - Edge cases (missing airline, missing duration, etc.)
 */

import { describe, it, expect } from 'vitest';
import { analyzeFlightData, type FlightAnalysisResult } from './flight-analysis';
import type { NormalizedDirection } from './flights-types';

// ============================================
// Test Data Factories
// ============================================

function createFlight(overrides: Partial<NormalizedDirection> = {}): NormalizedDirection {
	return {
		id: 'test-flight-1',
		origin: { iataCode: 'MOW', name: 'Москва' },
		destination: { iataCode: 'LED', name: 'Санкт-Петербург' },
		price: 5000,
		currency: 'RUB',
		transfers: 0,
		departDate: '2026-02-01',
		returnDate: null,
		expiresAt: '2026-01-31T23:59:59Z',
		fetchedAt: '2026-01-24T12:00:00Z',
		badges: [],
		...overrides
	};
}

function createFlightWithAirline(
	iataCode: string,
	name: string,
	price: number,
	origin: string = 'MOW',
	destination: string = 'LED',
	duration?: number
): NormalizedDirection {
	return createFlight({
		id: `flight-${iataCode}-${price}`,
		airline: { iataCode, name },
		origin: { iataCode: origin, name: `City ${origin}` },
		destination: { iataCode: destination, name: `City ${destination}` },
		price,
		duration
	});
}

// ============================================
// Tests
// ============================================

describe('analyzeFlightData', () => {
	describe('empty input handling', () => {
		it('returns empty result for empty array', () => {
			const result = analyzeFlightData([]);

			expect(result).toEqual({
				directRoutes: [],
				airlines: [],
				airportPrices: [],
				topAirlines: [],
				shortestRoute: null
			});
		});

		it('returns empty result for null-like input', () => {
			// @ts-expect-error Testing runtime safety
			const result = analyzeFlightData(null);

			expect(result).toEqual({
				directRoutes: [],
				airlines: [],
				airportPrices: [],
				topAirlines: [],
				shortestRoute: null
			});
		});

		it('returns empty result for undefined input', () => {
			// @ts-expect-error Testing runtime safety
			const result = analyzeFlightData(undefined);

			expect(result).toEqual({
				directRoutes: [],
				airlines: [],
				airportPrices: [],
				topAirlines: [],
				shortestRoute: null
			});
		});
	});

	describe('single flight processing', () => {
		it('processes single flight correctly', () => {
			const flight = createFlightWithAirline('SU', 'Аэрофлот', 5000, 'MOW', 'LED', 90);
			const result = analyzeFlightData([flight]);

			expect(result.directRoutes).toHaveLength(1);
			expect(result.directRoutes[0]).toEqual({
				airportCode: 'MOW',
				airportName: 'City MOW',
				cityName: 'City MOW',
				minPrice: 5000
			});

			expect(result.airlines).toHaveLength(1);
			expect(result.airlines[0]).toEqual({ iataCode: 'SU', name: 'Аэрофлот' });

			expect(result.airportPrices).toHaveLength(1);
			expect(result.airportPrices[0]).toEqual({
				airportCode: 'LED',
				airportName: 'City LED',
				minPrice: 5000
			});

			expect(result.topAirlines).toHaveLength(1);
			expect(result.topAirlines[0]).toEqual({
				iataCode: 'SU',
				name: 'Аэрофлот',
				flightCount: 1
			});

			expect(result.shortestRoute).toEqual({
				duration: 90,
				airline: { iataCode: 'SU', name: 'Аэрофлот' },
				origin: { iataCode: 'MOW', name: 'City MOW' },
				destination: { iataCode: 'LED', name: 'City LED' }
			});
		});

		it('handles flight without airline', () => {
			const flight = createFlight({ airline: undefined, duration: 120 });
			const result = analyzeFlightData([flight]);

			expect(result.airlines).toHaveLength(0);
			expect(result.topAirlines).toHaveLength(0);
			// shortestRoute requires airline
			expect(result.shortestRoute).toBeNull();
		});

		it('handles flight without duration', () => {
			const flight = createFlightWithAirline('SU', 'Аэрофлот', 5000);
			const result = analyzeFlightData([flight]);

			expect(result.shortestRoute).toBeNull();
		});

		it('handles flight with zero duration', () => {
			const flight = createFlightWithAirline('SU', 'Аэрофлот', 5000, 'MOW', 'LED', 0);
			const result = analyzeFlightData([flight]);

			// Zero duration should be skipped
			expect(result.shortestRoute).toBeNull();
		});
	});

	describe('multiple flights aggregation', () => {
		it('groups direct routes by origin and keeps min price', () => {
			const flights = [
				createFlightWithAirline('SU', 'Аэрофлот', 5000, 'MOW', 'LED'),
				createFlightWithAirline('SU', 'Аэрофлот', 3000, 'MOW', 'LED'),
				createFlightWithAirline('S7', 'S7 Airlines', 4000, 'MOW', 'LED'),
				createFlightWithAirline('SU', 'Аэрофлот', 6000, 'SVO', 'LED')
			];

			const result = analyzeFlightData(flights);

			expect(result.directRoutes).toHaveLength(2);
			// Sorted by price ascending
			expect(result.directRoutes[0].airportCode).toBe('MOW');
			expect(result.directRoutes[0].minPrice).toBe(3000);
			expect(result.directRoutes[1].airportCode).toBe('SVO');
			expect(result.directRoutes[1].minPrice).toBe(6000);
		});

		it('extracts unique airlines sorted by code', () => {
			const flights = [
				createFlightWithAirline('SU', 'Аэрофлот', 5000),
				createFlightWithAirline('S7', 'S7 Airlines', 4000),
				createFlightWithAirline('SU', 'Аэрофлот', 3000),
				createFlightWithAirline('DP', 'Победа', 2000)
			];

			const result = analyzeFlightData(flights);

			expect(result.airlines).toHaveLength(3);
			expect(result.airlines.map((a) => a.iataCode)).toEqual(['DP', 'S7', 'SU']);
		});

		it('finds min prices by destination airport', () => {
			const flights = [
				createFlightWithAirline('SU', 'Аэрофлот', 5000, 'MOW', 'LED'),
				createFlightWithAirline('SU', 'Аэрофлот', 3000, 'MOW', 'LED'),
				createFlightWithAirline('S7', 'S7 Airlines', 4000, 'MOW', 'AER'),
				createFlightWithAirline('DP', 'Победа', 2000, 'MOW', 'AER')
			];

			const result = analyzeFlightData(flights);

			expect(result.airportPrices).toHaveLength(2);
			// Sorted by price ascending
			expect(result.airportPrices[0]).toEqual({
				airportCode: 'AER',
				airportName: 'City AER',
				minPrice: 2000
			});
			expect(result.airportPrices[1]).toEqual({
				airportCode: 'LED',
				airportName: 'City LED',
				minPrice: 3000
			});
		});

		it('finds shortest route correctly', () => {
			const flights = [
				createFlightWithAirline('SU', 'Аэрофлот', 5000, 'MOW', 'LED', 90),
				createFlightWithAirline('S7', 'S7 Airlines', 4000, 'MOW', 'LED', 85),
				createFlightWithAirline('DP', 'Победа', 3000, 'MOW', 'LED', 100)
			];

			const result = analyzeFlightData(flights);

			expect(result.shortestRoute).toEqual({
				duration: 85,
				airline: { iataCode: 'S7', name: 'S7 Airlines' },
				origin: { iataCode: 'MOW', name: 'City MOW' },
				destination: { iataCode: 'LED', name: 'City LED' }
			});
		});
	});

	describe('top airlines min-heap', () => {
		it('returns top 3 airlines by flight count (default)', () => {
			const flights = [
				// SU: 4 flights
				createFlightWithAirline('SU', 'Аэрофлот', 5000),
				createFlightWithAirline('SU', 'Аэрофлот', 5100),
				createFlightWithAirline('SU', 'Аэрофлот', 5200),
				createFlightWithAirline('SU', 'Аэрофлот', 5300),
				// S7: 3 flights
				createFlightWithAirline('S7', 'S7 Airlines', 4000),
				createFlightWithAirline('S7', 'S7 Airlines', 4100),
				createFlightWithAirline('S7', 'S7 Airlines', 4200),
				// DP: 2 flights
				createFlightWithAirline('DP', 'Победа', 3000),
				createFlightWithAirline('DP', 'Победа', 3100),
				// U6: 1 flight
				createFlightWithAirline('U6', 'Уральские авиалинии', 6000)
			];

			const result = analyzeFlightData(flights);

			expect(result.topAirlines).toHaveLength(3);
			expect(result.topAirlines[0]).toEqual({
				iataCode: 'SU',
				name: 'Аэрофлот',
				flightCount: 4
			});
			expect(result.topAirlines[1]).toEqual({
				iataCode: 'S7',
				name: 'S7 Airlines',
				flightCount: 3
			});
			expect(result.topAirlines[2]).toEqual({
				iataCode: 'DP',
				name: 'Победа',
				flightCount: 2
			});
		});

		it('respects custom topAirlinesCount parameter', () => {
			const flights = [
				createFlightWithAirline('SU', 'Аэрофлот', 5000),
				createFlightWithAirline('SU', 'Аэрофлот', 5100),
				createFlightWithAirline('S7', 'S7 Airlines', 4000),
				createFlightWithAirline('DP', 'Победа', 3000),
				createFlightWithAirline('U6', 'Уральские авиалинии', 6000)
			];

			const result = analyzeFlightData(flights, 2);

			expect(result.topAirlines).toHaveLength(2);
			expect(result.topAirlines[0].iataCode).toBe('SU');
			expect(result.topAirlines[0].flightCount).toBe(2);
		});

		it('handles fewer airlines than requested top count', () => {
			const flights = [
				createFlightWithAirline('SU', 'Аэрофлот', 5000),
				createFlightWithAirline('S7', 'S7 Airlines', 4000)
			];

			const result = analyzeFlightData(flights, 5);

			expect(result.topAirlines).toHaveLength(2);
		});

		it('handles ties in flight count correctly', () => {
			const flights = [
				createFlightWithAirline('SU', 'Аэрофлот', 5000),
				createFlightWithAirline('SU', 'Аэрофлот', 5100),
				createFlightWithAirline('S7', 'S7 Airlines', 4000),
				createFlightWithAirline('S7', 'S7 Airlines', 4100),
				createFlightWithAirline('DP', 'Победа', 3000),
				createFlightWithAirline('DP', 'Победа', 3100)
			];

			const result = analyzeFlightData(flights);

			expect(result.topAirlines).toHaveLength(3);
			// All have 2 flights each
			expect(result.topAirlines.every((a) => a.flightCount === 2)).toBe(true);
		});
	});

	describe('edge cases', () => {
		it('handles mixed flights with and without airlines', () => {
			const flights = [
				createFlightWithAirline('SU', 'Аэрофлот', 5000, 'MOW', 'LED', 90),
				createFlight({ airline: undefined, duration: 80 }),
				createFlightWithAirline('S7', 'S7 Airlines', 4000, 'MOW', 'AER', 120)
			];

			const result = analyzeFlightData(flights);

			expect(result.airlines).toHaveLength(2);
			// Shortest has airline, so it's valid (flight without airline excluded)
			expect(result.shortestRoute?.duration).toBe(90);
		});

		it('handles null airline name', () => {
			const flight = createFlight({
				airline: { iataCode: 'XX', name: null }
			});

			const result = analyzeFlightData([flight]);

			expect(result.airlines[0]).toEqual({ iataCode: 'XX', name: null });
			expect(result.topAirlines[0].name).toBeNull();
		});

		it('handles large dataset efficiently', () => {
			// Generate 1000 flights
			const flights: NormalizedDirection[] = [];
			const airlines = ['SU', 'S7', 'DP', 'U6', 'N4', 'FV'];

			for (let i = 0; i < 1000; i++) {
				const airlineCode = airlines[i % airlines.length];
				flights.push(
					createFlightWithAirline(
						airlineCode,
						`Airline ${airlineCode}`,
						1000 + Math.floor(Math.random() * 9000),
						`ORIG${i % 50}`,
						`DEST${i % 30}`,
						60 + Math.floor(Math.random() * 180)
					)
				);
			}

			const startTime = performance.now();
			const result = analyzeFlightData(flights);
			const duration = performance.now() - startTime;

			// Should complete in reasonable time (< 100ms)
			expect(duration).toBeLessThan(100);

			// Verify correct output structure
			expect(result.directRoutes.length).toBeGreaterThan(0);
			expect(result.airlines.length).toBe(6);
			expect(result.topAirlines.length).toBe(3);
			expect(result.shortestRoute).not.toBeNull();
		});
	});
});
