import type { CollectionConfig } from 'payload'
import { fetchYandexStationCode } from './utils/fetchYandexCode'

export const Airports: CollectionConfig = {
	slug: 'airports',
	admin: {
		description: 'Аэропорты',
		useAsTitle: 'name',
		group: 'Авиабилеты',
	},
	access: {
		read: () => true,
	},
	hooks: {
		// Обогащение при создании новых аэропортов (фоновый режим)
		afterChange: [
			async ({ doc, operation, req }) => {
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
			name: 'cityCode',
			type: 'text',
			label: 'IATA код города',
			admin: {
				description: 'Трёхбуквенный код города. Например: MOW, NYC',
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
			name: 'yandexCode',
			type: 'text',
			label: 'Яндекс код станции',
			admin: {
				description: 'Внутренний код станции в Яндекс.Расписаниях. Автоматически запрашивается при первом обращении к аэропорту через API.',
				readOnly: true,
			},
		},
	],
}
