// cms/tests/unit/etg/region-matcher.spec.ts
import { describe, it, expect } from 'vitest'
import { RegionMatcher } from '@/integrations/etg/matchers/region-matcher'
import type { City, Country } from '@/payload-types'
import type { EtgRegionDump } from '@/integrations/etg/types/region'

/**
 * Factory for creating mock City objects
 */
function createMockCity(overrides: Partial<City> = {}): City {
	return {
		id: 'city-1',
		name: 'Москва',
		slug: 'moscow',
		iataCode: 'MOW',
		countryCode: 'RU',
		...overrides,
	} as City
}

/**
 * Factory for creating mock Country objects
 */
function createMockCountry(overrides: Partial<Country> = {}): Country {
	return {
		id: 'country-1',
		name: 'Россия',
		slug: 'russia',
		isoCode: 'RU',
		...overrides,
	} as Country
}

/**
 * Factory for creating mock EtgRegionDump objects.
 * ETG regions have localized names as Record<string, string | null>.
 */
function createMockRegion(overrides: Partial<EtgRegionDump> = {}): EtgRegionDump {
	return {
		id: 123,
		type: 'City',
		name: { ru: 'Москва', en: 'Moscow' },
		country_name: { ru: 'Россия', en: 'Russia' },
		country_code: 'RU',
		iata: 'MOW',
		...overrides,
	}
}

