import type { Payload } from 'payload'
import { hotelProvider, HotelEnricher } from '@/integrations/etg'
import type { EnrichedHotelCard } from '@/integrations/etg/services/hotel-enricher'
import { aviasalesProvider } from '@/integrations/travelpayouts/providers/aviasales'
import { cacheManager } from '@/integrations/travelpayouts/core/cache-manager'
import { getCachedOrBuild, PAGE_CACHE_TTL } from '../../page-cache-utils'
import {
	findCountryDocsByCodes,
	findCountryRegionsByCodes,
	isCityRegion,
	type RawEtgRegionDoc,
} from './regions.repository'
import {
	buildDefaultDates,
	mapCountryDocSummary,
	mapCountrySummary,
	mapPopularCity,
	mapPopularHotelCard,
	type CountrySummary,
	type PopularCity,
	type PopularHotelCard,
} from './hotels-page.mapper'
import { reviewTitle } from './review-title'

type SharedSerpHotel = {
	card: PopularHotelCard
	city: PopularCity
	country: CountrySummary
}

type HotelGroup = {
	citySlug: string
	cityName: string
	iataCode: string
	etgRegionId: number | null
	countrySlug: string
	countryName: string
	isoCode: string
	hotels: ReturnType<typeof mapPopularHotelCard>[]
}

type ReviewDoc = {
	hid?: number | null
	hotelName?: string | null
	averageRating?: number | null
	rating?: number | null
	reviewCount?: number | null
	reviews?:
		| Array<{
				author?: string | null
				reviewPlus?: string | null
				reviewMinus?: string | null
				created?: string | null
			}>
		| null
}

type ReviewItem = NonNullable<ReviewDoc['reviews']>[number]

function pickReviewText(review: ReviewItem): string | null {
	const positive = review?.reviewPlus?.trim() || null
	const negative = review?.reviewMinus?.trim() || null

	if (positive && negative) return `${positive} ${negative}`
	return positive ?? negative
}

function logHotelsPage(stage: string, details: Record<string, unknown>) {
	console.info('[hotels-page]', stage, details)
}

const CITY_HOTELS_LIMIT = 10
const CITY_FETCH_LIMIT = 100
const REVIEWS_LIMIT = 17
const DEMO_REVIEW_POOL_LIMIT = 200

type HotelReviewCard = {
	hid: number
	hotelName: string | null
	author: string | null
	rating: number | null
	reviewTitle: string | null
	reviewCount: number | null
	text: string | null
	date: string | null
}

type BuildReviewsSectionOptions = {
	enableDemoData: boolean
	seed: string
}

function shouldCacheNonEmptyArray<T>(data: T[]): boolean {
	return data.length > 0
}

function shouldCacheDiscoverCountry(data: CountrySummary & { cities: PopularCity[] }): boolean {
	return data.cities.length > 0
}

function compareNullableNumbersAsc(a: number | null | undefined, b: number | null | undefined): number {
	const left = typeof a === 'number' && Number.isFinite(a) ? a : null
	const right = typeof b === 'number' && Number.isFinite(b) ? b : null

	if (left === null && right === null) return 0
	if (left === null) return 1
	if (right === null) return -1
	return left - right
}

function compareNullableNumbersDesc(a: number | null | undefined, b: number | null | undefined): number {
	return compareNullableNumbersAsc(b, a)
}

function hashSeed(input: string): number {
	let hash = 2166136261

	for (let index = 0; index < input.length; index += 1) {
		hash ^= input.charCodeAt(index)
		hash = Math.imul(hash, 16777619)
	}

	return hash >>> 0
}

function shuffleDeterministically<T>(items: T[], seed: string): T[] {
	const result = [...items]
	let state = hashSeed(seed) || 1

	for (let index = result.length - 1; index > 0; index -= 1) {
		state = Math.imul(state, 1664525) + 1013904223
		const randomIndex = (state >>> 0) % (index + 1)
		const current = result[index]
		result[index] = result[randomIndex]
		result[randomIndex] = current
	}

	return result
}

function mapReviewDocToCard(doc: ReviewDoc, hotelName: string | null): HotelReviewCard | null {
	if (typeof doc.hid !== 'number' || !Array.isArray(doc.reviews) || doc.reviews.length === 0) return null

	const firstReviewWithText = doc.reviews.find((review) => Boolean(pickReviewText(review))) ?? doc.reviews[0]
	if (!firstReviewWithText) return null

	return {
		hid: doc.hid,
		hotelName,
		author: firstReviewWithText.author ?? null,
		rating: doc.averageRating ?? doc.rating ?? null,
		reviewTitle: reviewTitle(doc.averageRating ?? doc.rating ?? null),
		reviewCount: doc.reviewCount ?? null,
		text: pickReviewText(firstReviewWithText),
		date: firstReviewWithText.created ?? null,
	}
}

