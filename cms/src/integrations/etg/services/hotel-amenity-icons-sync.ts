import type { Payload } from 'payload'

import { getValidLocales, resolveLocale } from '@/lib/i18n/cms-locales'
import type { CmsLocale } from '@/lib/i18n/cms-locales'

interface EtgHotelAmenityGroupDoc {
  amenityGroups?: Array<{
    amenities?: unknown
    non_free_amenities?: unknown
  }> | null
}

export interface SyncHotelAmenityIconsOptions {
  execute?: boolean
  locales?: CmsLocale[]
}

function isTruthyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function humanizeAmenityCode(code: string): string {
  return code
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/(^|\s)\S/g, (char) => char.toUpperCase())
}

function extractAmenityCodes(value: unknown): string[] {
  if (!Array.isArray(value)) return []

  return value
    .filter(isTruthyString)
    .map((code) => code.trim())
    .filter((code, index, codes) => codes.indexOf(code) === index)
}

async function collectHotelAmenityCodes(payload: Payload): Promise<string[]> {
  const codes = new Set<string>()
  let page = 1

  while (true) {
    const result = await payload.find({
      collection: 'etg-hotels',
      depth: 0,
      limit: 500,
      page,
      pagination: true,
      locale: 'all',
    })

    for (const doc of result.docs as EtgHotelAmenityGroupDoc[]) {
      for (const group of doc.amenityGroups ?? []) {
        for (const code of extractAmenityCodes(group.amenities)) {
          codes.add(code)
        }

        for (const code of extractAmenityCodes(group.non_free_amenities)) {
          codes.add(code)
        }
      }
    }

    if (page >= result.totalPages) break
    page += 1
  }

  return Array.from(codes).sort((left, right) => left.localeCompare(right))
}

export async function syncHotelAmenityIcons(
  payload: Payload,
  options: SyncHotelAmenityIconsOptions = {},
): Promise<void> {
  const execute = options.execute ?? true
  const validLocales = getValidLocales(payload.config)
  const localeCodes =
    options.locales?.filter((locale, index, locales) => {
      return validLocales.includes(locale) && locales.indexOf(locale) === index
    }) ?? validLocales
  const defaultLocale = resolveLocale(undefined, payload.config).locale

  if (localeCodes.length === 0) {
    payload.logger.warn('[hotel-amenity-icons-sync] No valid locales selected, nothing to sync')
    return
  }

  const amenityCodes = await collectHotelAmenityCodes(payload)

  if (amenityCodes.length === 0) {
    payload.logger.warn('[hotel-amenity-icons-sync] No hotel amenity codes found in etg-hotels')
    return
  }

  payload.logger.info(
    `[hotel-amenity-icons-sync] Mode: ${execute ? 'EXECUTE' : 'DRY RUN'}, locales: ${localeCodes.join(', ')}`,
  )

  let created = 0
  let updated = 0

  for (const code of amenityCodes) {
    const fallbackLabel = humanizeAmenityCode(code)
    const localizedLabel: Partial<Record<CmsLocale, string>> = {}

    for (const locale of localeCodes) {
      localizedLabel[locale] = fallbackLabel
    }

    const existing = await payload.find({
      collection: 'hotel-amenity-icons',
      where: { code: { equals: code } },
      limit: 1,
      depth: 0,
      locale: 'all',
    })

    const localizedEntries = Object.entries(localizedLabel) as Array<[CmsLocale, string]>
    const defaultLocaleIndex = localizedEntries.findIndex(([locale]) => locale === defaultLocale)
    const [primaryLocale, primaryLabel] =
      defaultLocaleIndex >= 0
        ? localizedEntries.splice(defaultLocaleIndex, 1)[0]
        : localizedEntries.shift() ?? [defaultLocale, fallbackLabel]

    if (existing.totalDocs > 0) {
      if (execute) {
        await payload.update({
          collection: 'hotel-amenity-icons',
          id: existing.docs[0].id,
          data: { label: primaryLabel },
          locale: primaryLocale,
        })

        for (const [locale, label] of localizedEntries) {
          await payload.update({
            collection: 'hotel-amenity-icons',
            id: existing.docs[0].id,
            data: { label },
            locale,
          })
        }
      }

      updated += 1
      continue
    }

    if (execute) {
      const createdDoc = await payload.create({
        collection: 'hotel-amenity-icons',
        data: {
          code,
          label: primaryLabel,
        },
        locale: primaryLocale,
      })

      for (const [locale, label] of localizedEntries) {
        await payload.update({
          collection: 'hotel-amenity-icons',
          id: createdDoc.id,
          data: { label },
          locale,
        })
      }
    }

    created += 1
  }

  payload.logger.info(
    `[hotel-amenity-icons-sync] Done. Total hotel amenity codes: ${amenityCodes.length}, create candidates: ${created}, update candidates: ${updated}, mode: ${execute ? 'EXECUTE' : 'DRY RUN'}`,
  )
}
