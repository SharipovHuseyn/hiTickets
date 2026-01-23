import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../payload.config'

/**
 * Миграция существующих аэропортов — автоматическая привязка city и country
 * 
 * Назначение:
 * - Находит все аэропорты без связей city/country
 * - Автоматически привязывает их по cityCode и countryCode
 * 
 * Использование:
 * cd cms && pnpm migrate:airport-relations
 */
async function migrateAirportRelations() {
	console.log('🚀 Запуск миграции связей аэропортов...\n')

	const payload = await getPayload({ config })

	// Ищем аэропорты без связей
	const airports = await payload.find({
		collection: 'airports',
		limit: 10000,
		where: {
			or: [{ city: { exists: false } }, { country: { exists: false } }],
		},
	})

	console.log(`📋 Найдено ${airports.docs.length} аэропортов для миграции\n`)

	let updated = 0
	let skipped = 0

	for (const airport of airports.docs) {
		const updateData: Record<string, string> = {}

		// Привязываем city по cityCode
		if (airport.cityCode && !airport.city) {
			const cityResult = await payload.find({
				collection: 'cities',
				where: {
					iataCode: { equals: airport.cityCode },
				},
				limit: 1,
			})

			if (cityResult.docs.length > 0) {
				updateData.city = cityResult.docs[0].id
				console.log(`  ✅ ${airport.iataCode}: город ${airport.cityCode} → ${cityResult.docs[0].name}`)
			} else {
				console.log(`  ⚠️  ${airport.iataCode}: город ${airport.cityCode} не найден`)
			}
		}

		// Привязываем country по countryCode
		if (airport.countryCode && !airport.country) {
			const countryResult = await payload.find({
				collection: 'countries',
				where: {
					isoCode: { equals: airport.countryCode },
				},
				limit: 1,
			})

			if (countryResult.docs.length > 0) {
				updateData.country = countryResult.docs[0].id
				console.log(`  ✅ ${airport.iataCode}: страна ${airport.countryCode} → ${countryResult.docs[0].name}`)
			} else {
				console.log(`  ⚠️  ${airport.iataCode}: страна ${airport.countryCode} не найдена`)
			}
		}

		// Обновляем только если есть что обновлять
		if (Object.keys(updateData).length > 0) {
			await payload.update({
				collection: 'airports',
				id: airport.id,
				data: updateData,
			})
			updated++
		} else {
			skipped++
		}
	}

	console.log('\n📊 Результаты миграции:')
	console.log(`  ✅ Обновлено: ${updated}`)
	console.log(`  ⏭️  Пропущено: ${skipped}`)
	console.log(`  📝 Всего обработано: ${airports.docs.length}`)
	console.log('\n✨ Миграция завершена!')

	process.exit(0)
}

migrateAirportRelations().catch((error) => {
	console.error('❌ Ошибка миграции:', error)
	process.exit(1)
})
