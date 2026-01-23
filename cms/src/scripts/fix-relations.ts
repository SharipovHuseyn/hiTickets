import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../payload.config'

/**
 * Исправление связей между Airport - City - Country
 * 
 * Назначение:
 * - Проверяет Cities: создает связь country по countryCode где отсутствует
 * - Проверяет Airports: создает связь city по cityCode где отсутствует
 * - Проверяет Airports: создает связь country по countryCode где отсутствует
 * 
 * Использование:
 * cd cms && pnpm tsx src/scripts/fix-relations.ts
 */
async function fixRelations() {
	console.log('🔗 Запуск исправления связей Airport - City - Country...\n')

	const payload = await getPayload({ config })

	let totalUpdated = 0

	// ========== 1. CITIES → COUNTRY ==========
	console.log('📍 Проверка Cities → Country связей...\n')

	const citiesWithoutCountry = await payload.find({
		collection: 'cities',
		limit: 10000,
		where: {
			and: [
				{ countryCode: { exists: true } },
				{ country: { exists: false } },
			],
		},
	})

	console.log(`  Найдено ${citiesWithoutCountry.docs.length} городов без связи country\n`)

	let citiesUpdated = 0
	let citiesSkipped = 0

	for (const city of citiesWithoutCountry.docs) {
		if (!city.countryCode) {
			citiesSkipped++
			continue
		}

		const countryResult = await payload.find({
			collection: 'countries',
			where: {
				isoCode: { equals: city.countryCode },
			},
			limit: 1,
		})

		if (countryResult.docs.length > 0) {
			await payload.update({
				collection: 'cities',
				id: city.id,
				data: {
					country: countryResult.docs[0].id,
				},
			})
			console.log(`  ✅ City ${city.iataCode} (${city.name}): linked to ${countryResult.docs[0].name} (${city.countryCode})`)
			citiesUpdated++
		} else {
			console.log(`  ⚠️  City ${city.iataCode}: country ${city.countryCode} not found in DB`)
			citiesSkipped++
		}
	}

	totalUpdated += citiesUpdated

	console.log(`\n  📊 Cities: ${citiesUpdated} updated, ${citiesSkipped} skipped\n`)

	// ========== 2. AIRPORTS → CITY ==========
	console.log('✈️  Проверка Airports → City связей...\n')

	const airportsWithoutCity = await payload.find({
		collection: 'airports',
		limit: 10000,
		where: {
			and: [
				{ cityCode: { exists: true } },
				{ city: { exists: false } },
			],
		},
	})

	console.log(`  Найдено ${airportsWithoutCity.docs.length} аэропортов без связи city\n`)

	let airportsCityUpdated = 0
	let airportsCitySkipped = 0

	for (const airport of airportsWithoutCity.docs) {
		if (!airport.cityCode) {
			airportsCitySkipped++
			continue
		}

		const cityResult = await payload.find({
			collection: 'cities',
			where: {
				iataCode: { equals: airport.cityCode },
			},
			limit: 1,
		})

		if (cityResult.docs.length > 0) {
			await payload.update({
				collection: 'airports',
				id: airport.id,
				data: {
					city: cityResult.docs[0].id,
				},
			})
			console.log(`  ✅ Airport ${airport.iataCode} (${airport.name}): linked to city ${cityResult.docs[0].name} (${airport.cityCode})`)
			airportsCityUpdated++
		} else {
			console.log(`  ⚠️  Airport ${airport.iataCode}: city ${airport.cityCode} not found in DB`)
			airportsCitySkipped++
		}
	}

	totalUpdated += airportsCityUpdated

	console.log(`\n  📊 Airports → City: ${airportsCityUpdated} updated, ${airportsCitySkipped} skipped\n`)

	// ========== 3. AIRPORTS → COUNTRY ==========
	console.log('🌍 Проверка Airports → Country связей...\n')

	const airportsWithoutCountry = await payload.find({
		collection: 'airports',
		limit: 10000,
		where: {
			and: [
				{ countryCode: { exists: true } },
				{ country: { exists: false } },
			],
		},
	})

	console.log(`  Найдено ${airportsWithoutCountry.docs.length} аэропортов без связи country\n`)

	let airportsCountryUpdated = 0
	let airportsCountrySkipped = 0

	for (const airport of airportsWithoutCountry.docs) {
		if (!airport.countryCode) {
			airportsCountrySkipped++
			continue
		}

		const countryResult = await payload.find({
			collection: 'countries',
			where: {
				isoCode: { equals: airport.countryCode },
			},
			limit: 1,
		})

		if (countryResult.docs.length > 0) {
			await payload.update({
				collection: 'airports',
				id: airport.id,
				data: {
					country: countryResult.docs[0].id,
				},
			})
			console.log(`  ✅ Airport ${airport.iataCode} (${airport.name}): linked to ${countryResult.docs[0].name} (${airport.countryCode})`)
			airportsCountryUpdated++
		} else {
			console.log(`  ⚠️  Airport ${airport.iataCode}: country ${airport.countryCode} not found in DB`)
			airportsCountrySkipped++
		}
	}

	totalUpdated += airportsCountryUpdated

	console.log(`\n  📊 Airports → Country: ${airportsCountryUpdated} updated, ${airportsCountrySkipped} skipped\n`)

	// ========== ИТОГО ==========
	console.log('━'.repeat(60))
	console.log('📊 ИТОГОВЫЕ РЕЗУЛЬТАТЫ:')
	console.log('━'.repeat(60))
	console.log(`  Cities → Country:       ${citiesUpdated} связей создано`)
	console.log(`  Airports → City:        ${airportsCityUpdated} связей создано`)
	console.log(`  Airports → Country:     ${airportsCountryUpdated} связей создано`)
	console.log('━'.repeat(60))
	console.log(`  ✅ ВСЕГО СОЗДАНО:       ${totalUpdated} связей`)
	console.log('━'.repeat(60))
	console.log('\n✨ Исправление связей завершено!')

	process.exit(0)
}

fixRelations().catch((error) => {
	console.error('❌ Ошибка исправления связей:', error)
	process.exit(1)
})
