import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../payload.config'
import { seed } from './index'

/**
 * Standalone скрипт для запуска seed
 *
 * Использование:
 * pnpm seed
 *
 * Или с переменными окружения:
 * CITIES_API_URL=https://... AIRPORTS_API_URL=https://... AIRLINES_API_URL=https://... pnpm seed
 */

const CITIES_API_URL = process.env.CITIES_API_URL || 'https://api.travelpayouts.com/data/ru/cities.json?_gl=1*132vfpi*_ga*MjEyODQwNTgzMS4xNzYxMDQ2NDM3*_ga_1WLL0NEBEH*czE3NjQwMjIzOTQkbzYkZzEkdDE3NjQwMjMyODYkajYwJGwwJGgw'
const AIRPORTS_API_URL = process.env.AIRPORTS_API_URL || 'https://api.travelpayouts.com/data/ru/airports.json?_gl=1*p9jy3u*_ga*MjEyODQwNTgzMS4xNzYxMDQ2NDM3*_ga_1WLL0NEBEH*czE3NjQwMjIzOTQkbzYkZzEkdDE3NjQwMjMyODYkajYwJGwwJGgw'
const AIRLINES_API_URL = process.env.AIRLINES_API_URL || 'https://api.travelpayouts.com/data/ru/airlines.json?_gl=1*p9jy3u*_ga*MjEyODQwNTgzMS4xNzYxMDQ2NDM3*_ga_1WLL0NEBEH*czE3NjQwMjIzOTQkbzYkZzEkdDE3NjQwMjMyODYkajYwJGwwJGgw'
const COUNTRIES_API_URL = process.env.COUNTRIES_API_URL || 'https://restcountries.com/v3.1/all?fields=name,cca2,cca3,capital,region,subregion,population,area,flags'

async function run() {
	console.log('🔧 Инициализация Payload...')

	const payload = await getPayload({ config })

	try {
		await seed(payload, {
			countries: COUNTRIES_API_URL || undefined,
			cities: CITIES_API_URL || undefined,
			airports: AIRPORTS_API_URL || undefined,
			airlines: AIRLINES_API_URL || undefined,
		})
	} catch (error) {
		console.error('❌ Ошибка при выполнении seed:', error)
		process.exit(1)
	}

	console.log('✅ Seed завершён успешно!')
	process.exit(0)
}

run()
