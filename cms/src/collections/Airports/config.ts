import type { CollectionConfig } from 'payload'
import { fetchYandexStationCode } from './utils/fetchYandexCode'

const isYandexEnrichmentDisabled = () =>
	process.env.DISABLE_AIRPORT_YANDEX_ENRICHMENT === '1' ||
	process.env.DISABLE_AIRPORT_YANDEX_ENRICHMENT === 'true'

export const Airports: CollectionConfig = {
	slug: 'airports',
	admin: {
		description: 'Аэропорты',
		useAsTitle: 'name',
		group: 'Авиабилеты',
	},
	access: {
		read: () => true,
		update: ({ data }) => {
			// Разрешаем обновление без аутентификации только для поля statistics
			// Это нужно для обновления статистики со стороны фронтенда
			if (data && Object.keys(data).length === 1 && data.statistics) {
				return true
			}
			// Для всех остальных случаев требуется аутентификация
			return false
		},
	},
	hooks: {
		// Автоматическая привязка city и country по кодам
		beforeChange: [
			async ({ data, req }) => {
				// Привязываем city по cityCode
				if (data.cityCode && !data.city) {
					const cityResult = await req.payload.find({
						collection: 'cities',
						where: {
							iataCode: { equals: data.cityCode },
						},
						limit: 1,
					})
					if (cityResult.docs.length > 0) {
						data.city = cityResult.docs[0].id
						console.log(`🔗 Привязан город ${data.cityCode} → ${cityResult.docs[0].name}`)
					}
				}

				// Привязываем country по countryCode
				if (data.countryCode && !data.country) {
					const countryResult = await req.payload.find({
						collection: 'countries',
						where: {
							isoCode: { equals: data.countryCode },
						},
						limit: 1,
					})
					if (countryResult.docs.length > 0) {
						data.country = countryResult.docs[0].id
						console.log(`🔗 Привязана страна ${data.countryCode} → ${countryResult.docs[0].name}`)
					}
				}

				return data
			},
		],
		// Обогащение при создании новых аэропортов (фоновый режим)
		afterChange: [
			async ({ doc, operation, req }) => {
				if (isYandexEnrichmentDisabled()) {
					return doc
				}

				if (operation === 'create' && doc.iataCode && !doc.yandexCode) {
					// Запускаем обогащение в фоне, не блокируя ответ клиенту
					setTimeout(async () => {
						try {
							const yandexCode = await fetchYandexStationCode(doc.iataCode)
							if (yandexCode) {
								await req.payload.update({
									collection: 'airports',
									id: doc.id,
									data: {
										yandexCode,
									},
								})
								console.log(`✅ [afterChange] Обогащён аэропорт ${doc.iataCode} → ${yandexCode}`)
							}
						} catch (error) {
							console.error(`❌ [afterChange] Ошибка при обогащении ${doc.iataCode}:`, error)
						}
					}, 0)
				}
				return doc
			},
		],
		// Ленивое обогащение для старых записей (при чтении)
		afterRead: [
			async ({ doc, req }) => {
				if (isYandexEnrichmentDisabled()) {
					return doc
				}

				// Только для старых записей без yandexCode
				if (!doc.yandexCode && doc.iataCode) {
					try {
						const yandexCode = await fetchYandexStationCode(doc.iataCode)
						if (yandexCode && req.payload) {
							await req.payload.update({
								collection: 'airports',
								id: doc.id,
								data: {
									yandexCode,
								},
							})
							doc.yandexCode = yandexCode
							console.log(`✅ [afterRead] Обогащён аэропорт ${doc.iataCode} → ${yandexCode}`)
						}
					} catch (error) {
						console.error(`❌ [afterRead] Ошибка при обогащении ${doc.iataCode}:`, error)
					}
				}
				return doc
			},
		],
	},
	fields: [
		{
			name: 'name',
			type: 'text',
			required: true,
			label: 'Название аэропорта',
			localized: true,
		},
		{
			name: 'slug',
			type: 'text',
			required: true,
			label: 'Slug',
			unique: true,
			index: true,
		},
		{
			name: 'iataCode',
			type: 'text',
			required: true,
			label: 'IATA код аэропорта',
			admin: {
				description: 'Трёхбуквенный IATA-код. Например: SVO, DME, JFK',
			},
		},
		{
			name: 'city',
			type: 'relationship',
			relationTo: 'cities',
			label: 'Город',
			admin: {
				description: 'Связь с коллекцией Cities (автоматически устанавливается по cityCode)',
			},
		},
		{
			name: 'cityCode',
			type: 'text',
			label: 'IATA код города',
			admin: {
				description: 'Трёхбуквенный код города. Например: MOW, NYC',
			},
		},
		{
			name: 'country',
			type: 'relationship',
			relationTo: 'countries',
			label: 'Страна',
			admin: {
				description: 'Связь с коллекцией Countries (автоматически устанавливается по countryCode)',
			},
		},
		{
			name: 'countryCode',
			type: 'text',
			label: 'ISO код страны',
			admin: {
				description: 'Двухбуквенный код страны. Например: US, RU, GB',
			},
		},
		{
			name: 'timeZone',
			type: 'text',
			label: 'Часовой пояс',
			admin: {
				description: 'Например: America/New_York, Europe/Moscow',
			},
		},
		{
			name: 'coordinates',
			type: 'group',
			label: 'Координаты',
			fields: [
				{
					name: 'lat',
					type: 'number',
					label: 'Широта',
					admin: {
						step: 0.000001,
					},
				},
				{
					name: 'lon',
					type: 'number',
					label: 'Долгота',
					admin: {
						step: 0.000001,
					},
				},
			],
		},
		{
			name: 'flightable',
			type: 'checkbox',
			label: 'Доступен для полётов',
			defaultValue: true,
		},
		{
			name: 'distanceToCityCenter',
			type: 'number',
			label: 'Расстояние до центра города (км)',
			admin: {
				description: 'Расстояние от аэропорта до центра города в километрах',
			},
		},
		{
			name: 'yandexCode',
			type: 'text',
			label: 'Яндекс код станции',
			admin: {
				description: 'Внутренний код станции в Яндекс.Расписаниях. Автоматически запрашивается при первом обращении к аэропорту через API.',
				readOnly: true,
			},
		},
		{
			name: 'statistics',
			type: 'group',
			label: 'Статистика',
			admin: {
				description: 'Статистические данные об аэропорте',
			},
			fields: [
				{
					name: 'directionsFromAirport',
					type: 'number',
					label: 'Количество направлений из аэропорта',
					admin: {
						description: 'Число уникальных направлений с прямыми рейсами из этого аэропорта',
					},
				},
				{
					name: 'airlinesCount',
					type: 'number',
					label: 'Количество авиакомпаний летающих в аэропорт',
					admin: {
						description: 'Число авиакомпаний, обслуживающих рейсы в/из этого аэропорта',
					},
				},
				{
					name: 'directFlightsFrom',
					type: 'number',
					label: 'Количество прямых рейсов из этого аэропорта',
					admin: {
						description: 'Число направлений с прямыми рейсами из аэропорта',
					},
				},
				{
					name: 'directFlightsTo',
					type: 'number',
					label: 'Количество прямых рейсов в этот аэропорт',
					admin: {
						description: 'Число направлений с прямыми рейсами в аэропорт',
					},
				},
				{
					name: 'citiesCount',
					type: 'number',
					label: 'Количество городов летающих в этот аэропорт',
					admin: {
						description: 'Число городов, из которых есть прямые рейсы в этот аэропорт',
					},
				},
				{
					name: 'statisticsUpdatedAt',
					type: 'date',
					label: 'Дата последнего обновления статистики',
					admin: {
						description: 'Когда статистика аэропорта была обновлена в последний раз (TTL: 30 дней)',
						readOnly: true,
					},
				},
			],
		},
	],
}
