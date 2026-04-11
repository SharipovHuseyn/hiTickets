// cms/src/app/api/v1/hotels/search/route.ts

import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { hotelProvider } from '@/integrations/etg'
import { cachedJsonResponse } from '../../cached-json-response'

export const dynamic = 'force-dynamic'

interface EnrichedHotel {
  etgHotelId: number
  name: string | null
  starRating: number | null
  primaryPhoto: string | null
}

/**
 * GET /api/v1/hotels/search
 *
 * Query params:
 * - cityCode: IATA city code (required)
 * - checkin: check-in date YYYY-MM-DD (required)
 * - checkout: check-out date YYYY-MM-DD (required)
 * - adults: number of adults (required)
 *
 * Response: { success: true, meta, data: { hotels: HotelCard[], currency } }
 * Cache: s-maxage=900 (15 min)
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  // Step 1 — Parse and validate required params
  const sp = request.nextUrl.searchParams
  const cityCode = sp.get('cityCode')
  const checkin = sp.get('checkin')
  const checkout = sp.get('checkout')
  const adults = sp.get('adults')

  const missing = ['cityCode', 'checkin', 'checkout', 'adults'].filter(k => !sp.get(k))
  if (missing.length > 0) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'MISSING_PARAMS',
          message: `Missing required params: ${missing.join(', ')}`,
        },
      },
      { status: 400 },
    )
  }

  try {
    // Step 2 — Look up city → etgRegionId
    const payload = await getPayload({ config })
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
    const regionId: number = city.etgRegionId as number

    // Step 3 — Call ETG SERP
    const adultsCount = parseInt(adults!, 10) || 2
    const serpResults = await hotelProvider.searchByRegion({
      checkin: checkin!,
      checkout: checkout!,
      residency: 'ru',
      language: 'ru',
      guests: [{ adults: adultsCount, children: [] }],
      region_id: regionId,
      currency: 'USD',
    })

    // Step 4 — Enrich from Hotels collection (batch lookup)
    const hids = serpResults.map(r => r.hid)
    const hotelsResult =
      hids.length > 0
        ? await payload.find({
            collection: 'hotels',
            where: { etgHotelId: { in: hids } },
            limit: hids.length,
          })
        : { docs: [] }

    // Build lookup map: hid (string) → EnrichedHotel
    // etgHotelId is stored as a number in MongoDB; ETG hids are strings → String(h.etgHotelId)
    const hotelMap = new Map<string, EnrichedHotel>()
    for (const h of hotelsResult.docs) {
      const photos = Array.isArray(h.photos) ? h.photos : []
      hotelMap.set(String(h.etgHotelId), {
        etgHotelId: h.etgHotelId as number,
        name: (h.name as string) ?? null,
        starRating: (h.starRating as number) ?? null,
        primaryPhoto: (photos[0] as { url?: string })?.url ?? null,
      })
    }

    // Step 5 — Build HotelCard array
    // Hotels not found in CMS → hotel: null (NOT filtered out)
    const hotels = serpResults.map(r => ({
      hid: r.hid,
      rate: {
        price: r.price,
        currency: r.currency,
        matchHash: r.matchHash,
        stars: r.stars,
      },
      hotel: hotelMap.get(r.hid) ?? null,
    }))

    // Step 6 — Return cached response (TTL = 900s → s-maxage=900)
    const currency = serpResults[0]?.currency ?? 'USD'
    return cachedJsonResponse(
      {
        success: true,
        meta: { checkin, checkout, adults, cityCode, total: hotels.length },
        data: { hotels, currency },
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
