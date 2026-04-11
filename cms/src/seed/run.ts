import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../payload.config'
import { seed, seedAirportsYandexCodes } from './index'

/**
 * Standalone скрипт для запуска seed
 *
 * Использование:
 * pnpm seed                           # Импорт всех сущностей
 * pnpm seed countries                 # Только страны
 * pnpm seed cities airports           # Города и аэропорты
 * pnpm seed --only=airlines,countries # Альтернативный синтаксис
 * pnpm seed --with-yandex-enrichment  # Включить обогащение аэропортов Yandex во время seed
 *
 * Или с переменными окружения:
 * CITIES_API_URL=https://... pnpm seed
 */

const CITIES_API_URL = process.env.CITIES_API_URL || 'https://api.travelpayouts.com/data/ru/cities.json?_gl=1*132vfpi*_ga*MjEyODQwNTgzMS4xNzYxMDQ2NDM3*_ga_1WLL0NEBEH*czE3NjQwMjIzOTQkbzYkZzEkdDE3NjQwMjMyODYkajYwJGwwJGgw'
const AIRPORTS_API_URL = process.env.AIRPORTS_API_URL || 'https://api.travelpayouts.com/data/ru/airports.json?_gl=1*p9jy3u*_ga*MjEyODQwNTgzMS4xNzYxMDQ2NDM3*_ga_1WLL0NEBEH*czE3NjQwMjIzOTQkbzYkZzEkdDE3NjQwMjMyODYkajYwJGwwJGgw'
const AIRLINES_API_URL = process.env.AIRLINES_API_URL || 'https://api.travelpayouts.com/data/ru/airlines.json?_gl=1*p9jy3u*_ga*MjEyODQwNTgzMS4xNzYxMDQ2NDM3*_ga_1WLL0NEBEH*czE3NjQwMjIzOTQkbzYkZzEkdDE3NjQwMjMyODYkajYwJGwwJGgw'
const COUNTRIES_API_URL = process.env.COUNTRIES_API_URL || 'https://restcountries.com/v3.1/all?fields=name,cca2,cca3,capital,region,subregion,population,area,flags,translations'

// Парсинг CLI аргументов
const args = process.argv.slice(2)
const entities = new Set<string>()
let isPatchYandexCodes = false
const enableYandexEnrichment = args.includes('--with-yandex-enrichment')

if (args.length === 0) {
	// Если аргументов нет, импортируем все
	entities.add('countries')
	entities.add('cities')
	entities.add('airports')
	entities.add('airlines')
} else {
	// Обрабатываем аргументы
	for (const arg of args) {
		if (arg === 'patch:yandex-codes') {
			isPatchYandexCodes = true
		} else if (arg.startsWith('--only=')) {
			const list = arg.replace('--only=', '').split(',')
			list.forEach((item) => entities.add(item.trim()))
		} else if (!arg.startsWith('-')) {
			entities.add(arg)
		}
	}
}

if (isPatchYandexCodes) {
	console.log('🎯 Режим: Обогащение аэропортов кодами Яндекс')
} else {
	console.log('🎯 Выбранные сущности для импорта:', Array.from(entities).join(', '))
}

async function run() {
	console.log('🔧 Инициализация Payload...')
	if (!enableYandexEnrichment) {
		process.env.DISABLE_AIRPORT_YANDEX_ENRICHMENT = 'true'
		console.log('🛑 Yandex-обогащение аэропортов отключено для seed (используйте --with-yandex-enrichment, чтобы включить)')
	}

	const payload = await getPayload({ config })

	try {
		if (isPatchYandexCodes) {
			// Режим обогащения Яндекс кодами
			await seedAirportsYandexCodes(payload)
		} else {
			// Обычный импорт данных
			await seed(payload, {
				countries: entities.has('countries') ? COUNTRIES_API_URL : undefined,
				cities: entities.has('cities') ? CITIES_API_URL : undefined,
				airports: entities.has('airports') ? AIRPORTS_API_URL : undefined,
				airlines: entities.has('airlines') ? AIRLINES_API_URL : undefined,
			})
		}
	} catch (error) {
		console.error('❌ Ошибка при выполнении seed:', error)
		process.exit(1)
	}

	console.log('✅ Seed завершён успешно!')
	process.exit(0)
}

run()
