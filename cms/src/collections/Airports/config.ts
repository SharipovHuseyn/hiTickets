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
	],
}
