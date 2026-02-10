import type { Payload } from 'payload'
import { fetchYandexStationCode } from '../collections/Airports/utils/fetchYandexCode'

interface CityApiData {
  name_translations: { en: string }
  cases?: {
    da?: string
    pr?: string
    ro?: string
    su?: string
    tv?: string
    vi?: string
  }
  country_code: string
  code: string
  time_zone: string
  name: string | null
  coordinates: { lat: number; lon: number }
  has_flightable_airport: boolean
}

interface AirportApiData {
  name_translations: { en: string }
  city_code: string
  country_code: string
  time_zone: string
  code: string
  iata_type: string // API может возвращать разные типы: airport, railway, heliport, bus_station и др.
  name: string | null
  coordinates: { lat: number; lon: number }
  flightable: boolean
}

interface AirlineApiData {
  name_translations: { en: string }
  code: string
  name: string | null
  is_lowcost: boolean
}

interface CountryApiData {
  name: {
    common: string
    official: string
    nativeName?: Record<string, { official: string; common: string }>
  }
  cca2: string
  cca3: string // ISO 3166-1 alpha-3 трёхбуквенный код страны (например: RUS, USA, GBR)
  capital?: string[]
  region: string
  subregion: string
  population: number
  area: number
  flags: {
    svg: string
    png: string
  }
  translations?: Record<string, { official: string; common: string }>
}

/**
 * Таблица транслитерации кириллицы в латиницу
 */
const cyrillicToLatinMap: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'yo',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'kh',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'shch',
  ъ: '',
  ы: 'y',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
  А: 'A',
  Б: 'B',
  В: 'V',
  Г: 'G',
  Д: 'D',
  Е: 'E',
  Ё: 'Yo',
  Ж: 'Zh',
  З: 'Z',
  И: 'I',
  Й: 'Y',
  К: 'K',
  Л: 'L',
  М: 'M',
  Н: 'N',
  О: 'O',
  П: 'P',
  Р: 'R',
  С: 'S',
  Т: 'T',
  У: 'U',
  Ф: 'F',
  Х: 'Kh',
  Ц: 'Ts',
  Ч: 'Ch',
  Ш: 'Sh',
  Щ: 'Shch',
  Ъ: '',
  Ы: 'Y',
  Ь: '',
  Э: 'E',
  Ю: 'Yu',
  Я: 'Ya',
}

/**
 * Транслитерирует кириллицу в латиницу
 */
function transliterate(str: string): string {
  return str
    .split('')
    .map((char) => cyrillicToLatinMap[char] ?? char)
    .join('')
}

/**
 * Генерирует slug из строки с поддержкой кириллицы
 */
function generateSlug(str: string): string {
  const transliterated = transliterate(str)
  const slug = transliterated
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')

  // Если slug пустой после обработки, генерируем fallback
  if (!slug) {
    return `item-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`
  }

  return slug
}

/**
 * Проверяет, содержит ли строка кириллицу
 */
function hasCyrillic(str: string): boolean {
  return /[а-яА-ЯёЁ]/.test(str)
}

/**
 * Генерирует уникальный slug для кода с учётом коллизий кириллица/латиница
 * Для кириллических кодов добавляет суффикс "-ru"
 */
function generateCodeSlug(code: string): string {
  const baseSlug = generateSlug(code.toLowerCase())

  // Если код содержит кириллицу, добавляем суффикс для уникальности
  if (hasCyrillic(code)) {
    return `${baseSlug}-ru`
  }

  return baseSlug
}

/**
 * Импортирует города из JSON API
 */
