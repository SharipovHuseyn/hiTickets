// cms/src/integrations/etg/validators/search-validator.ts
//
// Validates incoming hotel search request bodies against ETG API constraints.
// No external dependencies — pure TypeScript validation.

// --- Constants ---

const ETG_LANGUAGES = new Set([
  'ar', 'bg', 'cs', 'da', 'de', 'el', 'en', 'es', 'fi', 'fr',
  'he', 'hu', 'it', 'ja', 'kk', 'ko', 'nl', 'no', 'pl', 'pt',
  'pt_PT', 'ro', 'ru', 'sq', 'sr', 'sv', 'th', 'tr', 'uk', 'vi',
  'zh_CN', 'zh_TW',
])

/** ISO date format YYYY-MM-DD */
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

/** ISO 3166-1 alpha-2 (lowercase) */
const RESIDENCY_RE = /^[a-z]{2}$/

/** ISO 4217 (3 uppercase letters) */
const CURRENCY_RE = /^[A-Z]{3}$/

// ETG limits
const MAX_ROOMS = 9
const MAX_ADULTS_PER_ROOM = 6
const MAX_CHILDREN_PER_ROOM = 4
const MAX_GUESTS_PER_ROOM = 10
const MAX_CHILD_AGE = 17
const MAX_CHECKOUT_DAYS = 30
const MAX_CHECKIN_DAYS = 730
const MAX_HOTEL_IDS = 200

// --- Types ---

/** Shape of the incoming POST body for region search */
export interface SearchRequestBody {
  /** IATA city code (e.g. "MOW") — used if regionId not provided */
  cityCode?: string
  /** ETG region ID — preferred, skips city lookup */
  regionId?: number
  checkin: string
  checkout: string
  residency?: string
  currency?: string
  language?: string
  guests: Array<{
    adults: number
    children?: number[]
  }>
}

/** Shape of the incoming POST body for search by hotel IDs */
export interface SearchByIdsRequestBody {
  hids: number[]
  checkin: string
  checkout: string
  residency?: string
  currency?: string
  language?: string
  guests: Array<{
    adults: number
    children?: number[]
  }>
}

export interface ValidationResult<T> {
  valid: true
  data: T
}

export interface ValidationError {
  valid: false
  errors: string[]
}

// --- Helpers ---

function parseDate(s: string): Date | null {
  if (!DATE_RE.test(s)) return null
  const d = new Date(s + 'T00:00:00Z')
  return isNaN(d.getTime()) ? null : d
}

function diffDays(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24))
}

// --- Guest validation (shared) ---

function validateGuests(
  guests: unknown,
  errors: string[],
): Array<{ adults: number; children: number[] }> | null {
  if (!Array.isArray(guests) || guests.length === 0) {
    errors.push('guests: required, must be a non-empty array (1 item = 1 room)')
    return null
  }
  if (guests.length > MAX_ROOMS) {
    errors.push(`guests: max ${MAX_ROOMS} rooms, got ${guests.length}`)
    return null
  }

  const result: Array<{ adults: number; children: number[] }> = []

  for (let i = 0; i < guests.length; i++) {
    const g = guests[i]
    if (!g || typeof g !== 'object') {
      errors.push(`guests[${i}]: must be an object with { adults, children? }`)
      continue
    }

    const adults = (g as Record<string, unknown>).adults
    if (typeof adults !== 'number' || !Number.isInteger(adults) || adults < 1) {
      errors.push(`guests[${i}].adults: required, must be integer >= 1`)
      continue
    }
    if (adults > MAX_ADULTS_PER_ROOM) {
      errors.push(`guests[${i}].adults: max ${MAX_ADULTS_PER_ROOM}, got ${adults}`)
      continue
    }

    const rawChildren = (g as Record<string, unknown>).children
    const children: number[] = []
    if (rawChildren !== undefined && rawChildren !== null) {
      if (!Array.isArray(rawChildren)) {
        errors.push(`guests[${i}].children: must be an array of ages`)
        continue
      }
      if (rawChildren.length > MAX_CHILDREN_PER_ROOM) {
        errors.push(
          `guests[${i}].children: max ${MAX_CHILDREN_PER_ROOM} children per room, got ${rawChildren.length}`,
        )
        continue
      }
      for (let j = 0; j < rawChildren.length; j++) {
        const age = rawChildren[j]
        if (typeof age !== 'number' || !Number.isInteger(age) || age < 0) {
          errors.push(`guests[${i}].children[${j}]: must be a non-negative integer`)
          continue
        }
        if (age > MAX_CHILD_AGE) {
          errors.push(`guests[${i}].children[${j}]: max age ${MAX_CHILD_AGE}, got ${age}`)
          continue
        }
        children.push(age)
      }
    }

    const totalGuests = adults + children.length
    if (totalGuests > MAX_GUESTS_PER_ROOM) {
      errors.push(
        `guests[${i}]: max ${MAX_GUESTS_PER_ROOM} guests per room, got ${totalGuests}`,
      )
      continue
    }

    result.push({ adults, children })
  }

  return errors.length > 0 ? null : result
}

// --- Date validation (shared) ---

