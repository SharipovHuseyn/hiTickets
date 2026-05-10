// cms/src/app/api/v1/hotels/search/route.ts

import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { hotelProvider, validateSearchRequest, HotelEnricher } from '@/integrations/etg'
import { cachedJsonResponse } from '../../cached-json-response'
import { resolveLocale } from '../../locale-utils'

export const dynamic = 'force-dynamic'

/**
 * POST /api/v1/hotels/search
 *
 * Body (JSON):
 *   - regionId:  number (ETG region ID, preferred — skips city lookup)
 *   - cityCode:  string (IATA city code — used if regionId not provided)
 *   - checkin:   string (YYYY-MM-DD, required)
 *   - checkout:  string (YYYY-MM-DD, required)
 *   - guests:    Array<{ adults: number, children?: number[] }> (required, 1 item = 1 room)
 *   - residency: string (ISO 3166-1 alpha-2 lowercase, optional, default "ru")
 *   - currency:  string (ISO 4217, optional, default "USD")
 *   - language:  string (ETG language code, optional, default "ru")
 *
 * Response: { success: true, meta, data: { hotels: EnrichedHotelCard[], currency } }
 * Cache: s-maxage=900 (15 min)
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  // Step 1 — Parse body
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON' },
      },
      { status: 400 },
    )
  }

  // Step 2 — Validate
  const validation = validateSearchRequest(body)
  if (!validation.valid) {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'VALIDATION_ERROR', errors: validation.errors },
      },
      { status: 400 },
    )
  }
  const { regionId: validatedRegionId, cityCode, checkin, checkout, guests, residency, currency, language } = validation.data

  // Phase 9.5: optional amenities filter (AND logic)
  const amenities: string[] = Array.isArray((body as Record<string, unknown>).amenities)
    ? ((body as Record<string, unknown>).amenities as string[]).filter(a => typeof a === 'string' && a.length > 0)
    : []

  try {
    const payload = await getPayload({ config })
    const localeResult = resolveLocale(language, payload.config)
    let regionId: number

    // Step 3 — Resolve regionId: use directly if provided, else look up city → etgRegionId
    if (validatedRegionId) {
      regionId = validatedRegionId
    } else if (cityCode) {
      const citiesResult = await payload.find({
        collection: 'cities',
        where: { iataCode: { equals: cityCode } },
        limit: 1,
      })
      const city = citiesResult.docs[0]
      if (!city || !city.etgRegionId) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: 'NOT_FOUND',
              message: `City "${cityCode}" not found or has no ETG region mapping`,
            },
          },
          { status: 404 },
        )
      }
      regionId = city.etgRegionId as number
    } else {
      // Should not happen — validator ensures one is present
      return NextResponse.json(
        {
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'regionId or cityCode required' },
        },
        { status: 400 },
      )
    }

    // Step 4 — Call ETG SERP
    const serpResults = await hotelProvider.searchByRegion({
      checkin,
      checkout,
      residency,
      language,
      guests,
      region_id: regionId,
      currency,
    })

    // Step 5 — Enrich from CMS (static + reviews + POI + package policy)
    // Pass requested currency to ensure consistent display (ETG may return mixed currencies)
    const enricher = new HotelEnricher(payload)
    const hotels = await enricher.enrich(serpResults, localeResult.locale, currency)

    // Phase 9.5: Apply amenities filter (AND logic — hotel must have ALL requested amenities)
    const filteredHotels = amenities.length > 0
      ? hotels.filter(
          (card) =>
            card.hotel &&
            amenities.every((code) => card.hotel!.amenities.some((amenity) => amenity.code === code)),
        )
      : hotels

    // Step 6 — Return cached response (TTL = 900s)
    // Use requested currency (not ETG response) for consistent display
    return cachedJsonResponse(
      {
        success: true,
        meta: {
          checkin,
          checkout,
          guests: guests.length,
          cityCode,
          regionId,
          total: filteredHotels.length,
        },
        data: { hotels: filteredHotels, currency },
      },
      900,
    )
  } catch (error) {
    console.error('[hotels/search] Error:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error',
        },
      },
      { status: 500 },
    )
  }
}