async function seedCities(payload: Payload, apiUrl: string): Promise<void> {
  console.log('🏙️ Начинаю импорт городов...')

  const response = await fetch(apiUrl)
  const cities: CityApiData[] = await response.json()

  console.log(`📊 Получено ${cities.length} городов`)

  let created = 0
  let skipped = 0
  let errors = 0

  for (const city of cities) {
    try {
      // Проверяем, существует ли город с таким IATA кодом
      const existing = await payload.find({
        collection: 'cities',
        where: { iataCode: { equals: city.code } },
        limit: 1,
      })

      if (existing.docs.length > 0) {
        skipped++
        continue
      }

      const nameRu = city.name || city.name_translations.en
      const nameEn = city.name_translations.en

      await payload.create({
        collection: 'cities',
        data: {
          name: nameRu,
          slug: generateCodeSlug(city.code),
          iataCode: city.code,
          countryCode: city.country_code,
          timeZone: city.time_zone,
          coordinates: {
            lat: city.coordinates.lat,
            lon: city.coordinates.lon,
          },
          hasFlightableAirport: city.has_flightable_airport,
          cases: city.cases
            ? {
                da: city.cases.da,
                pr: city.cases.pr,
                ro: city.cases.ro,
                su: city.cases.su,
                tv: city.cases.tv,
                vi: city.cases.vi,
              }
            : undefined,
        },
        locale: 'ru',
      })

      // Обновляем английское название
      const createdCity = await payload.find({
        collection: 'cities',
        where: { iataCode: { equals: city.code } },
        limit: 1,
      })

      if (createdCity.docs.length > 0) {
        await payload.update({
          collection: 'cities',
          id: createdCity.docs[0].id,
          data: {
            name: nameEn,
          },
          locale: 'en',
        })
      }

      created++

      if (created % 100 === 0) {
        console.log(`✅ Создано ${created} городов...`)
      }
    } catch (error) {
      errors++
      console.error(`❌ Ошибка при создании города ${city.code}:`, error)
    }
  }

  console.log(
    `🏙️ Импорт городов завершён: создано ${created}, пропущено ${skipped}, ошибок ${errors}`,
  )
}

/**
 * Импортирует аэропорты из JSON API
 */
async function seedAirports(payload: Payload, apiUrl: string): Promise<void> {
  console.log('✈️ Начинаю импорт аэропортов...')

  const response = await fetch(apiUrl)
  const airports: AirportApiData[] = await response.json()

  console.log(`📊 Получено ${airports.length} аэропортов`)

  let created = 0
  let skipped = 0
  let errors = 0

  for (const airport of airports) {
    try {
      // Проверяем, существует ли аэропорт с таким IATA кодом
      const existing = await payload.find({
        collection: 'airports',
        where: { iataCode: { equals: airport.code } },
        limit: 1,
      })

      if (existing.docs.length > 0) {
        skipped++
        continue
      }

      // Пропускаем не-аэропорты (railway, heliport, bus_station и т.д.)
      if (airport.iata_type !== 'airport') {
        skipped++
        continue
      }

      const nameRu = airport.name || airport.name_translations.en
      const nameEn = airport.name_translations.en

      await payload.create({
        collection: 'airports',
        data: {
          name: nameRu,
          slug: generateCodeSlug(airport.code),
          iataCode: airport.code,
          cityCode: airport.city_code,
          countryCode: airport.country_code,
          timeZone: airport.time_zone,
          coordinates: {
            lat: airport.coordinates.lat,
            lon: airport.coordinates.lon,
          },
          flightable: airport.flightable,
        },
        locale: 'ru',
      })

      // Обновляем английское название
      const createdAirport = await payload.find({
        collection: 'airports',
        where: { iataCode: { equals: airport.code } },
        limit: 1,
      })

      if (createdAirport.docs.length > 0) {
        await payload.update({
          collection: 'airports',
          id: createdAirport.docs[0].id,
          data: {
            name: nameEn,
          },
          locale: 'en',
        })
      }

      created++

      if (created % 100 === 0) {
        console.log(`✅ Создано ${created} аэропортов...`)
      }
    } catch (error) {
      errors++
      console.error(`❌ Ошибка при создании аэропорта ${airport.code}:`, error)
    }
  }

  console.log(
    `✈️ Импорт аэропортов завершён: создано ${created}, пропущено ${skipped}, ошибок ${errors}`,
  )
}

/**
 * Импортирует авиакомпании из JSON API
 */
