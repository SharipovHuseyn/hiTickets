import type { Payload } from 'payload'

import { getValidLocales, resolveLocale } from '@/lib/i18n/cms-locales'
import type { CmsLocale } from '@/lib/i18n/cms-locales'
import { getEtgConfig } from '../config'

interface EtgLocalizedValue {
  [locale: string]: string | null
}

interface EtgStaticPolicy {
  id?: string
  name?: string
  locale?: EtgLocalizedValue
}

interface EtgHotelStaticData {
  policies?: EtgStaticPolicy[]
}

interface EtgHotelStaticResponse {
  data?: EtgHotelStaticData
}

function isTruthyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function extractLocalizedString(value: unknown, preferredLocale: string): string | null {
  if (isTruthyString(value)) return value.trim()

  if (Array.isArray(value)) {
    for (const item of value) {
      const parsed = extractLocalizedString(item, preferredLocale)
      if (parsed) return parsed
    }
    return null
  }

  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>

    const directCandidates = [
      record[preferredLocale],
      record.name,
      record.value,
    ]

    for (const candidate of directCandidates) {
      const parsed = extractLocalizedString(candidate, preferredLocale)
      if (parsed) return parsed
    }

    for (const candidate of Object.values(record)) {
      const parsed = extractLocalizedString(candidate, preferredLocale)
      if (parsed) return parsed
    }
  }

  return null
}

export async function syncHotelMetapolicyIcons(payload: Payload): Promise<void> {
  const etgConfig = getEtgConfig()
  const authHeader = `Basic ${Buffer.from(`${etgConfig.keyId}:${etgConfig.apiKey}`).toString('base64')}`
  const endpoint = `${etgConfig.baseUrl}/api/b2b/v3/hotel/static/`

  payload.logger.info('[hotel-metapolicy-icons-sync] Fetching policies from ETG /hotel/static ...')

  const response = await fetch(endpoint, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: authHeader,
    },
  })

  let data: EtgHotelStaticResponse | null = null
  const text = await response.text()
  try {
    data = JSON.parse(text) as EtgHotelStaticResponse
  } catch {
    data = null
  }

  if (!response.ok || !data) {
    throw new Error(`ETG hotel/static failed: ${response.status} ${response.statusText}`)
  }

  const policies = data.data?.policies ?? []
  if (policies.length === 0) {
    payload.logger.warn('[hotel-metapolicy-icons-sync] ETG returned no policies')
    return
  }

  const localeCodes = getValidLocales(payload.config)
  const defaultLocale = resolveLocale(undefined, payload.config).locale

  let created = 0
  let updated = 0

  for (const policy of policies) {
    const code = policy.id?.trim()
    if (!code) continue

    const localizedLabel: Partial<Record<CmsLocale, string>> = {}
    const etgLocaleMap = policy.locale ?? {}

    for (const locale of localeCodes) {
      const fromEtg = etgLocaleMap[locale]
      const parsed = extractLocalizedString(fromEtg, locale)
      if (parsed) {
        localizedLabel[locale] = parsed
      }
    }

    if (!localizedLabel[defaultLocale]) {
      const fromDefaultLocale = extractLocalizedString(etgLocaleMap[defaultLocale], defaultLocale)

      let fromAnyLocale: string | null = null
      if (!fromDefaultLocale) {
        for (const locale of localeCodes) {
          const parsed = extractLocalizedString(etgLocaleMap[locale], locale)
          if (parsed) {
            fromAnyLocale = parsed
            break
          }
        }
      }

      if (!fromAnyLocale) {
        for (const value of Object.values(etgLocaleMap)) {
          const parsed = extractLocalizedString(value, defaultLocale)
          if (parsed) {
            fromAnyLocale = parsed
            break
          }
        }
      }

      localizedLabel[defaultLocale] = fromDefaultLocale || fromAnyLocale || policy.name?.trim() || code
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
        : localizedEntries.shift() ?? [defaultLocale, policy.name?.trim() || code]

    if (existing.totalDocs > 0) {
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
      updated++
    } else {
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
      created++
    }
  }

  payload.logger.info(
    `[hotel-metapolicy-icons-sync] Done. Total ETG policies: ${policies.length}, created: ${created}, updated: ${updated}`,
  )
}
