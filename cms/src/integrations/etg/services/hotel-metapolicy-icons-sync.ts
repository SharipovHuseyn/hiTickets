import type { Payload } from 'payload'

import { getValidLocales, resolveLocale } from '@/lib/i18n/cms-locales'
import type { CmsLocale } from '@/lib/i18n/cms-locales'

export interface SyncHotelMetapolicyIconsOptions {
  execute?: boolean
  locales?: CmsLocale[]
}

const METAPOLICY_CODES = [
  'internet',
  'meal',
  'children_meal',
  'extra_bed',
  'cot',
  'pets',
  'shuttle',
  'parking',
  'children',
  'visa',
  'deposit',
  'no_show',
  'add_fee',
  'check_in_check_out',
] as const

const METAPOLICY_LABELS: Record<
  (typeof METAPOLICY_CODES)[number],
  Record<CmsLocale, string>
> = {
  internet: { ru: 'Интернет', en: 'Internet' },
  meal: { ru: 'Питание', en: 'Meal' },
  children_meal: { ru: 'Детское питание', en: 'Children meal' },
  extra_bed: { ru: 'Дополнительная кровать', en: 'Extra bed' },
  cot: { ru: 'Детская кроватка', en: 'Cot' },
  pets: { ru: 'Размещение с животными', en: 'Pets' },
  shuttle: { ru: 'Трансфер', en: 'Shuttle' },
  parking: { ru: 'Парковка', en: 'Parking' },
  children: { ru: 'Для детей', en: 'Children' },
  visa: { ru: 'Виза', en: 'Visa' },
  deposit: { ru: 'Депозит', en: 'Deposit' },
  no_show: { ru: 'Неявка', en: 'No-show' },
  add_fee: { ru: 'Доплата', en: 'Additional fee' },
  check_in_check_out: { ru: 'Заезд / выезд', en: 'Check-in / check-out' },
}

function humanizeMetapolicyCode(code: string): string {
  return code
    .split('_')
    .map((part, index) => {
      if (index === 0) return part.charAt(0).toUpperCase() + part.slice(1)
      return part.charAt(0).toUpperCase() + part.slice(1)
    })
    .join(' ')
    .replace(/Check In Check Out/i, 'Check-in / check-out')
    .replace(/No Show/i, 'No-show')
}

function getMetapolicyLabel(code: (typeof METAPOLICY_CODES)[number], locale: CmsLocale): string {
  return METAPOLICY_LABELS[code]?.[locale] ?? humanizeMetapolicyCode(code)
}

export async function syncHotelMetapolicyIcons(
  payload: Payload,
  options: SyncHotelMetapolicyIconsOptions = {},
): Promise<void> {
  const execute = options.execute ?? true

  const validLocales = getValidLocales(payload.config)
  const localeCodes =
    options.locales?.filter((locale, index, locales) => {
      return validLocales.includes(locale) && locales.indexOf(locale) === index
    }) ?? validLocales
  const defaultLocale = resolveLocale(undefined, payload.config).locale

  if (localeCodes.length === 0) {
    payload.logger.warn('[hotel-metapolicy-icons-sync] No valid locales selected, nothing to sync')
    return
  }

  payload.logger.info(
    `[hotel-metapolicy-icons-sync] Mode: ${execute ? 'EXECUTE' : 'DRY RUN'}, locales: ${localeCodes.join(', ')}`,
  )

  let created = 0
  let updated = 0

  for (const code of METAPOLICY_CODES) {
    const localizedLabel: Partial<Record<CmsLocale, string>> = {}

    for (const locale of localeCodes) {
      localizedLabel[locale] = getMetapolicyLabel(code, locale)
    }

    const existing = await payload.find({
      collection: 'hotel-metapolicy-icons',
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
        : localizedEntries.shift() ?? [defaultLocale, getMetapolicyLabel(code, defaultLocale)]

    if (existing.totalDocs > 0) {
      if (execute) {
        await payload.update({
          collection: 'hotel-metapolicy-icons',
          id: existing.docs[0].id,
          data: { label: primaryLabel },
          locale: primaryLocale,
        })
        for (const [locale, label] of localizedEntries) {
          await payload.update({
            collection: 'hotel-metapolicy-icons',
            id: existing.docs[0].id,
            data: { label },
            locale,
          })
        }
      }
      updated++
    } else {
      if (execute) {
        const createdDoc = await payload.create({
          collection: 'hotel-metapolicy-icons',
          data: {
            code,
            label: primaryLabel,
          },
          locale: primaryLocale,
        })
        for (const [locale, label] of localizedEntries) {
          await payload.update({
            collection: 'hotel-metapolicy-icons',
            id: createdDoc.id,
            data: { label },
            locale,
          })
        }
      }
      created++
    }
  }

  payload.logger.info(
    `[hotel-metapolicy-icons-sync] Done. Total metapolicy codes: ${METAPOLICY_CODES.length}, create candidates: ${created}, update candidates: ${updated}, mode: ${execute ? 'EXECUTE' : 'DRY RUN'}`,
  )
}
