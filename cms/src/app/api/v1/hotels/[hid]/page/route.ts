// cms/src/app/api/v1/hotels/[hid]/page/route.ts

import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { hotelProvider } from '@/integrations/etg'
import { AffiliateUrlBuilder } from '@/integrations/etg/utils/affiliate-url-builder'
import { HotelPageMerger } from '@/integrations/etg/services/hotel-page-merger'
import { HotelPageFetcher } from '@/integrations/etg/services/hotel-page-fetcher'
import { getAffiliateMarker } from '@/integrations/etg/config'
import { cachedJsonResponse } from '../../../cached-json-response'
import { resolveLocale } from '../../../locale-utils'

export const dynamic = 'force-dynamic'

const HP_CACHE_TTL = 600 // 10 min — matches Redis TTL in HotelProvider

interface HotelPageContext {
  params: Promise<{ hid: string }>
}

/**
 * POST /api/v1/hotels/[hid]/page
 *
 * Body (JSON):
 * - checkin: 'YYYY-MM-DD' (required)
 * - checkout: 'YYYY-MM-DD' (required)
 * - adults: number (required)
 * - children?: number[] — child ages (optional)
 * - residency?: string — default 'ru'
 * - currency?: string — default 'USD'
 * - locale?: string — default 'ru'
 *
 * Response: { success, meta, data: HotelPageMerged }
 * Cache: s-maxage=600 (10 min)
 */
export async function POST(
  request: NextRequest,
  context: HotelPageContext,
): Promise<NextResponse> {
  const { hid } = await context.params

  if (!hid) {
    return NextResponse.json(
      { success: false, error: { code: 'MISSING_PARAMS', message: 'Hotel ID is required' } },
      { status: 400 },
    )
  }

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON' } },
      { status: 400 },
    )
  }

  const checkin = body.checkin as string | undefined
  const checkout = body.checkout as string | undefined
  const adults = body.adults as number | undefined

  const missing = [
    !checkin && 'checkin',
    !checkout && 'checkout',
    adults == null && 'adults',
  ].filter(Boolean)

  if (missing.length > 0) {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'MISSING_PARAMS', message: `Missing required fields: ${missing.join(', ')}` },
      },
      { status: 400 },
    )
  }

  const children = Array.isArray(body.children) ? (body.children as number[]) : []
  const residency = (body.residency as string | undefined) ?? 'ru'
  const currency = (body.currency as string | undefined) ?? 'USD'
  const locale = (body.locale as string | undefined) ?? 'ru'

  try {
    // Step 1 — Fetch all CMS hotel data via HotelPageFetcher
    const payload = await getPayload({ config })
    const localeResult = resolveLocale(locale, payload.config)
    const validatedLocale = localeResult.locale

    const fetcher = new HotelPageFetcher()
    const cmsStatic = await fetcher.fetch(hid, validatedLocale)

    if (!cmsStatic) {
      return NextResponse.json(
        {
          success: false,
          error: { code: 'NOT_FOUND', message: `Hotel "${hid}" not found` },
        },
        { status: 404 },
      )
    }

    // Step 2 — Fetch live hotel page from ETG
    const hpResult = await hotelProvider.getHotelPage({
      id: hid,
      checkin: checkin!,
      checkout: checkout!,
      residency,
      language: validatedLocale,
      guests: [{ adults: adults!, children }],
      currency,
    })

    // Step 3 — Build affiliate URL + merge static + live data
    const partnerSlug = getAffiliateMarker()
    const urlBuilder = new AffiliateUrlBuilder(partnerSlug)
    const merger = new HotelPageMerger(urlBuilder)

    const merged = merger.merge(hpResult, cmsStatic, {
      checkin: checkin!,
      checkout: checkout!,
      guests: [{ adults: adults!, childAges: children }],
      currency,
      locale: validatedLocale,
    })

    // Step 4 — Return with cache headers
    return cachedJsonResponse(
      {
        success: true,
        meta: { hid, checkin, checkout, adults, currency, locale: validatedLocale },
        data: merged,
      },
      HP_CACHE_TTL,
    )
  } catch (error) {
    console.error('[hotels/[hid]/page] Error:', error)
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
