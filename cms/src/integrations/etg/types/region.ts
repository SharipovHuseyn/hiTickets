// cms/src/integrations/etg/types/region.ts

export type EtgLocalizedText = Record<string, string | null> | string | null

/**
 * Region data from /api/b2b/v3/hotel/region/dump/
 * Each region is a city, country, or geographic area where hotels are located.
 */
export interface EtgRegionDump {
  id: number
  type: string
  name: EtgLocalizedText // { ru: "Москва", en: "Moscow", ... } or single-locale string
  country_name: EtgLocalizedText
  country_code: string // ISO 3166-1 alpha-2
  iata?: string // Three-letter IATA code (only for cities/airports)
  center?: {
    latitude: number
    longitude: number
  }
  hids?: number[] // Hotel IDs in this region
  hotels?: string[] // Hotel slugs in this region
}

/**
 * Response from /api/b2b/v3/hotel/region/dump/ endpoint
 * Returns a URL to download the region dump file.
 */
export interface RegionDumpResponse {
  data: {
    url: string
    last_update: string
  }
  status: 'ok'
  error: null
}
