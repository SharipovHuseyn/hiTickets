import 'dotenv/config'

/**
 * @deprecated Use import-regions.ts as the single ETG region import pipeline.
 * This file remains as a thin compatibility wrapper for tests and legacy invocations.
 */

/**
 * Calculates the great-circle distance between two geographic coordinates
 * using the Haversine formula. Returns distance in kilometres.
 */
export function haversineKm(
	lat1: number,
	lon1: number,
	lat2: number,
	lon2: number,
): number {
	const R = 6371
	const dLat = ((lat2 - lat1) * Math.PI) / 180
	const dLon = ((lon2 - lon1) * Math.PI) / 180
	const a =
		Math.sin(dLat / 2) ** 2 +
		Math.cos((lat1 * Math.PI) / 180) *
			Math.cos((lat2 * Math.PI) / 180) *
			Math.sin(dLon / 2) ** 2
	return R * 2 * Math.asin(Math.sqrt(a))
}

/**
 * Case-insensitive, whitespace-trimmed name lookup against a pre-built Map.
 * Index keys must already be lower-cased when the Map is built.
 */
export function matchByName<T>(name: string, nameIndex: Map<string, T>): T | undefined {
	return nameIndex.get(name.toLowerCase().trim())
}

/**
 * Returns the Payload collection + document ID for a given ETG region ID
 * if an explicit mapping exists in region-overrides.json.
 * Cities take precedence over countries when a region ID appears in both.
 */
export function applyOverrides(
	regionId: number,
	overrides: { cities: Record<string, string>; countries: Record<string, string> },
): { collection: 'cities' | 'countries'; payloadId: string } | undefined {
	const key = String(regionId)
	if (overrides.cities[key]) return { collection: 'cities', payloadId: overrides.cities[key] }
	if (overrides.countries[key]) return { collection: 'countries', payloadId: overrides.countries[key] }
	return undefined
}

async function main(): Promise<void> {
	console.warn(
		'[map-regions] Deprecated. Delegating to import-regions.ts so cities and countries use one matching pipeline.',
	)

	await import('./import-regions')
}

main().catch((err: unknown) => {
	console.error('[map-regions] Fatal error:', err)
	process.exit(1)
})