async function buildDemoReviews(
	payload: Payload,
	hotelByHid: Map<number, SharedSerpHotel>,
	seed: string,
): Promise<{ reviews: HotelReviewCard[]; poolSize: number }> {
	const reviewsResult = await payload.find({
		collection: 'etg-reviews',
		limit: DEMO_REVIEW_POOL_LIMIT,
		depth: 0,
	})

	const pool = (reviewsResult.docs as ReviewDoc[])
		.map((doc) => {
			const hotel = typeof doc.hid === 'number' ? hotelByHid.get(doc.hid) : undefined
			const hotelName = hotel?.card.hotel?.name ?? doc.hotelName ?? null
			return mapReviewDocToCard(doc, hotelName)
		})
		.filter((review): review is HotelReviewCard => review !== null)

	return {
		reviews: shuffleDeterministically(pool, seed).slice(0, REVIEWS_LIMIT),
		poolSize: pool.length,
	}
}

function sortEnrichedHotels(hotels: EnrichedHotelCard[]): EnrichedHotelCard[] {
	return [...hotels].sort((a, b) => {
		const aRating = a.reviews?.averageRating ?? null
		const bRating = b.reviews?.averageRating ?? null
		const aHasRating = aRating != null
		const bHasRating = bRating != null

		if (aHasRating !== bHasRating) {
			return aHasRating ? -1 : 1
		}

		if (aHasRating && bHasRating) {
			const byRating = compareNullableNumbersDesc(aRating, bRating)
			if (byRating !== 0) return byRating
		}

		const byPrice = compareNullableNumbersAsc(a.rate?.price ?? null, b.rate?.price ?? null)
		if (byPrice !== 0) return byPrice

		return a.hid - b.hid
	})
}

// ─── Popular cities ───────────────────────────────────────────────────────────

async function fetchPopularDirectionCities(
	payload: Payload,
	{ origin, locale, currency }: { origin: string; locale: string; currency: string },
): Promise<PopularCity[]> {
	const directionsResult = await aviasalesProvider.getCityDirections({
		origin,
		currency,
		market: locale,
	})

	if (!directionsResult.success || !directionsResult.data) {
		throw new Error(
			`UPSTREAM_POPULAR_DIRECTIONS:${directionsResult.error?.message ?? 'Failed to load popular directions'}`,
		)
	}

	const destinationCodes = Object.keys(directionsResult.data)
	if (destinationCodes.length === 0) return []

	const regionsResult = await payload.find({
		collection: 'etg-regions',
		where: { iata: { in: destinationCodes } },
		limit: destinationCodes.length * 3,
		depth: 0,
	})

	const regionByIata = new Map<string, RawEtgRegionDoc>()
	for (const region of regionsResult.docs as RawEtgRegionDoc[]) {
		if (!region.iata || !isCityRegion(region) || regionByIata.has(region.iata)) continue
		regionByIata.set(region.iata, region)
	}

	return destinationCodes
		.map((code) => regionByIata.get(code))
		.filter((r): r is RawEtgRegionDoc => Boolean(r))
		.map((r) => mapPopularCity(r, locale))
}

export function loadPopularCitiesSection(
	payload: Payload,
	{ origin, locale, currency }: { origin: string; locale: string; currency: string },
) {
	return getCachedOrBuild(cacheManager, {
		key: `hotels-popular-cities:${origin.toLowerCase()}:${locale}:${currency.toLowerCase()}`,
		ttl: PAGE_CACHE_TTL.POPULAR_ROUTES,
		logLabel: 'hotels-page',
		shouldCache: shouldCacheNonEmptyArray,
		onMiss: () => fetchPopularDirectionCities(payload, { origin, locale, currency }),
	})
}

// ─── Discover country ─────────────────────────────────────────────────────────

export function loadDiscoverCountrySection(
	countrySummary: CountrySummary,
	popularCities: PopularCity[],
	{ country, origin, locale, currency }: { country: string; origin: string; locale: string; currency: string },
) {
	return getCachedOrBuild(cacheManager, {
		key: `hotels-discover-country:${country.toLowerCase()}:${origin.toLowerCase()}:${locale}:${currency.toLowerCase()}`,
		ttl: PAGE_CACHE_TTL.POPULAR_ROUTES,
		logLabel: 'hotels-page',
		shouldCache: shouldCacheDiscoverCountry,
		onMiss: async () => ({ ...countrySummary, cities: popularCities }),
	})
}

// ─── Shared SERP ──────────────────────────────────────────────────────────────

function serializePopularCityRegionIds(popularCities: PopularCity[]): string {
	const regionIds = popularCities
		.map((city) => city.etgRegionId)
		.filter((regionId): regionId is number => typeof regionId === 'number')

	return regionIds.length > 0 ? regionIds.join(',') : 'none'
}

