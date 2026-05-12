import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { RegionMatcher, type MatchResult } from '@/integrations/etg/matchers/region-matcher'
import type { EtgRegionDump } from '@/integrations/etg/types'
import type { City, Country } from '@/payload-types'

/**
 * Import Regions Integration Tests
 *
 * Tests for the ETG region import script and RegionMatcher integration.
 * Uses mocked Payload operations to test integration flow without database.
 */
describe('Import Regions Integration (int)', () => {
	// Test fixtures
	const mockCities: City[] = [
		{
			id: 'city-1',
			name: 'Москва',
			slug: 'moscow',
			iataCode: 'MOW',
			countryCode: 'RU',
			updatedAt: '2024-01-01T00:00:00Z',
			createdAt: '2024-01-01T00:00:00Z',
		},
		{
			id: 'city-2',
			name: 'Санкт-Петербург',
			slug: 'saint-petersburg',
			iataCode: 'LED',
			countryCode: 'RU',
			updatedAt: '2024-01-01T00:00:00Z',
			createdAt: '2024-01-01T00:00:00Z',
		},
		{
			id: 'city-3',
			name: 'Bangkok',
			slug: 'bangkok',
			iataCode: 'BKK',
			countryCode: 'TH',
			updatedAt: '2024-01-01T00:00:00Z',
			createdAt: '2024-01-01T00:00:00Z',
		},
		{
			id: 'city-4',
			name: 'Сочи',
			slug: 'sochi',
			iataCode: 'AER',
			countryCode: 'RU',
			etgRegionId: 500, // Already has etgRegionId (flat field)
			updatedAt: '2024-01-01T00:00:00Z',
			createdAt: '2024-01-01T00:00:00Z',
		},
	]

	const mockCountries: Country[] = [
		{
			id: 'country-1',
			name: 'Россия',
			slug: 'russia',
			isoCode: 'RU',
			updatedAt: '2024-01-01T00:00:00Z',
			createdAt: '2024-01-01T00:00:00Z',
		},
		{
			id: 'country-2',
			name: 'Таиланд',
			slug: 'thailand',
			isoCode: 'TH',
			updatedAt: '2024-01-01T00:00:00Z',
			createdAt: '2024-01-01T00:00:00Z',
		},
		{
			id: 'country-3',
			name: 'Турция',
			slug: 'turkey',
			isoCode: 'TR',
			updatedAt: '2024-01-01T00:00:00Z',
			createdAt: '2024-01-01T00:00:00Z',
		},
	]

	const mockEtgRegions: EtgRegionDump[] = [
		{
			id: 100,
			type: 'City',
			name: { ru: 'Москва', en: 'Moscow' },
			country_name: { ru: 'Россия', en: 'Russia' },
			country_code: 'RU',
			iata: 'MOW',
		},
		{
			id: 101,
			type: 'City',
			name: { ru: 'Санкт-Петербург', en: 'Saint Petersburg' },
			country_name: { ru: 'Россия', en: 'Russia' },
			country_code: 'RU',
			iata: 'LED',
		},
		{
			id: 200,
			type: 'Country',
			name: { ru: 'Россия', en: 'Russia' },
			country_name: { ru: 'Россия', en: 'Russia' },
			country_code: 'RU',
		},
		{
			id: 201,
			type: 'Country',
			name: { ru: 'Таиланд', en: 'Thailand' },
			country_name: { ru: 'Таиланд', en: 'Thailand' },
			country_code: 'TH',
		},
		{
			id: 202,
			type: 'Country',
			name: { ru: 'Турция', en: 'Turkiye' },
			country_name: { ru: 'Турция', en: 'Turkiye' },
			country_code: undefined as unknown as string,
		},
		{
			id: 300,
			type: 'City',
			name: { ru: 'Бангкок', en: 'Bangkok' },
			country_name: { ru: 'Таиланд', en: 'Thailand' },
			country_code: 'TH',
			iata: 'BKK',
		},
		// Unmatched regions
		{
			id: 999,
			type: 'City',
			name: { ru: 'НесуществующийГород', en: 'НесуществующийГород' },
			country_name: { ru: 'Неизвестная страна', en: 'Unknown Country' },
			country_code: 'XX',
			iata: 'XXX',
		},
		{
			id: 998,
			type: 'Country',
			name: { ru: 'Неизвестная страна', en: 'Неизвестная страна' },
			country_name: { ru: 'Неизвестная страна', en: 'Unknown Country' },
			country_code: 'XX',
		},
		// Non-city/country type (should be skipped)
		{
			id: 400,
			type: 'Region',
			name: { ru: 'Московская область', en: 'Moscow Oblast' },
			country_name: { ru: 'Россия', en: 'Russia' },
			country_code: 'RU',
		},
	]

	describe('Import Script Structure', () => {
		it('RegionMatcher can be imported and instantiated', () => {
			const matcher = new RegionMatcher(mockCities, mockCountries)
			expect(matcher).toBeInstanceOf(RegionMatcher)
		})

		it('RegionMatcher exposes required matching methods', () => {
			const matcher = new RegionMatcher(mockCities, mockCountries)
			expect(typeof matcher.matchCityByIata).toBe('function')
			expect(typeof matcher.matchCityByName).toBe('function')
			expect(typeof matcher.matchCountry).toBe('function')
			expect(typeof matcher.matchAll).toBe('function')
		})

		it('MatchResult interface has correct structure', () => {
			const matcher = new RegionMatcher([], [])
			const result = matcher.matchAll([])

			expect(result).toHaveProperty('matched')
			expect(result).toHaveProperty('unmatched')
			expect(result.matched).toHaveProperty('cities')
			expect(result.matched).toHaveProperty('countries')
			expect(result.unmatched).toHaveProperty('cities')
			expect(result.unmatched).toHaveProperty('countries')
			expect(Array.isArray(result.matched.cities)).toBe(true)
			expect(Array.isArray(result.matched.countries)).toBe(true)
			expect(Array.isArray(result.unmatched.cities)).toBe(true)
			expect(Array.isArray(result.unmatched.countries)).toBe(true)
		})
	})

	describe('Idempotency Verification', () => {
		let mockPayload: {
			find: ReturnType<typeof vi.fn>
			update: ((args: { collection: string; id: string; data: { etgRegionId: number } }) => Promise<unknown>) &
				ReturnType<typeof vi.fn>
		}
		let cityDataStore: Map<string, City>

		beforeEach(() => {
			vi.clearAllMocks()

			// Simulate in-memory database
			cityDataStore = new Map(mockCities.map((city) => [city.id, { ...city }]))

			mockPayload = {
				find: vi.fn(),
				update: vi.fn().mockImplementation(async ({ collection, id, data }) => {
					if (collection === 'cities') {
						const city = cityDataStore.get(id)
						if (city) {
							const updated = {
								...city,
								etgRegionId: data.etgRegionId,
							}
							cityDataStore.set(id, updated)
							return updated
						}
					}
					return null
				}),
			}
		})

		afterEach(() => {
			vi.restoreAllMocks()
		})

		it('first import sets etgRegionId correctly', async () => {
			const matcher = new RegionMatcher(mockCities, mockCountries)
			const result = matcher.matchAll(mockEtgRegions)

			// Simulate the import update loop for cities
			for (const { cityId, etgRegionId } of result.matched.cities) {
				await mockPayload.update({
					collection: 'cities',
					id: cityId,
					data: { etgRegionId },
				})
			}

			// Verify Moscow was updated
			const moscowUpdated = cityDataStore.get('city-1')
			expect(moscowUpdated?.etgRegionId).toBe(100)

			// Verify St. Petersburg was updated
			const spbUpdated = cityDataStore.get('city-2')
			expect(spbUpdated?.etgRegionId).toBe(101)

			// Verify Bangkok was updated
			const bangkokUpdated = cityDataStore.get('city-3')
			expect(bangkokUpdated?.etgRegionId).toBe(300)
		})

		it('second import preserves same etgRegionId values', async () => {
			const matcher = new RegionMatcher(mockCities, mockCountries)

			// First import
			const result1 = matcher.matchAll(mockEtgRegions)
			for (const { cityId, etgRegionId } of result1.matched.cities) {
				await mockPayload.update({
					collection: 'cities',
					id: cityId,
					data: { etgRegionId },
				})
			}

			// Capture state after first import
			const moscowAfterFirst = cityDataStore.get('city-1')?.etgRegionId

			// Second import with same data
			const result2 = matcher.matchAll(mockEtgRegions)
			for (const { cityId, etgRegionId } of result2.matched.cities) {
				await mockPayload.update({
					collection: 'cities',
					id: cityId,
					data: { etgRegionId },
				})
			}

			// Verify same etgRegionId is preserved
			const moscowAfterSecond = cityDataStore.get('city-1')?.etgRegionId
			expect(moscowAfterSecond).toBe(moscowAfterFirst)
			expect(moscowAfterSecond).toBe(100)
		})

		it('re-import does not create duplicate entries', async () => {
			const matcher = new RegionMatcher(mockCities, mockCountries)

			// Run import twice
			const result1 = matcher.matchAll(mockEtgRegions)
			const result2 = matcher.matchAll(mockEtgRegions)

			// Same number of matches both times
			expect(result2.matched.cities.length).toBe(result1.matched.cities.length)
			expect(result2.matched.countries.length).toBe(result1.matched.countries.length)

			// Same cityIds matched
			const cityIds1 = result1.matched.cities.map((c) => c.cityId).sort()
			const cityIds2 = result2.matched.cities.map((c) => c.cityId).sort()
			expect(cityIds2).toEqual(cityIds1)
		})

		it('existing etgRegionId in database is overwritten with new value', async () => {
			// city-4 (Sochi) already has etgRegionId: 500
			const etgRegionWithSochi: EtgRegionDump[] = [
				{
					id: 600, // Different from existing 500
					type: 'City',
					name: { ru: 'Сочи', en: 'Sochi' },
					country_name: { ru: 'Россия', en: 'Russia' },
					country_code: 'RU',
					iata: 'AER',
				},
			]

			const matcher = new RegionMatcher(mockCities, mockCountries)
			const result = matcher.matchAll(etgRegionWithSochi)

			// Verify match was found
			expect(result.matched.cities.length).toBe(1)
			expect(result.matched.cities[0].cityId).toBe('city-4')
			expect(result.matched.cities[0].etgRegionId).toBe(600)

			// Apply update
			for (const { cityId, etgRegionId } of result.matched.cities) {
				await mockPayload.update({
					collection: 'cities',
					id: cityId,
					data: { etgRegionId },
				})
			}

			// Verify value was updated from 500 to 600
			const sochiUpdated = cityDataStore.get('city-4')
			expect(sochiUpdated?.etgRegionId).toBe(600)
		})
	})

	describe('RegionMatcher Integration', () => {
		it('matches cities by IATA code (primary strategy)', () => {
			const matcher = new RegionMatcher(mockCities, mockCountries)
			const result = matcher.matchAll(mockEtgRegions)

			// Moscow matched by IATA
			const moscowMatch = result.matched.cities.find((c) => c.cityId === 'city-1')
			expect(moscowMatch).toBeDefined()
			expect(moscowMatch?.etgRegionId).toBe(100)
			expect(moscowMatch?.matchedBy).toBe('iata')

			// St. Petersburg matched by IATA
			const spbMatch = result.matched.cities.find((c) => c.cityId === 'city-2')
			expect(spbMatch).toBeDefined()
			expect(spbMatch?.etgRegionId).toBe(101)
			expect(spbMatch?.matchedBy).toBe('iata')
		})

		it('matches countries by ISO code', () => {
			const matcher = new RegionMatcher(mockCities, mockCountries)
			const result = matcher.matchAll(mockEtgRegions)

			// Russia matched
			const russiaMatch = result.matched.countries.find((c) => c.countryId === 'country-1')
			expect(russiaMatch).toBeDefined()
			expect(russiaMatch?.etgRegionId).toBe(200)

			// Thailand matched
			const thailandMatch = result.matched.countries.find((c) => c.countryId === 'country-2')
			expect(thailandMatch).toBeDefined()
			expect(thailandMatch?.etgRegionId).toBe(201)
		})

		it('falls back to localized country names when country_code is missing', () => {
			const matcher = new RegionMatcher(mockCities, mockCountries)
			const result = matcher.matchAll(mockEtgRegions)

			const turkeyMatch = result.matched.countries.find((c) => c.countryId === 'country-3')
			expect(turkeyMatch).toBeDefined()
			expect(turkeyMatch?.etgRegionId).toBe(202)
		})

		it('falls back to name+country matching when IATA not found', () => {
			// City without IATA in database but with name+countryCode
			const citiesWithNameOnly: City[] = [
				{
					id: 'city-name-only',
					name: 'Казань',
					slug: 'kazan',
					iataCode: '', // No IATA
					countryCode: 'RU',
					updatedAt: '2024-01-01T00:00:00Z',
					createdAt: '2024-01-01T00:00:00Z',
				},
			]

			const regionsWithKazan: EtgRegionDump[] = [
				{
					id: 102,
					type: 'City',
					name: { ru: 'Казань', en: 'Kazan' },
					country_name: { ru: 'Россия', en: 'Russia' },
					country_code: 'RU',
					// No IATA - should fall back to name matching
				},
			]

			const matcher = new RegionMatcher(citiesWithNameOnly, [])
			const result = matcher.matchAll(regionsWithKazan)

			expect(result.matched.cities.length).toBe(1)
			expect(result.matched.cities[0].cityId).toBe('city-name-only')
			expect(result.matched.cities[0].matchedBy).toBe('name')
		})

		it('skips non-city/country region types', () => {
			const matcher = new RegionMatcher(mockCities, mockCountries)
			const result = matcher.matchAll(mockEtgRegions)

			// Region type (id: 400) should not appear in matched or unmatched
			const allMatchedIds = [
				...result.matched.cities.map((c) => c.etgRegionId),
				...result.matched.countries.map((c) => c.etgRegionId),
			]
			const allUnmatchedIds = [
				...result.unmatched.cities.map((r) => r.id),
				...result.unmatched.countries.map((r) => r.id),
			]

			expect(allMatchedIds).not.toContain(400)
			expect(allUnmatchedIds).not.toContain(400)
		})

		it('handles case-insensitive matching', () => {
			const regionsWithMixedCase: EtgRegionDump[] = [
				{
					id: 100,
					type: 'city', // lowercase
					name: { ru: 'Москва', en: 'Moscow' },
					country_name: { ru: 'Россия', en: 'Russia' },
					country_code: 'ru', // lowercase
					iata: 'mow', // lowercase
				},
				{
					id: 200,
					type: 'COUNTRY', // uppercase
					name: { ru: 'Россия', en: 'Russia' },
					country_name: { ru: 'Россия', en: 'Russia' },
					country_code: 'RU',
				},
			]

			const matcher = new RegionMatcher(mockCities, mockCountries)
			const result = matcher.matchAll(regionsWithMixedCase)

			expect(result.matched.cities.length).toBe(1)
			expect(result.matched.countries.length).toBe(1)
		})

		it('MatchResult contains correct etgRegionId values', () => {
			const matcher = new RegionMatcher(mockCities, mockCountries)
			const result = matcher.matchAll(mockEtgRegions)

			// All matched cities should have numeric etgRegionId
			for (const match of result.matched.cities) {
				expect(typeof match.etgRegionId).toBe('number')
				expect(match.etgRegionId).toBeGreaterThan(0)
			}

			// All matched countries should have numeric etgRegionId
			for (const match of result.matched.countries) {
				expect(typeof match.etgRegionId).toBe('number')
				expect(match.etgRegionId).toBeGreaterThan(0)
			}
		})
	})

	describe('Unmatched Logging', () => {
		it('captures unmatched city regions', () => {
			const matcher = new RegionMatcher(mockCities, mockCountries)
			const result = matcher.matchAll(mockEtgRegions)

			// City with id: 999 should be unmatched
			const unmatchedCity = result.unmatched.cities.find((r) => r.id === 999)
			expect(unmatchedCity).toBeDefined()
			expect(unmatchedCity?.type).toBe('City')
			expect(unmatchedCity?.iata).toBe('XXX')
		})

		it('captures unmatched country regions', () => {
			const matcher = new RegionMatcher(mockCities, mockCountries)
			const result = matcher.matchAll(mockEtgRegions)

			// Country with id: 998 should be unmatched
			const unmatchedCountry = result.unmatched.countries.find((r) => r.id === 998)
			expect(unmatchedCountry).toBeDefined()
			expect(unmatchedCountry?.type).toBe('Country')
			expect(unmatchedCountry?.country_code).toBe('XX')
		})

		it('unmatched regions have correct structure for JSON logging', () => {
			const matcher = new RegionMatcher(mockCities, mockCountries)
			const result = matcher.matchAll(mockEtgRegions)

			// Verify all unmatched regions can be serialized to JSON
			const unmatchedForLog = [
				...result.unmatched.cities.map((r) => ({
					id: r.id,
					type: r.type,
					name: r.name,
					country_code: r.country_code,
					iata: r.iata,
				})),
				...result.unmatched.countries.map((r) => ({
					id: r.id,
					type: r.type,
					name: r.name,
					country_code: r.country_code,
				})),
			]

			// Should serialize without errors
			const jsonString = JSON.stringify(unmatchedForLog, null, 2)
			expect(jsonString).toBeDefined()
			expect(typeof jsonString).toBe('string')

			// Can be parsed back
			const parsed = JSON.parse(jsonString)
			expect(Array.isArray(parsed)).toBe(true)
			expect(parsed.length).toBe(unmatchedForLog.length)
		})

		it('unmatched log structure matches expected format', () => {
			const matcher = new RegionMatcher(mockCities, mockCountries)
			const result = matcher.matchAll(mockEtgRegions)

			// Create log structure as import script would
			const logStructure = {
				exportedAt: new Date().toISOString(),
				count: result.unmatched.cities.length + result.unmatched.countries.length,
				cities: result.unmatched.cities.length,
				countries: result.unmatched.countries.length,
				regions: [
					...result.unmatched.cities.map((r) => ({
						id: r.id,
						type: r.type,
						name: r.name,
						country_code: r.country_code,
						iata: r.iata,
					})),
					...result.unmatched.countries.map((r) => ({
						id: r.id,
						type: r.type,
						name: r.name,
						country_code: r.country_code,
						iata: r.iata,
					})),
				],
			}

			// Verify structure
			expect(logStructure).toHaveProperty('exportedAt')
			expect(logStructure).toHaveProperty('count')
			expect(logStructure).toHaveProperty('cities')
			expect(logStructure).toHaveProperty('countries')
			expect(logStructure).toHaveProperty('regions')
			expect(logStructure.count).toBe(logStructure.regions.length)
			expect(logStructure.cities).toBe(result.unmatched.cities.length)
			expect(logStructure.countries).toBe(result.unmatched.countries.length)
		})

		it('empty unmatched list when all regions match', () => {
			// Only create ETG regions that will match
			const matchableRegions: EtgRegionDump[] = [
				{
					id: 100,
					type: 'City',
					name: { ru: 'Москва', en: 'Moscow' },
					country_name: { ru: 'Россия', en: 'Russia' },
					country_code: 'RU',
					iata: 'MOW',
				},
				{
					id: 200,
					type: 'Country',
					name: { ru: 'Россия', en: 'Russia' },
					country_name: { ru: 'Россия', en: 'Russia' },
					country_code: 'RU',
				},
			]

			const matcher = new RegionMatcher(mockCities, mockCountries)
			const result = matcher.matchAll(matchableRegions)

			expect(result.unmatched.cities).toHaveLength(0)
			expect(result.unmatched.countries).toHaveLength(0)
		})
	})

	describe('Edge Cases', () => {
		it('handles empty regions array', () => {
			const matcher = new RegionMatcher(mockCities, mockCountries)
			const result = matcher.matchAll([])

			expect(result.matched.cities).toHaveLength(0)
			expect(result.matched.countries).toHaveLength(0)
			expect(result.unmatched.cities).toHaveLength(0)
			expect(result.unmatched.countries).toHaveLength(0)
		})

		it('handles empty cities and countries arrays', () => {
			const matcher = new RegionMatcher([], [])
			const result = matcher.matchAll(mockEtgRegions)

			expect(result.matched.cities).toHaveLength(0)
			expect(result.matched.countries).toHaveLength(0)
			// All city/country type regions should be unmatched
			expect(result.unmatched.cities.length).toBeGreaterThan(0)
			expect(result.unmatched.countries.length).toBeGreaterThan(0)
		})

		it('handles regions without optional fields', () => {
			const minimalRegion: EtgRegionDump[] = [
				{
					id: 1,
					type: 'City',
					name: { ru: 'Тест', en: 'Test' },
					country_name: { ru: 'Россия', en: 'Russia' },
					country_code: 'RU',
					// No iata
				},
			]

			const matcher = new RegionMatcher(mockCities, mockCountries)
			const result = matcher.matchAll(minimalRegion)

			// Should not throw, region goes to unmatched (no IATA, no name match)
			expect(result.unmatched.cities).toHaveLength(1)
		})

		it('handles duplicate IATA codes in ETG data gracefully', () => {
			const duplicateIataRegions: EtgRegionDump[] = [
				{
					id: 100,
					type: 'City',
					name: { ru: 'Москва', en: 'Moscow' },
					country_name: { ru: 'Россия', en: 'Russia' },
					country_code: 'RU',
					iata: 'MOW',
				},
				{
					id: 150, // Different ID, same IATA
					type: 'City',
					name: { ru: 'Москва центр', en: 'Moscow Center' },
					country_name: { ru: 'Россия', en: 'Russia' },
					country_code: 'RU',
					iata: 'MOW',
				},
			]

			const matcher = new RegionMatcher(mockCities, mockCountries)
			const result = matcher.matchAll(duplicateIataRegions)

			// Both should match to the same city
			expect(result.matched.cities).toHaveLength(2)
			expect(result.matched.cities[0].cityId).toBe('city-1')
			expect(result.matched.cities[1].cityId).toBe('city-1')
			// But have different etgRegionIds
			expect(result.matched.cities[0].etgRegionId).toBe(100)
			expect(result.matched.cities[1].etgRegionId).toBe(150)
		})
	})

	describe('Import Statistics Calculation', () => {
		it('calculates correct statistics from match result', () => {
			const matcher = new RegionMatcher(mockCities, mockCountries)
			const result = matcher.matchAll(mockEtgRegions)

			// Simulate stats calculation as in import script
			const stats = {
				totalRegions: mockEtgRegions.length,
				matchedCities: result.matched.cities.length,
				matchedCountries: result.matched.countries.length,
				unmatchedRegions: result.unmatched.cities.length + result.unmatched.countries.length,
			}

			expect(stats.totalRegions).toBe(9) // 9 regions in mockEtgRegions
			expect(stats.matchedCities).toBe(3) // Moscow, SPB, Bangkok
			expect(stats.matchedCountries).toBe(3) // Russia, Thailand, Turkey
			expect(stats.unmatchedRegions).toBe(2) // XXX city, XX country (Region type is skipped)
		})
	})
})
