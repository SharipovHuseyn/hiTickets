/**
 * Утилита для запроса кода станции из Яндекс.Расписаний
 *
 * API документация: https://yandex.ru/dev/rasp/doc/reference/schedule-point-search.html
 */

interface YandexStationResponse {
  station: {
    type: string
    title: string
    short_title: string | null
    popular_title: string | null
    code: string // Это нам и нужно
    station_type: string
    station_type_name: string
    transport_type: string
  }
  date: string | null
  event: string
  pagination: {
    total: number
    limit: number
    offset: number
  }
}

/**
 * Получает код станции Яндекс.Расписаний по IATA коду аэропорта
 *
 * @param iataCode - IATA код аэропорта (например, "DME", "SVO")
 * @param retries - Количество повторных попыток при таймауте
 * @returns Код станции Яндекс или null если не найден
 */
export async function fetchYandexStationCode(
  iataCode: string,
  retries = 2,
): Promise<string | null> {
  const apiKey = process.env.YANDEX_RASP_API_KEY

  if (!apiKey) {
    console.warn('⚠️ YANDEX_RASP_API_KEY не установлен в переменных окружения')
    return null
  }

  const url = new URL('https://api.rasp.yandex.net/v3.0/schedule/')
  url.searchParams.set('apikey', apiKey)
  url.searchParams.set('station', iataCode.toUpperCase())
  url.searchParams.set('system', 'iata')
  url.searchParams.set('format', 'json')

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      // Детальное логирование запроса
      if (attempt === 0) {
        console.log(`🔍 Запрос кода Яндекс для аэропорта ${iataCode}...`)
        console.log(
          `📡 URL: ${url.toString().replace(apiKey, `${apiKey.substring(0, 8)}...${apiKey.substring(apiKey.length - 4)}`)}`,
        )
        console.log(`🔑 API Key: ${apiKey.substring(0, 8)}...${apiKey.substring(apiKey.length - 4)}`)
      } else {
        console.log(`🔄 Повторная попытка ${attempt}/${retries} для ${iataCode}...`)
      }

      // Fetch с таймаутом 10 секунд
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 10000)

      const response = await fetch(url.toString(), {
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        const errorText = await response.text()
        console.error(`❌ Ошибка запроса к Яндекс API:`)
        console.error(`   Status: ${response.status} ${response.statusText}`)
        console.error(`   Response: ${errorText}`)
        return null
      }

      const data: YandexStationResponse = await response.json()

      if (data.station?.code) {
        console.log(`✅ Получен код Яндекс для ${iataCode}: ${data.station.code}`)
        return data.station.code
      }

      console.warn(`⚠️ Код станции не найден в ответе Яндекс для ${iataCode}`)
      return null
    } catch (error) {
      const isTimeout = error instanceof Error && (error.name === 'AbortError' || error.message.includes('ETIMEDOUT'))
      
      if (isTimeout && attempt < retries) {
        const delay = Math.pow(2, attempt) * 1000 // Экспоненциальная задержка: 1s, 2s, 4s
        console.warn(`⏱️  Таймаут запроса к Яндекс API для ${iataCode}, повтор через ${delay}ms...`)
        await new Promise((resolve) => setTimeout(resolve, delay))
        continue
      }

      console.error(`❌ Ошибка при запросе к Яндекс API для ${iataCode}:`, error)
      return null
    }
  }

  return null
}