async function fetchRankedHotelsForCity(
	payload: Payload,
	{
		city,
		country,
		locale,
		currency,
		countrySummary,
	}: {
		city: PopularCity
		country: string
		locale: string
		currency: string
		countrySummary: CountrySummary
	},
): Promise<SharedSerpHotel[]> {
	if (typeof city.etgRegionId !== 'number') {
		logHotelsPage('sharedSerp-city-skip', {
			country,
			locale,
			currency,
			cityIataCode: city.iataCode,
			citySlug: city.slug,
			reason: 'missing-city-etg-region-id',
		})
		return []
	}

	const { checkin, checkout } = buildDefaultDates()
	const serpResults = await hotelProvider.searchByRegion({
		region_id: city.etgRegionId,
		checkin,
		checkout,
		currency,
		language: locale,
		residency: country.toLowerCase(),
		guests: [{ adults: 2, children: [] }],
		hotels_limit: CITY_FETCH_LIMIT,
	})
	if (serpResults.length === 0) {
		logHotelsPage('sharedSerp-city-empty-serp', {
			country,
			locale,
			currency,
			cityIataCode: city.iataCode,
			cityEtgRegionId: city.etgRegionId,
		})
		return []
	}

	const enriched = await new HotelEnricher(payload).enrich(serpResults, locale as 'ru' | 'en', currency)
	const rankedHotels = sortEnrichedHotels(enriched).slice(0, CITY_HOTELS_LIMIT)

	logHotelsPage('sharedSerp-city', {
		country,
		locale,
		currency,
		cityIataCode: city.iataCode,
		cityEtgRegionId: city.etgRegionId,
		serpResultsCount: serpResults.length,
		enrichedCount: enriched.length,
		rankedHotelsCount: rankedHotels.length,
		rankedHotelHidsSample: rankedHotels.slice(0, 5).map((hotel) => hotel.hid),
	})

	return rankedHotels.map((card) => ({
		card,
		city,
		country: countrySummary,
	}))
}

async function fetchSharedSerpHotels(
	payload: Payload,
	{
		country,
		locale,
		currency,
		popularCities,
		countrySummary,
	}: {
		country: string
		locale: string
		currency: string
		popularCities: PopularCity[]
		countrySummary: CountrySummary
	},
): Promise<SharedSerpHotel[]> {
	const countryCities = popularCities.filter(
		(city): city is PopularCity & { etgRegionId: number } =>
			city.countryCode === country && typeof city.etgRegionId === 'number',
	)
	if (countryCities.length === 0) {
		logHotelsPage('sharedSerp', {
			country,
			locale,
			currency,
			popularCitiesCount: popularCities.length,
			countryCitiesCount: 0,
			sharedHotelsCount: 0,
		})
		return []
	}

	const cityResults = await Promise.all(
		countryCities.map((city) =>
			fetchRankedHotelsForCity(payload, {
				city,
				country,
				locale,
				currency,
				countrySummary,
			}),
		),
	)
	const sharedHotels = cityResults.flat()

	logHotelsPage('sharedSerp', {
		country,
		locale,
		currency,
		popularCitiesCount: popularCities.length,
		countryCitiesCount: countryCities.length,
		cityRegionIds: countryCities.map((city) => city.etgRegionId).slice(0, 10),
		sharedHotelsCount: sharedHotels.length,
		sharedCitiesCount: new Set(sharedHotels.map((hotel) => hotel.city.iataCode)).size,
		sharedHotelHidsSample: sharedHotels.slice(0, 5).map((hotel) => hotel.card.hid),
	})

	return sharedHotels
}

export function loadSharedSerpSection(
	payload: Payload,
	{
		country,
		origin,
		locale,
		currency,
		popularCities,
		countrySummary,
	}: {
		country: string
		origin: string
		locale: string
		currency: string
		popularCities: PopularCity[]
		countrySummary: CountrySummary
	},
) {
	return getCachedOrBuild(cacheManager, {
		key: `hotels-serp:${country.toLowerCase()}:${origin.toLowerCase()}:${locale}:${currency.toLowerCase()}:${serializePopularCityRegionIds(popularCities)}`,
		ttl: PAGE_CACHE_TTL.POPULAR_ROUTES,
		logLabel: 'hotels-page',
		shouldCache: shouldCacheNonEmptyArray,
		onMiss: () => fetchSharedSerpHotels(payload, { country, locale, currency, popularCities, countrySummary }),
	})
}

// ─── Derived sections ─────────────────────────────────────────────────────────