describe('RegionMatcher', () => {
	describe('IATA Matching Priority', () => {
		it('matches city with valid IATA code', () => {
			const city = createMockCity({ id: 'city-mow', iataCode: 'MOW' })
			const matcher = new RegionMatcher([city], [])

			const region = createMockRegion({ iata: 'MOW' })
			const result = matcher.matchCityByIata(region)

			expect(result).toBe(city)
		})

		it('IATA matching is case-insensitive', () => {
			const city = createMockCity({ id: 'city-mow', iataCode: 'MOW' })
			const matcher = new RegionMatcher([city], [])

			const lowerCaseRegion = createMockRegion({ iata: 'mow' })
			const mixedCaseRegion = createMockRegion({ iata: 'MoW' })

			expect(matcher.matchCityByIata(lowerCaseRegion)).toBe(city)
			expect(matcher.matchCityByIata(mixedCaseRegion)).toBe(city)
		})

		it('IATA matching takes priority over name matching', () => {
			// City with IATA MOW named "Москва"
			const cityWithIata = createMockCity({
				id: 'city-mow',
				iataCode: 'MOW',
				name: 'Москва',
				countryCode: 'RU',
			})
			// Another city named "Москва" but different IATA
			const cityWithSameName = createMockCity({
				id: 'city-other',
				iataCode: 'XXX',
				name: 'Москва',
				countryCode: 'RU',
			})
			const matcher = new RegionMatcher([cityWithIata, cityWithSameName], [])

			// Region with IATA MOW should match cityWithIata, not cityWithSameName
			const region = createMockRegion({ iata: 'MOW', name: { ru: 'Москва', en: 'Moscow' }, country_code: 'RU' })
			const result = matcher.matchAll([region])

			expect(result.matched.cities).toHaveLength(1)
			expect(result.matched.cities[0].cityId).toBe('city-mow')
			expect(result.matched.cities[0].matchedBy).toBe('iata')
		})

		it('returns null when region has no IATA', () => {
			const city = createMockCity({ iataCode: 'MOW' })
			const matcher = new RegionMatcher([city], [])

			const region = createMockRegion({ iata: undefined })
			const result = matcher.matchCityByIata(region)

			expect(result).toBeNull()
		})
	})

	describe('Name Fallback Matching', () => {
		it('matches city by name + country when no IATA', () => {
			const city = createMockCity({
				id: 'city-sochi',
				name: 'Сочи',
				countryCode: 'RU',
				iataCode: 'AER', // Different IATA
			})
			const matcher = new RegionMatcher([city], [])

			// Region without IATA, should fall back to name matching
			const region = createMockRegion({
				id: 456,
				iata: undefined,
				name: { ru: 'Сочи', en: 'Sochi' },
				country_code: 'RU',
				type: 'City',
			})

			const result = matcher.matchCityByName(region)
			expect(result).toBe(city)
		})

		it('name matching is case-insensitive', () => {
			const city = createMockCity({
				id: 'city-paris',
				name: 'paris',
				countryCode: 'FR',
				iataCode: 'PAR',
			})
			const matcher = new RegionMatcher([city], [])

			const region = createMockRegion({
				iata: undefined,
				name: { ru: 'PARIS', en: 'PARIS' },
				country_code: 'fr',
			})

			const result = matcher.matchCityByName(region)
			expect(result).toBe(city)
		})

		it('returns null when region has no name', () => {
			const city = createMockCity({ name: 'Москва', countryCode: 'RU' })
			const matcher = new RegionMatcher([city], [])

			const region = createMockRegion({ name: {} as Record<string, string | null>, country_code: 'RU' })
			const result = matcher.matchCityByName(region)

			expect(result).toBeNull()
		})

		it('returns null when region has no country_code', () => {
			const city = createMockCity({ name: 'Москва', countryCode: 'RU' })
			const matcher = new RegionMatcher([city], [])

			const region = createMockRegion({ name: { ru: 'Москва' }, country_code: undefined as unknown as string })
			const result = matcher.matchCityByName(region)

			expect(result).toBeNull()
		})

		it('uses ru name first, then en, then any available', () => {
			const city = createMockCity({
				id: 'city-test',
				name: 'TestCity',
				countryCode: 'US',
				iataCode: 'TST',
			})
			const matcher = new RegionMatcher([city], [])

			// Only has 'de' name, should still match via "any available"
			const region = createMockRegion({
				iata: undefined,
				name: { ru: null, en: null, de: 'TestCity' },
				country_code: 'US',
			})

			const result = matcher.matchCityByName(region)
			expect(result).toBe(city)
		})
	})

	describe('Country Matching', () => {
		it('matches country by ISO code', () => {
			const country = createMockCountry({ id: 'country-ru', isoCode: 'RU' })
			const matcher = new RegionMatcher([], [country])

			const region = createMockRegion({ type: 'Country', country_code: 'RU' })
			const result = matcher.matchCountry(region)

			expect(result).toBe(country)
		})

		it('ISO code matching is case-insensitive', () => {
			const country = createMockCountry({ id: 'country-ru', isoCode: 'RU' })
			const matcher = new RegionMatcher([], [country])

			const lowerCaseRegion = createMockRegion({ country_code: 'ru' })
			const mixedCaseRegion = createMockRegion({ country_code: 'Ru' })

			expect(matcher.matchCountry(lowerCaseRegion)).toBe(country)
			expect(matcher.matchCountry(mixedCaseRegion)).toBe(country)
		})

		it('returns null when country_code is missing and no name matches', () => {
			const country = createMockCountry({ isoCode: 'RU' })
			const matcher = new RegionMatcher([], [country])

			const region = createMockRegion({
				country_code: undefined,
				name: { ru: 'Несовпадающая страна', en: 'Non matching country' },
				country_name: { ru: 'Несовпадающая страна', en: 'Non matching country' },
			})
			const result = matcher.matchCountry(region)

			expect(result).toBeNull()
		})

		it('returns null when no matching country exists', () => {
			const country = createMockCountry({ isoCode: 'RU' })
			const matcher = new RegionMatcher([], [country])

			const region = createMockRegion({
				country_code: 'US',
				name: { ru: 'Несовпадающая страна', en: 'Non matching country' },
				country_name: { ru: 'Несовпадающая страна', en: 'Non matching country' },
			})
			const result = matcher.matchCountry(region)

			expect(result).toBeNull()
		})

		it('falls back to English name when country_code is missing', () => {
			const country = createMockCountry({
				id: 'country-tr',
				name: 'Turkey',
				slug: 'turkey',
				isoCode: 'TR',
			})
			const matcher = new RegionMatcher([], [country])

			const region = createMockRegion({
				type: 'Country',
				name: { en: 'Turkey', ru: 'Турция' },
				country_code: undefined as unknown as string,
			})

			expect(matcher.matchCountry(region)).toBe(country)
		})

		it('falls back to Russian name when database only has Russian country names', () => {
			const country = createMockCountry({
				id: 'country-tr',
				name: 'Турция',
				slug: 'turkey',
				isoCode: 'TR',
			})
			const matcher = new RegionMatcher([], [country])

			const region = createMockRegion({
				type: 'Country',
				name: { ru: 'Турция', en: 'Turkiye' },
				country_code: undefined as unknown as string,
			})

			expect(matcher.matchCountry(region)).toBe(country)
		})

		it('falls back to country_name when ETG country name is stored there', () => {
			const country = createMockCountry({
				id: 'country-tr',
				name: 'Турция',
				slug: 'turkey',
				isoCode: 'TR',
			})
			const matcher = new RegionMatcher([], [country])

			const region = createMockRegion({
				type: 'Country',
				name: undefined,
				country_name: { ru: 'Турция', en: 'Turkiye' },
				country_code: undefined as unknown as string,
			})

			expect(matcher.matchCountry(region)).toBe(country)
		})

		it('matches known English aliases for countries', () => {
			const country = createMockCountry({
				id: 'country-tr',
				name: 'Turkey',
				slug: 'turkey',
				isoCode: 'TR',
			})
			const matcher = new RegionMatcher([], [country])

			const region = createMockRegion({
				type: 'Country',
				name: { en: 'Turkiye', ru: 'Турция' },
				country_code: undefined as unknown as string,
			})

			expect(matcher.matchCountry(region)).toBe(country)
		})
	})

	describe('Unknown/Other Region Types', () => {
		it('skips Airport type (not added to unmatched)', () => {
			const matcher = new RegionMatcher([], [])

			const region = createMockRegion({ type: 'Airport', id: 100 })
			const result = matcher.matchAll([region])

			expect(result.matched.cities).toHaveLength(0)
			expect(result.matched.countries).toHaveLength(0)
			expect(result.unmatched.cities).toHaveLength(0)
			expect(result.unmatched.countries).toHaveLength(0)
		})

		it('skips Neighborhood type', () => {
			const matcher = new RegionMatcher([], [])

			const region = createMockRegion({ type: 'Neighborhood', id: 101 })
			const result = matcher.matchAll([region])

			expect(result.matched.cities).toHaveLength(0)
			expect(result.matched.countries).toHaveLength(0)
			expect(result.unmatched.cities).toHaveLength(0)
			expect(result.unmatched.countries).toHaveLength(0)
		})

		it('skips Province type', () => {
			const matcher = new RegionMatcher([], [])

			const region = createMockRegion({ type: 'Province', id: 102 })
			const result = matcher.matchAll([region])

			expect(result.matched.cities).toHaveLength(0)
			expect(result.matched.countries).toHaveLength(0)
			expect(result.unmatched.cities).toHaveLength(0)
			expect(result.unmatched.countries).toHaveLength(0)
		})

		it('skips unknown types', () => {
			const matcher = new RegionMatcher([], [])

			const region = createMockRegion({ type: 'UnknownType', id: 103 })
			const result = matcher.matchAll([region])

			expect(result.matched.cities).toHaveLength(0)
			expect(result.matched.countries).toHaveLength(0)
			expect(result.unmatched.cities).toHaveLength(0)
			expect(result.unmatched.countries).toHaveLength(0)
		})

		it('skips Region type (generic geographic area)', () => {
			const matcher = new RegionMatcher([], [])

			const region = createMockRegion({ type: 'Region', id: 104 })
			const result = matcher.matchAll([region])

			expect(result.matched.cities).toHaveLength(0)
			expect(result.matched.countries).toHaveLength(0)
			expect(result.unmatched.cities).toHaveLength(0)
			expect(result.unmatched.countries).toHaveLength(0)
		})
	})

	describe('matchAll() Behavior', () => {
		it('returns correct structure with matched/unmatched arrays', () => {
			const city = createMockCity({ id: 'city-1', iataCode: 'MOW' })
			const country = createMockCountry({ id: 'country-1', isoCode: 'RU' })
			const matcher = new RegionMatcher([city], [country])

			const result = matcher.matchAll([])

			expect(result).toEqual({
				matched: {
					cities: [],
					countries: [],
				},
				unmatched: {
					cities: [],
					countries: [],
				},
			})
		})

		it('records matchedBy field as "iata" when matched by IATA', () => {
			const city = createMockCity({ id: 'city-mow', iataCode: 'MOW' })
			const matcher = new RegionMatcher([city], [])

			const region = createMockRegion({ type: 'City', iata: 'MOW' })
			const result = matcher.matchAll([region])

			expect(result.matched.cities[0].matchedBy).toBe('iata')
		})

		it('records matchedBy field as "name" when matched by name fallback', () => {
			const city = createMockCity({
				id: 'city-sochi',
				iataCode: 'AER',
				name: 'Сочи',
				countryCode: 'RU',
			})
			const matcher = new RegionMatcher([city], [])

			const region = createMockRegion({
				type: 'City',
				iata: undefined, // No IATA, will fall back to name
				name: { ru: 'Сочи', en: 'Sochi' },
				country_code: 'RU',
			})
			const result = matcher.matchAll([region])

			expect(result.matched.cities[0].matchedBy).toBe('name')
		})

		it('processes multiple regions correctly', () => {
			const moscowCity = createMockCity({ id: 'city-mow', iataCode: 'MOW', name: 'Москва', countryCode: 'RU' })
			const parisCity = createMockCity({ id: 'city-par', iataCode: 'PAR', name: 'Париж', countryCode: 'FR' })
			const russia = createMockCountry({ id: 'country-ru', isoCode: 'RU' })
			const france = createMockCountry({ id: 'country-fr', isoCode: 'FR' })
			const matcher = new RegionMatcher([moscowCity, parisCity], [russia, france])

			const regions: EtgRegionDump[] = [
				createMockRegion({ id: 1, type: 'City', iata: 'MOW', name: { ru: 'Москва', en: 'Moscow' }, country_code: 'RU' }),
				createMockRegion({ id: 2, type: 'City', iata: 'PAR', name: { ru: 'Париж', en: 'Paris' }, country_code: 'FR' }),
				createMockRegion({ id: 3, type: 'Country', country_code: 'RU', name: { ru: 'Россия', en: 'Russia' } }),
				createMockRegion({ id: 4, type: 'Country', country_code: 'FR', name: { ru: 'Франция', en: 'France' } }),
				createMockRegion({ id: 5, type: 'City', iata: 'XXX', name: { ru: 'Unknown', en: 'Unknown' }, country_code: 'XX' }), // Unmatched city
				createMockRegion({
					id: 6,
					type: 'Country',
					country_code: 'ZZ',
					name: { ru: 'Unknown', en: 'Unknown' },
					country_name: { ru: 'Unknown', en: 'Unknown' },
				}), // Unmatched country
			]

			const result = matcher.matchAll(regions)

			expect(result.matched.cities).toHaveLength(2)
			expect(result.matched.countries).toHaveLength(2)
			expect(result.unmatched.cities).toHaveLength(1)
			expect(result.unmatched.countries).toHaveLength(1)

			// Verify city matches
			expect(result.matched.cities).toContainEqual({
				cityId: 'city-mow',
				etgRegionId: 1,
				matchedBy: 'iata',
			})
			expect(result.matched.cities).toContainEqual({
				cityId: 'city-par',
				etgRegionId: 2,
				matchedBy: 'iata',
			})

			// Verify country matches
			expect(result.matched.countries).toContainEqual({
				countryId: 'country-ru',
				etgRegionId: 3,
			})
			expect(result.matched.countries).toContainEqual({
				countryId: 'country-fr',
				etgRegionId: 4,
			})

			// Verify unmatched
			expect(result.unmatched.cities[0].id).toBe(5)
			expect(result.unmatched.countries[0].id).toBe(6)
		})

		it('adds unmatched cities to unmatched.cities array', () => {
			const matcher = new RegionMatcher([], [])

			const region = createMockRegion({ id: 999, type: 'City', iata: 'XXX' })
			const result = matcher.matchAll([region])

			expect(result.unmatched.cities).toHaveLength(1)
			expect(result.unmatched.cities[0]).toBe(region)
		})

		it('adds unmatched countries to unmatched.countries array', () => {
			const matcher = new RegionMatcher([], [])

			const region = createMockRegion({ id: 888, type: 'Country', country_code: 'ZZ' })
			const result = matcher.matchAll([region])

			expect(result.unmatched.countries).toHaveLength(1)
			expect(result.unmatched.countries[0]).toBe(region)
		})
	})

	describe('Edge Cases', () => {
		it('handles empty regions array', () => {
			const city = createMockCity()
			const country = createMockCountry()
			const matcher = new RegionMatcher([city], [country])

			const result = matcher.matchAll([])

			expect(result.matched.cities).toHaveLength(0)
			expect(result.matched.countries).toHaveLength(0)
			expect(result.unmatched.cities).toHaveLength(0)
			expect(result.unmatched.countries).toHaveLength(0)
		})

		it('handles region without IATA and without name', () => {
			const matcher = new RegionMatcher([], [])

			const region = createMockRegion({
				type: 'City',
				iata: undefined,
				name: {} as Record<string, string | null>,
			})
			const result = matcher.matchAll([region])

			// Should be unmatched since neither IATA nor name can match
			expect(result.unmatched.cities).toHaveLength(1)
		})

		it('handles region with null values in all name locales', () => {
			const city = createMockCity({ name: 'Test', countryCode: 'RU' })
			const matcher = new RegionMatcher([city], [])

			const region = createMockRegion({
				type: 'City',
				iata: undefined,
				name: { ru: null, en: null },
				country_code: 'RU',
			})

			const result = matcher.matchCityByName(region)
			expect(result).toBeNull()
		})

		it('handles duplicate IATA codes (last one wins in map)', () => {
			const firstCity = createMockCity({ id: 'city-first', iataCode: 'DUP' })
			const secondCity = createMockCity({ id: 'city-second', iataCode: 'DUP' })
			const matcher = new RegionMatcher([firstCity, secondCity], [])

			const region = createMockRegion({ type: 'City', iata: 'DUP' })
			const result = matcher.matchAll([region])

			// Last city with same IATA wins due to Map.set() behavior
			expect(result.matched.cities).toHaveLength(1)
			expect(result.matched.cities[0].cityId).toBe('city-second')
		})

		it('handles city without iataCode (only indexed by name)', () => {
			const city = createMockCity({
				id: 'city-no-iata',
				iataCode: undefined as unknown as string,
				name: 'Городок',
				countryCode: 'RU',
			})
			const matcher = new RegionMatcher([city], [])

			// Should not match by IATA
			const regionWithIata = createMockRegion({ iata: 'XXX' })
			expect(matcher.matchCityByIata(regionWithIata)).toBeNull()

			// Should match by name
			const regionByName = createMockRegion({
				iata: undefined,
				name: { ru: 'Городок', en: 'Gorodok' },
				country_code: 'RU',
			})
			expect(matcher.matchCityByName(regionByName)).toBe(city)
		})

		it('handles city without name (only indexed by IATA)', () => {
			const city = createMockCity({
				id: 'city-no-name',
				iataCode: 'ABC',
				name: undefined as unknown as string,
				countryCode: 'RU',
			})
			const matcher = new RegionMatcher([city], [])

			// Should match by IATA
			const regionWithIata = createMockRegion({ iata: 'ABC' })
			expect(matcher.matchCityByIata(regionWithIata)).toBe(city)

			// Should not be indexed by name
			const regionByName = createMockRegion({
				iata: undefined,
				name: { ru: 'SomeName' },
				country_code: 'RU',
			})
			expect(matcher.matchCityByName(regionByName)).toBeNull()
		})

		it('handles country without isoCode', () => {
			const country = createMockCountry({
				id: 'country-no-iso',
				isoCode: undefined as unknown as string,
			})
			const matcher = new RegionMatcher([], [country])

			const region = createMockRegion({
				type: 'Country',
				country_code: 'RU',
				name: { ru: 'Несовпадающая страна', en: 'Non matching country' },
				country_name: { ru: 'Несовпадающая страна', en: 'Non matching country' },
			})
			const result = matcher.matchCountry(region)

			expect(result).toBeNull()
		})

		it('handles region type with different casing', () => {
			const city = createMockCity({ id: 'city-1', iataCode: 'MOW' })
			const country = createMockCountry({ id: 'country-1', isoCode: 'RU' })
			const matcher = new RegionMatcher([city], [country])

			const cityRegion = createMockRegion({ id: 1, type: 'CITY', iata: 'MOW' })
			const countryRegion = createMockRegion({ id: 2, type: 'COUNTRY', country_code: 'RU' })

			const result = matcher.matchAll([cityRegion, countryRegion])

			expect(result.matched.cities).toHaveLength(1)
			expect(result.matched.countries).toHaveLength(1)
		})

		it('handles region with undefined type', () => {
			const matcher = new RegionMatcher([], [])

			const region = createMockRegion({ type: undefined as unknown as string })
			const result = matcher.matchAll([region])

			// Should be skipped (not added to unmatched)
			expect(result.matched.cities).toHaveLength(0)
			expect(result.matched.countries).toHaveLength(0)
			expect(result.unmatched.cities).toHaveLength(0)
			expect(result.unmatched.countries).toHaveLength(0)
		})
	})
})
