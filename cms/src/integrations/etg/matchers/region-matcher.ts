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
  if (!name) return null
  if (typeof name === 'string') return name
  return name.ru || name.en || Object.values(name).find((v) => v != null) || null
}

function getLocalizedTextCandidates(value: EtgRegionDump['name']): string[] {
  if (!value) return []
  if (typeof value === 'string') return [value]

  const uniqueCandidates = new Set<string>()

  for (const candidate of [value.ru, value.en, ...Object.values(value)]) {
    if (candidate) {
      uniqueCandidates.add(candidate)
    }
  }

  return [...uniqueCandidates]
}

/**
 * Matches ETG regions to Payload cities and countries.
 * Supports IATA-based and name+country fallback matching for cities.
 */
export class RegionMatcher {
  private cities: Map<string, City>
  private citiesByName: Map<string, City>
  private countries: Map<string, Country>
  private countriesByName: Map<string, Country>

  private static readonly countryNameAliases = new Map<string, string>([
    ['turkiye', 'turkey'],
    ['republic of turkey', 'turkey'],
  ])

  constructor(cities: City[], countries: Country[]) {
    this.cities = new Map()
    this.citiesByName = new Map()
    this.countries = new Map()
    this.countriesByName = new Map()

    for (const city of cities) {
      if (city.iataCode) {
        const key = city.iataCode.toLowerCase()
        this.cities.set(key, city)
      }

      if (city.name && city.countryCode) {
        const key = this.buildCityNameKey(city.name, city.countryCode)
        this.citiesByName.set(key, city)
      }
    }

    for (const country of countries) {
      if (country.isoCode) {
        const key = country.isoCode.toLowerCase()
        this.countries.set(key, country)
      }

      if (country.name) {
        this.countriesByName.set(this.normalizeCountryName(country.name), country)
      }

      if (country.slug) {
        this.countriesByName.set(this.normalizeCountryName(country.slug), country)
      }
    }
  }

  /**
   * Build a composite key for city name + country code lookup
   */
  private buildCityNameKey(name: string, countryCode: string): string {
    return `${name.toLowerCase()}|${countryCode.toLowerCase()}`
  }

  private normalizeCountryName(name: string): string {
    const normalized = name
      .normalize('NFKD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[-_]/g, ' ')
      .replace(/^(the|republic of)\s+/u, '')
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim()

    return RegionMatcher.countryNameAliases.get(normalized) ?? normalized
  }

  private getCountryRegionNames(region: EtgRegionDump): string[] {
    const candidates = [region.name, region.country_name]
    const uniqueCandidates = new Set<string>()

    for (const names of candidates) {
      for (const candidate of getLocalizedTextCandidates(names)) {
        uniqueCandidates.add(candidate)
      }
    }

    return [...uniqueCandidates]
  }

  private formatRegionLabel(region: EtgRegionDump): string {
    const name = getRegionName(region) ?? getLocalizedTextCandidates(region.country_name)[0] ?? 'unknown'
    return `${region.type ?? 'unknown'}#${region.id} ${name}`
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
   * Match a country region by ISO code, then fall back to localized names.
   */
  matchCountry(region: EtgRegionDump): Country | null {
    if (region.country_code) {
      const key = region.country_code.toLowerCase()
      const countryByCode = this.countries.get(key)
      if (countryByCode) {
        return countryByCode
      }
    }

    for (const name of this.getCountryRegionNames(region)) {
      const normalizedName = this.normalizeCountryName(name)
      const countryByName = this.countriesByName.get(normalizedName)
      if (countryByName) {
        return countryByName
      }
    }

    return null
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
          console.log(
            `[RegionMatcher] matched country ${this.formatRegionLabel(region)} -> country#${country.id}`,
          )
          result.matched.countries.push({
            countryId: country.id,
            etgRegionId: region.id,
          })
        } else {
          console.log(`[RegionMatcher] unmatched country ${this.formatRegionLabel(region)}`)
          result.unmatched.countries.push(region)
        }
      }
    }

    return result
  }
}