function validateDates(
  checkin: unknown,
  checkout: unknown,
  errors: string[],
): { checkin: string; checkout: string } | null {
  if (typeof checkin !== 'string' || !DATE_RE.test(checkin)) {
    errors.push('checkin: required, format YYYY-MM-DD')
  }
  if (typeof checkout !== 'string' || !DATE_RE.test(checkout)) {
    errors.push('checkout: required, format YYYY-MM-DD')
  }
  if (errors.length > 0) return null

  const checkinDate = parseDate(checkin as string)!
  const checkoutDate = parseDate(checkout as string)!
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)

  if (checkinDate < today) {
    errors.push('checkin: must not be in the past')
  }
  if (diffDays(today, checkinDate) > MAX_CHECKIN_DAYS) {
    errors.push(`checkin: max ${MAX_CHECKIN_DAYS} days from today`)
  }
  if (checkoutDate <= checkinDate) {
    errors.push('checkout: must be after checkin')
  }
  if (diffDays(checkinDate, checkoutDate) > MAX_CHECKOUT_DAYS) {
    errors.push(`checkout: max ${MAX_CHECKOUT_DAYS} days from checkin`)
  }

  return errors.length > 0 ? null : { checkin: checkin as string, checkout: checkout as string }
}

// --- Optional field validation (shared) ---

function validateOptionalFields(
  body: Record<string, unknown>,
  errors: string[],
): { residency: string; currency: string; language: string } {
  let residency = 'ru' // default
  if (body.residency !== undefined && body.residency !== null) {
    if (typeof body.residency !== 'string' || !RESIDENCY_RE.test(body.residency)) {
      errors.push('residency: must be ISO 3166-1 alpha-2 lowercase (e.g. "ru", "us")')
    } else {
      residency = body.residency
    }
  }

  let currency = 'USD' // default
  if (body.currency !== undefined && body.currency !== null) {
    if (typeof body.currency !== 'string' || !CURRENCY_RE.test(body.currency)) {
      errors.push('currency: must be ISO 4217 (3 uppercase letters, e.g. "USD")')
    } else {
      currency = body.currency
    }
  }

  let language = 'ru' // default
  if (body.language !== undefined && body.language !== null) {
    if (typeof body.language !== 'string' || !ETG_LANGUAGES.has(body.language)) {
      errors.push(`language: must be one of: ${[...ETG_LANGUAGES].join(', ')}`)
    } else {
      language = body.language
    }
  }

  return { residency, currency, language }
}

// --- Public validators ---

export interface ValidatedSearchParams {
  /** IATA city code (e.g. "MOW") — present if regionId not provided */
  cityCode?: string
  /** ETG region ID — preferred, skips city lookup */
  regionId?: number
  checkin: string
  checkout: string
  residency: string
  currency: string
  language: string
  guests: Array<{ adults: number; children: number[] }>
}

/**
 * Validates POST body for `POST /api/v1/hotels/search`.
 * Accepts either `regionId` (ETG region ID, preferred) or `cityCode` (IATA code).
 */
export function validateSearchRequest(
  body: unknown,
): ValidationResult<ValidatedSearchParams> | ValidationError {
  if (!body || typeof body !== 'object') {
    return { valid: false, errors: ['Request body must be a JSON object'] }
  }

  const b = body as Record<string, unknown>
  const errors: string[] = []

  // regionId OR cityCode (one required)
  let regionId: number | undefined
  let cityCode: string | undefined

  if (typeof b.regionId === 'number' && Number.isInteger(b.regionId) && b.regionId > 0) {
    regionId = b.regionId
  } else if (typeof b.cityCode === 'string' && b.cityCode.trim().length > 0) {
    cityCode = b.cityCode.trim()
  } else {
    errors.push('Either regionId (positive integer) or cityCode (non-empty string) is required')
  }

  // Dates
  const dates = validateDates(b.checkin, b.checkout, errors)

  // Guests
  const guests = validateGuests(b.guests, errors)

  // Optional fields
  const opts = validateOptionalFields(b, errors)

  if (errors.length > 0) {
    return { valid: false, errors }
  }

  return {
    valid: true,
    data: {
      regionId,
      cityCode,
      checkin: dates!.checkin,
      checkout: dates!.checkout,
      residency: opts.residency,
      currency: opts.currency,
      language: opts.language,
      guests: guests!,
    },
  }
}

export interface ValidatedSearchByIdsParams {
  hids: number[]
  checkin: string
  checkout: string
  residency: string
  currency: string
  language: string
  guests: Array<{ adults: number; children: number[] }>
}

/**
 * Validates POST body for `POST /api/v1/hotels/search/by-ids`.
 */
export function validateSearchByIdsRequest(
  body: unknown,
): ValidationResult<ValidatedSearchByIdsParams> | ValidationError {
  if (!body || typeof body !== 'object') {
    return { valid: false, errors: ['Request body must be a JSON object'] }
  }

  const b = body as Record<string, unknown>
  const errors: string[] = []

  // hids (required)
  if (!Array.isArray(b.hids) || b.hids.length === 0) {
    errors.push('hids: required, must be a non-empty array of hotel IDs (numbers)')
  } else {
    if (b.hids.length > MAX_HOTEL_IDS) {
      errors.push(`hids: max ${MAX_HOTEL_IDS} hotel IDs per request, got ${b.hids.length}`)
    }
    for (let i = 0; i < b.hids.length; i++) {
      if (typeof b.hids[i] !== 'number' || !Number.isInteger(b.hids[i])) {
        errors.push(`hids[${i}]: must be an integer`)
        break // one error is enough
      }
    }
  }

  // Dates
  const dates = validateDates(b.checkin, b.checkout, errors)

  // Guests
  const guests = validateGuests(b.guests, errors)

  // Optional fields
  const opts = validateOptionalFields(b, errors)

  if (errors.length > 0) {
    return { valid: false, errors }
  }

  return {
    valid: true,
    data: {
      hids: b.hids as number[],
      checkin: dates!.checkin,
      checkout: dates!.checkout,
      residency: opts.residency,
      currency: opts.currency,
      language: opts.language,
      guests: guests!,
    },
  }
}
