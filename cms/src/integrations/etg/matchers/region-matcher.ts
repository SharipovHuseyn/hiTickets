// cms/src/integrations/etg/matchers/region-matcher.ts

import type { City, Country } from '@/payload-types'
import type { EtgRegionDump } from '../types/region'

/**
 * Result of matching ETG regions to Payload cities/countries
 */
export interface MatchResult {
	matched: {
		cities: Array<{ cityId: string; etgRegionId: number; matchedBy: 'iata' | 'name' }>
		countries: Array<{ countryId: string; etgRegionId: number }>
	}
	unmatched: {
		cities: EtgRegionDump[]
		countries: EtgRegionDump[]
	}
}

/**
 * Extract localized name from ETG region.
 * ETG regions have name as Record<string, string | null> (e.g., { ru: "Москва", en: "Moscow" }).
 * Returns the Russian name first (primary locale), then English, then any available.
 */
function getRegionName(region: EtgRegionDump): string | null {
	const name = region.name
	if (!name || typeof name !== 'object') return null
	// Priority: ru -> en -> first available
	return name.ru || name.en || Object.values(name).find((v) => v != null) || null
}

/**
 * Matches ETG regions to Payload cities and countries.
 * Supports IATA-based and name+country fallback matching for cities.
 */
export class RegionMatcher {
	/** iataCode (lowercase) -> City */
	private cities: Map<string, City>
	/** "name|countryCode" (lowercase) -> City */
	private citiesByName: Map<string, City>
	/** isoCode (lowercase) -> Country */
	private countries: Map<string, Country>

	constructor(cities: City[], countries: Country[]) {
		this.cities = new Map()
		this.citiesByName = new Map()
		this.countries = new Map()

		// Build city lookup by IATA code
		for (const city of cities) {
			if (city.iataCode) {
				const key = city.iataCode.toLowerCase()
				this.cities.set(key, city)
			}

			// Build city lookup by name + countryCode
			if (city.name && city.countryCode) {
				const key = this.buildCityNameKey(city.name, city.countryCode)
				this.citiesByName.set(key, city)
			}
		}

		// Build country lookup by ISO code
		for (const country of countries) {
			if (country.isoCode) {
				const key = country.isoCode.toLowerCase()
				this.countries.set(key, country)
			}
		}
	}

	/**
	 * Build a composite key for city name + country code lookup
	 */
	private buildCityNameKey(name: string, countryCode: string): string {
		return `${name.toLowerCase()}|${countryCode.toLowerCase()}`
	}

	/**
	 * Match a city region by IATA code
	 */
	matchCityByIata(region: EtgRegionDump): City | null {
		if (!region.iata) {
			return null
		}
		const key = region.iata.toLowerCase()
		return this.cities.get(key) ?? null
	}

	/**
	 * Match a city region by name + country code.
	 * Handles localized names (Record<string, string | null>).
	 */
	matchCityByName(region: EtgRegionDump): City | null {
		const name = getRegionName(region)
		if (!name || !region.country_code) {
			return null
		}
		const key = this.buildCityNameKey(name, region.country_code)
		return this.citiesByName.get(key) ?? null
	}

	/**
	 * Match a country region by ISO code
	 */
	matchCountry(region: EtgRegionDump): Country | null {
		if (!region.country_code) {
			return null
		}
		const key = region.country_code.toLowerCase()
		return this.countries.get(key) ?? null
	}

	/**
	 * Match all ETG regions to Payload cities and countries.
	 * IATA matching is primary for cities, name+country is fallback.
	 * Skips region types other than City/Country.
	 */
	matchAll(regions: EtgRegionDump[]): MatchResult {
		const result: MatchResult = {
			matched: {
				cities: [],
				countries: [],
			},
			unmatched: {
				cities: [],
				countries: [],
			},
		}

		for (const region of regions) {
			const regionType = region.type?.toLowerCase()

			if (regionType === 'city') {
				// Try IATA first, then name+country fallback
				let city = this.matchCityByIata(region)
				let matchedBy: 'iata' | 'name' = 'iata'

				if (!city) {
					city = this.matchCityByName(region)
					matchedBy = 'name'
				}

				if (city) {
					result.matched.cities.push({
						cityId: city.id,
						etgRegionId: region.id,
						matchedBy,
					})
				} else {
					result.unmatched.cities.push(region)
				}
			} else if (regionType === 'country') {
				const country = this.matchCountry(region)

				if (country) {
					result.matched.countries.push({
						countryId: country.id,
						etgRegionId: region.id,
					})
				} else {
					result.unmatched.countries.push(region)
				}
			}
			// Skip other region types (region, state, etc.)
		}

		return result
	}
}