export async function buildBestDestinationsSection(
	payload: Payload,
	popularCities: PopularCity[],
	locale: string,
) {
	const countryMap = new Map<
		string,
		CountrySummary & { cities: PopularCity[] }
	>()
	const countryCodes = Array.from(
		new Set(
			popularCities
				.map((city) => city.countryCode?.toUpperCase() ?? null)
				.filter((countryCode): countryCode is string => Boolean(countryCode)),
		),
	)
	const [countryDocsByCode, countryRegionsByCode] = await Promise.all([
		findCountryDocsByCodes(payload, countryCodes),
		findCountryRegionsByCodes(payload, countryCodes),
	])

	for (const city of popularCities) {
		const countryCode = city.countryCode?.toUpperCase()
		if (!countryCode) continue

		const existing = countryMap.get(countryCode)
		const country =
			countryDocsByCode.get(countryCode)
				? mapCountryDocSummary(countryDocsByCode.get(countryCode)!, locale, countryCode)
				: mapCountrySummary(
					countryRegionsByCode.get(countryCode) ?? { countryCode, name: countryCode, type: 'country' },
					locale,
					countryCode,
				)
		const target = existing ?? { ...country, cities: [] }
		const cityKey = `${city.etgRegionId ?? ''}:${city.iataCode}:${city.slug}`

		if (!target.cities.some((item) => `${item.etgRegionId ?? ''}:${item.iataCode}:${item.slug}` === cityKey)) {
			target.cities.push(city)
		}

		if (!existing) countryMap.set(countryCode, target)
	}

	return Array.from(countryMap.values())
}

export function buildPopularHotelsSection(sharedHotels: SharedSerpHotel[]): HotelGroup[] {
	const groups = new Map<string, HotelGroup>()

	for (const { card, city, country } of sharedHotels) {
		const groupKey = String(city.etgRegionId ?? city.iataCode ?? city.slug)
		const existing = groups.get(groupKey)
		if (!existing && groups.size >= 10) continue

		const hotelCard = mapPopularHotelCard({ card, city, country })
		if (existing) {
			if (existing.hotels.length < CITY_HOTELS_LIMIT) {
				existing.hotels.push(hotelCard)
			}
		} else {
			groups.set(groupKey, {
				citySlug: city.slug,
				cityName: city.name,
				iataCode: city.iataCode,
				etgRegionId: city.etgRegionId ?? null,
				countrySlug: country.slug,
				countryName: country.name,
				isoCode: country.isoCode,
				hotels: [hotelCard],
			})
		}
	}

	return Array.from(groups.values())
}

export async function buildReviewsSection(
	payload: Payload,
	sharedHotels: SharedSerpHotel[],
	options: BuildReviewsSectionOptions,
) {
	const hotelByHid = new Map<number, SharedSerpHotel>()
	for (const hotel of sharedHotels) {
		if (!hotelByHid.has(hotel.card.hid)) hotelByHid.set(hotel.card.hid, hotel)
	}

	const hids = Array.from(hotelByHid.keys())
	if (hids.length === 0 && !options.enableDemoData) return []

	const reviewsResult = hids.length
		? await payload.find({
				collection: 'etg-reviews',
				where: { hid: { in: hids } },
				limit: hids.length,
				depth: 0,
			})
		: { docs: [] }

	const reviewByHid = new Map<number, ReviewDoc>()
	for (const doc of reviewsResult.docs as ReviewDoc[]) {
		if (typeof doc.hid === 'number' && Array.isArray(doc.reviews) && doc.reviews.length > 0) {
			reviewByHid.set(doc.hid, doc)
		}
	}

	const reviews: HotelReviewCard[] = []
	for (const hid of hids) {
		const doc = reviewByHid.get(hid)
		if (!doc) continue

		const hotel = hotelByHid.get(hid)
		const reviewCard = mapReviewDocToCard(doc, hotel?.card.hotel?.name ?? null)
		if (!reviewCard) continue

		reviews.push(reviewCard)

		if (reviews.length >= REVIEWS_LIMIT) break
	}

	let demoReviewPoolCount = 0
	let demoFallbackUsed = false

	if (reviews.length === 0 && options.enableDemoData) {
		const demoReviews = await buildDemoReviews(payload, hotelByHid, options.seed)
		demoReviewPoolCount = demoReviews.poolSize
		demoFallbackUsed = demoReviews.reviews.length > 0
		reviews.push(...demoReviews.reviews)
	}

	logHotelsPage('reviews', {
		sharedHotelsCount: sharedHotels.length,
		uniqueHidsCount: hids.length,
		reviewDocsCount: reviewsResult.docs.length,
		matchedReviewDocsCount: reviewByHid.size,
		demoDataEnabled: options.enableDemoData,
		demoFallbackUsed,
		demoReviewPoolCount,
		returnedReviewsCount: reviews.length,
		returnedReviewHidsSample: reviews.slice(0, 5).map((review) => review.hid),
	})

	return reviews
}