async function seedAirlines(payload: Payload, apiUrl: string): Promise<void> {
  console.log('🛫 Начинаю импорт авиакомпаний...')

  const response = await fetch(apiUrl)
  const airlines: AirlineApiData[] = await response.json()

  console.log(`📊 Получено ${airlines.length} авиакомпаний`)

  let created = 0
  let skipped = 0
  let errors = 0

  for (const airline of airlines) {
    try {
      // Проверяем, существует ли авиакомпания с таким IATA кодом
      const existing = await payload.find({
        collection: 'airlines',
        where: { iataCode: { equals: airline.code } },
        limit: 1,
      })

      if (existing.docs.length > 0) {
        skipped++
        continue
      }

      const nameRu = airline.name || airline.name_translations.en
      const nameEn = airline.name_translations.en

      // icaoCode теперь необязательный, но типы ещё не обновлены (запустите pnpm generate:types)
      await payload.create({
        collection: 'airlines',
        data: {
          name: nameRu,
          slug: generateCodeSlug(airline.code),
          iataCode: airline.code,
          isLowcost: airline.is_lowcost,
        },
        locale: 'ru',
      })

      // Обновляем английское название
      const createdAirline = await payload.find({
        collection: 'airlines',
        where: { iataCode: { equals: airline.code } },
        limit: 1,
      })

      if (createdAirline.docs.length > 0) {
        await payload.update({
          collection: 'airlines',
          id: createdAirline.docs[0].id,
          data: {
            name: nameEn,
          },
          locale: 'en',
        })
      }

      created++

      if (created % 100 === 0) {
        console.log(`✅ Создано ${created} авиакомпаний...`)
      }
    } catch (error) {
      errors++
      console.error(`❌ Ошибка при создании авиакомпании ${airline.code}:`, error)
    }
  }

  console.log(
    `🛫 Импорт авиакомпаний завершён: создано ${created}, пропущено ${skipped}, ошибок ${errors}`,
  )
}

/**
 * Импортирует страны из REST Countries API
 *
 * API: https://restcountries.com/v3.1/all
 * Документация полей: https://gitlab.com/restcountries/restcountries/-/blob/master/FIELDS.md
 *
 * Обновляет ВСЕ существующие страны и добавляет новые
 * Работает с RU локалью (извлекает русские названия из поля translations.rus)
 */
async function seedCountries(payload: Payload, apiUrl: string): Promise<void> {
  console.log('🌍 Начинаю импорт/обновление стран...')

  const response = await fetch(apiUrl)
  const countries: CountryApiData[] = await response.json()

  console.log(`📊 Получено ${countries.length} стран`)

  let created = 0
  let updated = 0
  let errors = 0

  for (const country of countries) {
    try {
      // Проверяем, существует ли страна с таким ISO кодом
      const existing = await payload.find({
        collection: 'countries',
        where: { isoCode: { equals: country.cca2 } },
        limit: 1,
      })

      const capitalCities = country.capital || []

      // Получаем русское краткое название из translations (при использовании /all)
      // При этом API возвращает структуру: "translations": { "rus": { "official": "...", "common": "..." } }
      // Используем common (краткое название: "Италия"), а не official ("Итальянская Республика")
      const ruCommon =
        country.translations?.rus?.common ||
        country.name.nativeName?.rus?.common ||
        country.name.common

      // Отладка для первой страны
      if (created + updated === 0) {
        console.log(`\n🔍 Отладка первой страны (${country.cca2}):`)
        console.log(`   name.common: ${country.name.common}`)
        console.log(`   name.nativeName?.rus?.common: ${country.name.nativeName?.rus?.common}`)
        console.log(`   translations?.rus?.common: ${country.translations?.rus?.common}`)
        console.log(`   ✓ Выбранное название: ${ruCommon}\n`)
      }

      // Данные для создания/обновления (RU локаль, так как API возвращает русский перевод)
      const countryData = {
        name: ruCommon,
        slug: country.cca3.toLowerCase(), // Используем CCA3 код как slug (например: rus, usa, gbr)
        isoCode: country.cca2,
        geography: {
          capital: null, // Очищаем некорректные данные, capital устанавливается отдельно через Cities hooks
          region: country.region,
          subregion: country.subregion,
          area: country.area,
          population: country.population,
        },
        // Флаги из REST Countries API не используются (media группы нет в схеме)
        // В будущем можно загрузить в about.image или meta.image
      }

      if (existing.docs.length > 0) {
        // ОБНОВЛЯЕМ существующую страну
        await payload.update({
          collection: 'countries',
          id: existing.docs[0].id,
          data: countryData,
          locale: 'ru',
        })

        updated++
        console.log(`🔄 Обновлена страна: ${country.cca2} - ${ruCommon}`)
      } else {
        // СОЗДАЁМ новую страну
        await payload.create({
          collection: 'countries',
          data: countryData,
          locale: 'ru',
        })

        created++
        console.log(`✨ Создана страна: ${country.cca2} - ${ruCommon}`)
      }

      if ((created + updated) % 50 === 0) {
        console.log(`✅ Обработано ${created + updated} стран...`)
      }
    } catch (error) {
      errors++
      console.error(
        `❌ Ошибка при обработке страны ${country.name.common} (${country.cca2}):`,
        error,
      )
    }
  }

  console.log(
    `🌍 Импорт стран завершён: создано ${created}, обновлено ${updated}, ошибок ${errors}`,
  )
}

