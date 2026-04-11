// cms/src/integrations/etg/transformers/poi-transformer.ts

import type { EtgPoiDump, EtgPoiItem } from '../types/poi'

/**
 * Payload-compatible POI structure
 * Matches the EtgPoi collection schema
 */
export interface PayloadPoi {
	/** ETG Hotel ID (links to EtgHotels) */
	hid: number
	/** Array of POI objects */
	pois: EtgPoiItem[]
	/** Last update timestamp */
	lastUpdated: string
}

/**
 * Transformer for ETG POI dump data to Payload-compatible format.
 *
 * IMPORTANT NOTES:
 * - POI data is stored as JSON array in the `pois` field.
 * - The `hid` field links to the corresponding hotel in EtgHotels.
 * - POI content is NOT indexed per ETG compliance.
 */
export class PoiDumpTransformer {
	/**
	 * Transform a single ETG POI dump record to Payload format.
	 *
	 * @param poiDump - Raw ETG POI dump data
	 * @returns Payload-compatible POI document
	 */
	transform(poiDump: EtgPoiDump): PayloadPoi {
		return {
			hid: poiDump.hid,
			pois: poiDump.pois ?? [],
			lastUpdated: new Date().toISOString(),
		}
	}

	/**
	 * Transform a batch of ETG POI dump records.
	 *
	 * @param poiDumps - Array of raw ETG POI dump records
	 * @returns Array of Payload-compatible POI documents
	 */
	transformBatch(poiDumps: EtgPoiDump[]): PayloadPoi[] {
		return poiDumps.map((poiDump) => this.transform(poiDump))
	}
}

/**
 * Singleton transformer instance for convenience
 */
export const poiDumpTransformer = new PoiDumpTransformer()
