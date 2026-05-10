import type { Payload } from 'payload'
import type { EtgRegion } from '@/payload-types'

export type RawEtgRegionDoc = Partial<EtgRegion> & {
	etgRegionId?: number | null
	displayName?: string | null
	type?: string | null
	countryCode?: string | null
	iata?: string | null
	name?: unknown
	countryName?: unknown
	hids?: unknown
}

export type RawCountryDoc = {
	id?: string | number | null
	isoCode?: string | null
	slug?: string | null
	name?: unknown
	etgRegionId?: number | null
}

type RawCollection = {
	find: (query: object, options?: object) => unknown
}

type RawCursorWithLimit = {
	limit: (limit: number) => unknown
}

type PayloadWithDbCollections = Payload & {
	db?: {
		collections?: Record<string, RawCollection | undefined>
	}
}

const REGION_PROJECTION = {
	etgRegionId: 1,
	displayName: 1,
	type: 1,
	countryCode: 1,
	iata: 1,
	name: 1,
	countryName: 1,
}

function normalizeRegionType(type: string | null | undefined): string {
	return type?.trim().toLowerCase() || ''
}

export function isCountryRegion(region: Pick<RawEtgRegionDoc, 'type'> | null | undefined): boolean {
	return normalizeRegionType(region?.type) === 'country'
}

export function isCityRegion(region: Pick<RawEtgRegionDoc, 'type'> | null | undefined): boolean {
	return normalizeRegionType(region?.type) === 'city'
}

function rawCollection(payload: Payload): RawCollection | null {
	const col = (payload as PayloadWithDbCollections).db?.collections?.['etg-regions']
	return col ?? null
}

async function toArray<T>(value: unknown): Promise<T[]> {
	if (Array.isArray(value)) return value as T[]
	if (value && typeof (value as { toArray?: unknown }).toArray === 'function') {
		return (value as { toArray: () => Promise<T[]> }).toArray()
	}
	return []
}

export async function findCountryRegion(
	payload: Payload,
	countryCode: string,
): Promise<RawEtgRegionDoc | null> {
	const col = rawCollection(payload)
	if (col) {
		const cursor = col.find(
			{ countryCode, type: { $in: ['Country', 'country'] } },
			{ projection: REGION_PROJECTION },
		) as RawCursorWithLimit
		const docs = await toArray<RawEtgRegionDoc>(cursor.limit(1))
		return docs[0] ?? null
	}

	const result = await payload.find({
		collection: 'etg-regions',
		where: { countryCode: { equals: countryCode } },
		limit: 1000,
		depth: 0,
	})

	return (result.docs as RawEtgRegionDoc[]).find(isCountryRegion) ?? null
}

export async function findCountryDoc(
	payload: Payload,
	countryCode: string,
): Promise<RawCountryDoc | null> {
	const result = await payload.find({
		collection: 'countries',
		where: { isoCode: { equals: countryCode } },
		limit: 1,
		depth: 0,
	})

	return (result.docs as RawCountryDoc[])[0] ?? null
}

export async function findCountryDocsByCodes(
	payload: Payload,
	countryCodes: string[],
): Promise<Map<string, RawCountryDoc>> {
	if (countryCodes.length === 0) return new Map()

	const result = await payload.find({
		collection: 'countries',
		where: { isoCode: { in: countryCodes } },
		limit: countryCodes.length,
		depth: 0,
	})

	return new Map(
		(result.docs as RawCountryDoc[])
			.filter((country): country is RawCountryDoc & { isoCode: string } => Boolean(country.isoCode))
			.map((country) => [country.isoCode, country]),
	)
}

export async function findCountryRegionsByCodes(
	payload: Payload,
	countryCodes: string[],
): Promise<Map<string, RawEtgRegionDoc>> {
	if (countryCodes.length === 0) return new Map()

	const col = rawCollection(payload)
	if (col) {
		const docs = await toArray<RawEtgRegionDoc>(col.find(
			{ countryCode: { $in: countryCodes }, type: { $in: ['Country', 'country'] } },
			{ projection: REGION_PROJECTION },
		))

		return new Map(
			docs
				.filter((r): r is RawEtgRegionDoc & { countryCode: string } =>
					Boolean(r.countryCode && isCountryRegion(r)),
				)
				.map((r) => [r.countryCode, r]),
		)
	}

	const result = await payload.find({
		collection: 'etg-regions',
		where: { countryCode: { in: countryCodes } },
		limit: Math.max(countryCodes.length * 100, 1000),
		depth: 0,
	})

	return new Map(
		(result.docs as RawEtgRegionDoc[])
			.filter((r): r is RawEtgRegionDoc & { countryCode: string } =>
				Boolean(r.countryCode && isCountryRegion(r)),
			)
			.map((r) => [r.countryCode, r]),
	)
}

export async function findRegionsByEtgIds(
	payload: Payload,
	regionIds: number[],
): Promise<Map<number, RawEtgRegionDoc>> {
	if (regionIds.length === 0) return new Map()

	const result = await payload.find({
		collection: 'etg-regions',
		where: { etgRegionId: { in: regionIds } },
		limit: regionIds.length,
		depth: 0,
	})

	const regionMap = new Map<number, RawEtgRegionDoc>()
	for (const region of result.docs as RawEtgRegionDoc[]) {
		if (typeof region.etgRegionId === 'number') {
			regionMap.set(region.etgRegionId, region)
		}
	}

	return regionMap
}

export async function findRegionsByHotelIds(
	payload: Payload,
	countryCode: string,
	hotelIds: number[],
): Promise<Map<number, RawEtgRegionDoc>> {
	if (hotelIds.length === 0) return new Map()

	const col = rawCollection(payload)
	if (!col) return new Map()

	const docs = await toArray<RawEtgRegionDoc>(col.find(
		{ countryCode, type: { $ne: 'Country' }, hids: { $in: hotelIds } },
		{ projection: { ...REGION_PROJECTION, hids: 1 } },
	))

	const regionByHotelId = new Map<number, RawEtgRegionDoc>()
	for (const region of docs) {
		for (const hid of parseNumericArray(region.hids)) {
			if (!regionByHotelId.has(hid)) regionByHotelId.set(hid, region)
		}
	}

	return regionByHotelId
}

function parseNumericArray(value: unknown): number[] {
	if (!Array.isArray(value)) return []
	return value
		.map((item) => {
			if (typeof item === 'number' && Number.isFinite(item)) return item
			if (typeof item === 'string') {
				const n = Number.parseInt(item, 10)
				return Number.isFinite(n) ? n : null
			}
			return null
		})
		.filter((item): item is number => item !== null)
}
