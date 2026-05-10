import type { CollectionConfig } from 'payload'

export const EtgRegions: CollectionConfig = {
	slug: 'etg-regions',
	admin: {
		description: 'Полный каталог регионов ETG/Ostrovok',
		useAsTitle: 'displayName',
		group: 'Отели',
		defaultColumns: ['etgRegionId', 'displayName', 'type', 'countryCode', 'iata'],
	},
	access: {
		read: () => true,
	},
	fields: [
		{
			name: 'etgRegionId',
			type: 'number',
			required: true,
			unique: true,
			index: true,
			label: 'ETG Region ID',
		},
		{
			name: 'displayName',
			type: 'text',
			required: true,
			index: true,
			label: 'Название региона',
			admin: {
				description: 'Основное имя для отображения в админке, приоритет: ru -> en -> любое доступное',
			},
		},
		{
			name: 'type',
			type: 'text',
			index: true,
			label: 'Тип региона',
		},
		{
			name: 'countryCode',
			type: 'text',
			index: true,
			label: 'ISO код страны',
		},
		{
			name: 'iata',
			type: 'text',
			index: true,
			label: 'IATA код',
		},
		{
			name: 'latitude',
			type: 'number',
			label: 'Широта',
			admin: {
				step: 0.000001,
			},
		},
		{
			name: 'longitude',
			type: 'number',
			label: 'Долгота',
			admin: {
				step: 0.000001,
			},
		},
		{
			name: 'hotelCount',
			type: 'number',
			label: 'Количество отелей в dump',
			admin: {
				description: 'Размер массива hids из ETG dump, если он присутствует',
			},
		},
		{
			name: 'name',
			type: 'json',
			label: 'Локализованные названия региона',
		},
		{
			name: 'countryName',
			type: 'json',
			label: 'Локализованные названия страны',
		},
		{
			name: 'hids',
			type: 'json',
			label: 'Hotel IDs',
			admin: {
				description: 'Сырые hotel ids из ETG dump. Может быть большим массивом.',
			},
		},
		{
			name: 'hotelSlugs',
			type: 'json',
			label: 'Hotel slugs',
		},
		{
			name: 'raw',
			type: 'json',
			label: 'Raw ETG payload',
			admin: {
				description: 'Оригинальная запись региона из ETG dump для диагностики и будущих маппингов',
			},
		},
		{
			name: 'lastImportedAt',
			type: 'date',
			label: 'Последний импорт',
			admin: {
				date: {
					pickerAppearance: 'dayAndTime',
				},
			},
		},
	],
}
