// cms/src/app/api/v1/hotels/search/by-ids/route.ts

import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { hotelProvider, validateSearchByIdsRequest, HotelEnricher } from '@/integrations/etg'
import { cachedJsonResponse } from '../../../cached-json-response'
import { resolveLocale } from '../../../locale-utils'

export const dynamic = 'force-dynamic'

/**
 * POST /api/v1/hotels/search/by-ids
 *
 * Body (JSON):
 *   - hids:      number[] (ETG hotel IDs, required, max 200)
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
  const validation = validateSearchByIdsRequest(body)
  if (!validation.valid) {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'VALIDATION_ERROR', errors: validation.errors },
      },
      { status: 400 },
    )
  }
  const { hids, checkin, checkout, guests, residency, currency, language } = validation.data

  try {
    // Step 3 — Call ETG SERP by hotel IDs
    const serpResults = await hotelProvider.searchByHotelIds({
      checkin,
      checkout,
      residency,
      language,
      guests,
      hids,
      currency,
    })

    console.log('[hotels/search/by-ids] ETG raw response — hids requested:', hids, 'serpResults count:', serpResults.length)
    console.log('[hotels/search/by-ids] ETG serpResults:', JSON.stringify(serpResults, null, 2))

    // Step 4 — Enrich from CMS (static + reviews + POI + package policy)
    // Pass requested currency to ensure consistent display (ETG may return mixed currencies)
    const payload = await getPayload({ config })
    const localeResult = resolveLocale(language, payload.config)
    const enricher = new HotelEnricher(payload)
    const hotels = await enricher.enrich(serpResults, localeResult.locale, currency)

    console.log('[hotels/search/by-ids] Enriched hotels count:', hotels.length)

    // Step 5 — Return cached response (TTL = 900s)
    // Use requested currency (not ETG response) for consistent display
    return cachedJsonResponse(
      {
        success: true,
        meta: {
          checkin,
          checkout,
          guests: guests.length,
          hidsRequested: hids.length,
          total: hotels.length,
        },
        data: { hotels, currency },
      },
      900,
    )
  } catch (error) {
    console.error('[hotels/search/by-ids] Error:', error)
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
