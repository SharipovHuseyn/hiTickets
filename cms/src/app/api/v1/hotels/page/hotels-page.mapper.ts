import { reviewTitle } from './review-title'
import type { RawCountryDoc, RawEtgRegionDoc } from './regions.repository'
import type { ResolvedAmenity } from '@/integrations/etg'

// ─── Domain types ────────────────────────────────────────────────────────────

export type PopularCity = {
  slug: string
  name: string
  iataCode: string
  etgRegionId?: number | null
  countryCode?: string | null
}

export type CountrySummary = {
  isoCode: string
  slug: string
  name: string
  etgRegionId?: number | null
}

export type PopularHotelCard = {
  hid: number
  hotel?: {
    name?: string | null
    starRating?: number | null
    amenities?: ResolvedAmenity[] | null
    primaryPhoto?: string | null
    images?: string[] | null
    etgRegionId?: number | null
  } | null
  reviews?: {
    averageRating?: number | null
    reviewCount?: number | null
  } | null
  rate?: {
    price?: number | null
    currency?: string | null
  } | null
}

// ─── Text helpers ─────────────────────────────────────────────────────────────

export function getLocalizedText(value: unknown, locale: string): string | null {
  if (typeof value === 'string' && value.trim()) return value
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null

  const record = value as Record<string, unknown>
  for (const candidate of [record[locale], record.ru, record.en, ...Object.values(record)]) {
    if (typeof candidate === 'string' && candidate.trim()) return candidate
  }

  return null
}

function slugify(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || fallback
}

// ─── Region name resolution ───────────────────────────────────────────────────

export function resolveRegionName(region: RawEtgRegionDoc, locale: string): string {
  return (
    getLocalizedText(region.name, locale) ||
    region.displayName ||
    (region.iata ? `Region ${region.iata}` : null) ||
    (region.etgRegionId ? `ETG region ${region.etgRegionId}` : null) ||
    'ETG region'
  )
}

export function resolveCountryName(
  region: RawEtgRegionDoc,
  locale: string,
  fallbackCountryCode: string,
): string {
  return (
    getLocalizedText(region.countryName, locale) ||
    getLocalizedText(region.name, locale) ||
    region.displayName ||
    fallbackCountryCode
  )
}

// ─── Domain mappers ───────────────────────────────────────────────────────────

export function mapPopularCity(region: RawEtgRegionDoc, locale: string): PopularCity {
  const regionId = region.etgRegionId ?? null
  const regionName = resolveRegionName(region, locale)

  return {
    slug: slugify(regionName, region.iata?.toLowerCase() || String(regionId ?? 'region')),
    name: regionName,
    iataCode: region.iata || '',
    etgRegionId: regionId,
    countryCode: region.countryCode ?? null,
  }
}

export function mapCountrySummary(
  region: RawEtgRegionDoc,
  locale: string,
  countryCode: string,
): CountrySummary {
  return {
    isoCode: countryCode,
    slug: countryCode.toLowerCase(),
    name: resolveCountryName(region, locale, countryCode),
    etgRegionId: region.etgRegionId ?? null,
  }
}

export function mapCountryDocSummary(
  country: RawCountryDoc,
  locale: string,
  countryCode: string,
): CountrySummary {
  return {
    isoCode: country.isoCode || countryCode,
    slug: country.slug || countryCode.toLowerCase(),
    name: getLocalizedText(country.name, locale) || countryCode,
    etgRegionId: country.etgRegionId ?? null,
  }
}

export function mapPopularHotelCard({
  card,
  city,
  country,
}: {
  card: PopularHotelCard
  city: PopularCity
  country: CountrySummary
}) {
  return {
    hid: card.hid,
    hotel_info: {
      name: card.hotel?.name ?? null,
      starRating: card.hotel?.starRating ?? null,
      amenities: card.hotel?.amenities ?? [],
      primaryPhoto: card.hotel?.primaryPhoto ?? null,
      images: card.hotel?.images ?? [],
      cityName: city.name,
      citySlug: city.slug,
      countryName: country.name,
      countrySlug: country.slug,
      isoCode: country.isoCode,
    },
    reviews: {
      averageRating: card.reviews?.averageRating ?? null,
      reviewTitle: reviewTitle(card.reviews?.averageRating ?? null),
      reviewCount: card.reviews?.reviewCount ?? null,
    },
    pricePerNight:
      card.rate?.price != null && card.rate?.currency
        ? { value: card.rate.price, currency: card.rate.currency }
        : null,
  }
}

export function sortHotelsByRatingDesc(hotels: PopularHotelCard[]): PopularHotelCard[] {
  return hotels
    .filter((h) => h.reviews?.averageRating != null)
    .sort((a, b) => {
      const aR = a.reviews?.averageRating ?? null
      const bR = b.reviews?.averageRating ?? null
      if (aR === null) return 1
      if (bR === null) return -1
      if (bR !== aR) return bR - aR

      const aC = a.reviews?.reviewCount ?? null
      const bC = b.reviews?.reviewCount ?? null
      if (aC === null) return 1
      if (bC === null) return -1
      if (bC !== aC) return bC - aC

      return a.hid - b.hid
    })
}

// ─── Default dates ────────────────────────────────────────────────────────────

export function buildDefaultDates(): { checkin: string; checkout: string } {
  const fmt = (d: Date) => d.toISOString().split('T')[0]
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const checkout = new Date(tomorrow)
  checkout.setDate(checkout.getDate() + 2)
  return { checkin: fmt(tomorrow), checkout: fmt(checkout) }
}
