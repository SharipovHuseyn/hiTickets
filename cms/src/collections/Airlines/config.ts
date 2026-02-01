import type { CollectionConfig } from 'payload'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { airlineContactFields } from '../../fields'

export const Airlines: CollectionConfig = {
	slug: 'airlines',
	admin: {
		description: 'Авиакомпании',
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
			label: 'Название авиакомпании',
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
			label: 'IATA код авиакомпании',
			admin: {
				description: 'Двухбуквенный код. Например: SU, LH, AA, QR',
			},
		},
		{
			name: 'icaoCode',
			type: 'text',
			label: 'ICAO код авиакомпании',
			admin: {
				description: 'Трёхбуквенный код. Например: AFL, DLH, AAL',
			},
		},
		{
			name: 'isLowcost',
			type: 'checkbox',
			label: 'Лоукостер',
			defaultValue: false,
			admin: {
				description: 'Является ли авиакомпания лоукостером',
			},
		},
		{
			name: 'facts',
			type: 'group',
			label: 'Факты',
			admin: {
				description: 'Статистические данные об авиакомпании',
			},
			fields: [
				{
					name: 'citiesCount',
					type: 'number',
					label: 'Количество городов',
					admin: {
						description: 'Количество городов, в которые летает авиакомпания',
					},
				},
				{
					name: 'countriesCount',
					type: 'number',
					label: 'Количество стран',
					admin: {
						description: 'Количество стран, в которые летает авиакомпания',
					},
				},
				{
					name: 'airportsCount',
					type: 'number',
					label: 'Количество аэропортов',
					admin: {
						description: 'Количество аэропортов, с которыми работает авиакомпания',
					},
				},
			],
		},
		{
			type: 'group',
			name: 'airlineLuggageRules',
			label: 'Правила перевоза багажа',
			fields: [
				{
					name: 'content',
					type: 'richText',
					label: 'Содержание',
					editor: lexicalEditor(),
					required: false,
					localized: true,
				},
			],
		},
		{
			type: 'group',
			name: 'airlineDetails',
			label: 'Сведения об авиакомпании',
			fields: [
				{
					name: 'content',
					type: 'richText',
					label: 'Содержание',
					editor: lexicalEditor(),
					required: false,
					localized: true,
				},
			],
		},
		...airlineContactFields,
	],
}
