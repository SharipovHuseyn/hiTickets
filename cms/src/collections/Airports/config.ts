import type { CollectionConfig } from 'payload'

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
			name: 'iataType',
			type: 'select',
			label: 'Тип объекта',
			options: [
				{ label: 'Аэропорт', value: 'airport' },
				{ label: 'Железнодорожный вокзал', value: 'railway' },
			],
			defaultValue: 'airport',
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
	],
}
