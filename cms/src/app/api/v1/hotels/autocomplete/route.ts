// cms/src/app/api/v1/hotels/autocomplete/route.ts

import { NextRequest, NextResponse } from 'next/server'
import { hotelProvider } from '@/integrations/etg'

export const dynamic = 'force-dynamic'

/**
 * POST /api/v1/hotels/autocomplete
 *
 * Body (JSON):
 *   - query:    string (required, min 2 chars)
 *   - language: string (optional, ETG language code, default "ru")
 *
 * Response:
 *   {
 *     success: true,
 *     data: {
 *       hotels: Array<{ id, hid, name, region_id }>,
 *       regions: Array<{ id, name, type, country_code }>
 *     }
 *   }
 *
 * Cache: s-maxage=300 (5 min) — results don't change often
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  console.log('[hotels/autocomplete] received request')

  let body: unknown
  try {
    body = await request.json()
  } catch {
    console.warn('[hotels/autocomplete] invalid JSON body')
    return NextResponse.json(
      { success: false, error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON' } },
      { status: 400 },
    )
  }

  const { query, language } = (body ?? {}) as Record<string, unknown>

  if (typeof query !== 'string' || query.trim().length < 2) {
    console.warn('[hotels/autocomplete] query too short or missing:', query)
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: 'query must be a string with at least 2 characters' } },
      { status: 400 },
    )
  }

  const lang = typeof language === 'string' ? language : 'ru'
  console.log(`[hotels/autocomplete] query="${query.trim()}", language="${lang}"`)

  try {
    const result = await hotelProvider.multicomplete({ query: query.trim(), language: lang })

    console.log(
      `[hotels/autocomplete] success — hotels=${result.hotels?.length ?? 0}, regions=${result.regions?.length ?? 0}`,
    )

    return NextResponse.json(
      { success: true, data: result },
      {
        status: 200,
        headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' },
      },
    )
  } catch (error) {
    console.error('[hotels/autocomplete] ETG error:', error)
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