/**
 * Обогащает существующие аэропорты кодами Яндекс.Расписаний
 */
async function seedAirportsYandexCodes(payload: Payload): Promise<void> {
  console.log('🔍 Начинаю обогащение аэропортов кодами Яндекс...')

  let processed = 0
  let updated = 0
  let skipped = 0
  let errors = 0

  try {
    // Получаем все аэропорты без yandexCode
    const { docs: airports } = await payload.find({
      collection: 'airports',
      limit: 10000,
      where: {
        and: [
          {
            yandexCode: {
              exists: false,
            },
          },
          {
            iataCode: {
              exists: true,
            },
          },
        ],
      },
    })

    console.log(`📊 Найдено аэропортов без Яндекс кода: ${airports.length}`)

    for (const airport of airports) {
      processed++
      try {
        if (!airport.iataCode) {
          skipped++
          continue
        }

        const airportName =
          typeof airport.name === 'object' && airport.name
            ? (airport.name as { ru?: string; en?: string }).ru ||
              (airport.name as { ru?: string; en?: string }).en
            : String(airport.name)

        console.log(
          `\n[${processed}/${airports.length}] Обрабатываю аэропорт ${airportName} (${airport.iataCode})...`,
        )

        const yandexCode = await fetchYandexStationCode(airport.iataCode)

        if (yandexCode) {
          await payload.update({
            collection: 'airports',
            id: airport.id,
            data: {
              yandexCode,
            },
          })
          updated++
          console.log(`✅ Обновлён: ${airport.iataCode} → ${yandexCode}`)
        } else {
          skipped++
          console.log(`⚠️  Код не найден для ${airport.iataCode}`)
        }

        // Задержка между запросами для избежания rate limiting
        await new Promise((resolve) => setTimeout(resolve, 500))
      } catch (error) {
        errors++
        console.error(`❌ Ошибка при обработке аэропорта ${airport.iataCode}:`, error)
      }
    }
  } catch (error) {
    console.error('❌ Ошибка при получении аэропортов:', error)
    throw error
  }

  console.log(
    `\n✈️  Обогащение аэропортов завершено: обработано ${processed}, обновлено ${updated}, пропущено ${skipped}, ошибок ${errors}`,
  )
}

/**
 * Главная функция seed
 */
export async function seed(
  payload: Payload,
  urls: {
    cities?: string
    airports?: string
    airlines?: string
    countries?: string
  },
): Promise<void> {
  console.log('🚀 Начинаю импорт данных...')

  if (urls.countries) {
    await seedCountries(payload, urls.countries)
  }

  if (urls.cities) {
    await seedCities(payload, urls.cities)
  }

  if (urls.airports) {
    await seedAirports(payload, urls.airports)
  }

  if (urls.airlines) {
    await seedAirlines(payload, urls.airlines)
  }

  console.log('✅ Импорт данных завершён!')
}

export { seedCities, seedAirports, seedAirlines, seedCountries, seedAirportsYandexCodes }
